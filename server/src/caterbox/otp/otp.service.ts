import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

import constants from '../config/constants';
import { normalizePhone } from '../common/utils';
import { maskPhone } from '../../common/redact';
import { Msg91Client, OtpChannel } from './msg91.client';
import { OtpChallengeDocument, OtpChallengeModelName } from './otp.schema';

/** What a send resolved to, for the log line. 'console' is development-only. */
type DeliveredOn = OtpChannel | 'console';

/**
 * Phone verification over MSG91.
 *
 * MSG91 bills the message and nothing else: roughly ₹0.20 for a DLT-routed
 * Indian SMS and ₹0.115 for a WhatsApp authentication template. Providers that
 * also generate and hold the code charge a per-verification fee on top, which at
 * any real volume is the difference between a five-figure and a three-figure
 * monthly bill.
 *
 * The code therefore lives on our side (see otp.schema.ts), and two channels are
 * tried in the configured order — WhatsApp first where it is set up, because it
 * is both cheaper and more reliably delivered in India, then SMS. Falling back
 * matters more than it looks: a number with no WhatsApp account is a normal
 * customer, not an error.
 *
 * The contract the controller and the web client depend on: sendOTP resolves to
 * 'pending', or to 'bypassed' while OTP_BYPASS is set; verifyOTP resolves to
 * 'approved' on success and 'pending' for a wrong, expired, exhausted or
 * never-sent code.
 *
 * Deliberately NOT used: MSG91's hosted OTP API (/api/v5/otp), which would have
 * been less code. It is SMS and voice only, so adopting it would have meant one
 * verification path for SMS and a second, separate one for WhatsApp.
 */
@Injectable()
export class OTPService implements OnModuleInit {
  private readonly logger = new Logger(OTPService.name);
  private readonly cfg = constants.otpConfig;

  /** Channels to try, in order, filtered at boot to the ones usable. */
  private channels: OtpChannel[] = [];

  /** True while verification is switched off — see otpConfig.bypass. */
  get bypassed(): boolean {
    return this.cfg.bypass;
  }

  constructor(
    @InjectModel(OtpChallengeModelName)
    private readonly challenges: Model<OtpChallengeDocument>,
    private readonly msg91: Msg91Client,
  ) {}

  onModuleInit() {
    if (this.bypassed) {
      // Loud, and on every boot. A bypass that is quietly left on is the whole
      // risk here, so it is stated plainly in the deploy log rather than being
      // something you have to go and check.
      this.logger.warn(
        'OTP_BYPASS is ON — phone numbers are NOT being verified. No code is sent ' +
          'and any code is accepted. Customer tokens only; staff use a password. ' +
          'Unset OTP_BYPASS as soon as MSG91 is configured.',
      );
      return;
    }

    const requested = constants.msg91Config.channels;
    this.channels = requested.filter((c) => this.msg91.configured(c));

    const dropped = requested.filter((c) => !this.channels.includes(c));
    if (dropped.length) {
      this.logger.warn(
        `OTP channel(s) not configured and will be skipped: ${dropped.join(', ')}. ` +
          'Check MSG91_AUTH_KEY plus MSG91_SMS_TEMPLATE_ID / MSG91_WHATSAPP_NUMBER+MSG91_WHATSAPP_TEMPLATE.',
      );
    }

    if (!this.cfg.pepper) {
      // The pepper is what keeps a stolen row from being a usable login code.
      throw new Error('OTP_PEPPER (or JWT_SECRET) must be set — OTP hashing has no key');
    }

    if (this.channels.length) {
      this.logger.log(`OTP delivery order: ${this.channels.join(' → ')}`);
      return;
    }

    // Fail closed in production: silently accepting unverified numbers is worse
    // than refusing to boot. Locally, log the code instead so the CaterBox half
    // can be worked on without an MSG91 account — env.validation.ts takes the
    // same line on every other paid dependency.
    if (process.env.NODE_ENV === 'production') {
      throw new Error('No OTP delivery channel is configured — refusing to start');
    }
    this.logger.warn(
      'No MSG91 channel configured. OTP codes will be written to THIS LOG instead of ' +
        'being sent. Development only — never a production configuration.',
    );
  }

  /**
   * Issue a code for `to`. Resolves to 'pending' once a channel has accepted it.
   *
   * Throws 429 when the caller is inside the resend cooldown or has used up the
   * number's send budget. Those limits are per phone number, which the
   * controller's IP throttle is not: an attacker rotating IPs can still only
   * burn one victim's budget, and every send past the cap would be money spent
   * bombing a stranger's handset.
   */
  async sendOTP(to: string): Promise<string> {
    const phone = this.requirePhone(to);

    if (this.bypassed) {
      // No challenge is written: there is nothing to verify against, and a row
      // here would outlive the bypass and start rejecting real codes later.
      this.logger.warn(`OTP_BYPASS — no code sent to ${maskPhone(phone)}`);
      return 'bypassed';
    }

    const now = new Date();

    const existing = await this.challenges.findOne({ phone }).lean();
    const windowOpen = Boolean(existing && existing.expiresAt > now);

    if (existing && windowOpen) {
      const sinceLast = now.getTime() - new Date(existing.lastSentAt).getTime();
      if (sinceLast < this.cfg.resendCooldownMs) {
        const wait = Math.ceil((this.cfg.resendCooldownMs - sinceLast) / 1000);
        throw new HttpException(
          `Please wait ${wait}s before requesting another code.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (existing.sends >= this.cfg.maxSendsPerWindow) {
        throw new HttpException(
          'Too many codes requested for this number. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const code = this.generate();

    // Deliver before persisting. A send that fails over every channel then
    // leaves the previous challenge intact — the user's in-flight code keeps
    // working — and costs the number nothing from its budget.
    const channel = await this.deliver(phone, code);

    const codeExpiresAt = new Date(now.getTime() + this.cfg.ttlMs);
    if (windowOpen) {
      await this.challenges.updateOne(
        { phone },
        {
          // A resend replaces the code and forgives earlier wrong guesses, but
          // must not extend `expiresAt`, or the send budget could be renewed
          // indefinitely one resend at a time.
          $set: { codeHash: this.hash(phone, code), codeExpiresAt, attempts: 0, lastSentAt: now, channel },
          $inc: { sends: 1 },
        },
      );
    } else {
      await this.challenges.replaceOne(
        { phone },
        {
          phone,
          codeHash: this.hash(phone, code),
          codeExpiresAt,
          expiresAt: new Date(now.getTime() + this.cfg.windowMs),
          attempts: 0,
          sends: 1,
          lastSentAt: now,
          channel,
        },
        { upsert: true },
      );
    }

    this.logger.log(`OTP sent to ${maskPhone(phone)} over ${channel}`);
    return 'pending';
  }

  /**
   * Check a code. 'approved' on success, 'pending' for every failure.
   *
   * The failures are deliberately indistinguishable to the caller — wrong code,
   * expired code, attempts exhausted, never requested all answer the same way.
   * Telling them apart would tell an attacker which numbers are registered and
   * when a code is still live.
   */
  async verifyOTP(to: string, code: string): Promise<string> {
    const phone = normalizePhone(to);
    if (phone.length !== 10) return 'pending';

    if (this.bypassed) {
      this.logger.warn(`OTP_BYPASS — accepting ${maskPhone(phone)} unverified`);
      return 'approved';
    }

    // Count the attempt as part of the read, before the comparison. A crash, a
    // timeout or two racing requests must not be able to buy a free guess.
    const doc = await this.challenges
      .findOneAndUpdate({ phone }, { $inc: { attempts: 1 } }, { new: true })
      .lean();

    if (!doc) return 'pending'; // never requested, or already reaped by the TTL
    if (new Date(doc.codeExpiresAt) <= new Date()) return 'pending';
    if (doc.attempts > this.cfg.maxAttempts) {
      this.logger.warn(
        `OTP attempts exhausted for ${maskPhone(phone)} (${doc.attempts} guesses)`,
      );
      return 'pending';
    }
    if (!this.matches(phone, code, doc.codeHash)) return 'pending';

    // Single use. Consumed on success so a replayed request cannot mint a second
    // JWT from one code.
    await this.challenges.deleteOne({ phone });
    return 'approved';
  }

  /** Try each configured channel in order; the first to accept wins. */
  private async deliver(phone: string, code: string): Promise<DeliveredOn> {
    if (!this.channels.length) {
      // Only reachable outside production — onModuleInit refuses to boot there.
      this.logger.warn(`DEV OTP for ${maskPhone(phone)}: ${code}`);
      return 'console';
    }

    const failures: string[] = [];
    for (const channel of this.channels) {
      try {
        await this.msg91.send(channel, phone, code);
        if (failures.length) {
          this.logger.warn(
            `OTP for ${maskPhone(phone)} fell back to ${channel} — ${failures.join('; ')}`,
          );
        }
        return channel;
      } catch (err: any) {
        failures.push(`${channel}: ${err?.message || err}`);
      }
    }

    this.logger.error(
      `every OTP channel failed for ${maskPhone(phone)} — ${failures.join('; ')}`,
    );
    throw new InternalServerErrorException('Failed to send OTP');
  }

  /**
   * Reduce an incoming number to the 10-digit key the rest of CaterBox uses.
   *
   * India-only by design, not by oversight: a DLT-approved SMS route and a
   * WhatsApp authentication template are both registered for Indian numbers, so
   * accepting an international one here would mean promising a delivery MSG91
   * will not make.
   */
  private requirePhone(to: string): string {
    const phone = normalizePhone(to);
    if (phone.length !== 10) {
      throw new BadRequestException('Enter a valid 10-digit Indian mobile number');
    }
    return phone;
  }

  /** Digit-wise so a leading zero survives, from the CSPRNG rather than Math.random. */
  private generate(): string {
    let code = '';
    for (let i = 0; i < this.cfg.length; i += 1) code += randomInt(0, 10);
    return code;
  }

  /** Bound to the phone number, so a hash lifted from one row is useless on another. */
  private hash(phone: string, code: string): string {
    return createHmac('sha256', this.cfg.pepper).update(`${phone}:${code}`).digest('hex');
  }

  private matches(phone: string, code: string, expected: string): boolean {
    const actual = Buffer.from(this.hash(phone, code), 'hex');
    let want: Buffer;
    try {
      want = Buffer.from(expected, 'hex');
    } catch {
      return false;
    }
    // Constant time: a comparison that returns early leaks how much of a guess
    // was right, and an OTP is short enough for that to matter.
    return actual.length === want.length && timingSafeEqual(actual, want);
  }
}
