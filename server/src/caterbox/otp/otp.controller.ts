import {
  Body,
  Controller,
  Post,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { OTPService } from './otp.service';
import { SendOtpDto, VerifyOtpDto } from './otp.dto';
import { AdminsService } from '../admins/admins.service';
import { Public } from '../auth/decorators';

/**
 * Customer sign-in: phone + OTP in, Bearer JWT out.
 *
 * Staff do NOT come through here — they sign in with a password at
 * /api/ck/staff/login. See the staff-claims note on issueToken below for why
 * that separation is load-bearing rather than tidy.
 */
@Controller('ck/verify')
export class OTPController {
  private readonly logger = new Logger(OTPController.name);

  constructor(
    private readonly otpService: OTPService,
    private readonly admins: AdminsService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Per-IP ceiling, matched to the one on POST /ck/order because the two are
   * called together: this endpoint mints the token that route needs.
   *
   * It was 3/min on the reasoning that every send costs money. That is the
   * wrong control in the wrong place — an office or any NAT shares one IP, so
   * 3/min throttled real customers checking out, and under OTP_BYPASS the sends
   * are free anyway. The wallet is guarded where the money actually is: per
   * phone number, by the 30s cooldown and hourly send budget in OTPService.
   */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('send-otp')
  async sendOTP(@Body() body: SendOtpDto) {
    try {
      const status = await this.otpService.sendOTP(body.phone);
      if (status !== 'bypassed') return { status };

      // Verification is switched off, so there is no code coming and no second
      // step to wait for. Answer with the token now and let the client skip the
      // code screen rather than make it submit a placeholder it knows is fake.
      return { status, ...(await this.issueToken(body.phone)) };
    } catch (error: any) {
      // The service raises 429 for the resend cooldown and the per-number send
      // budget, and 400 for a number it cannot deliver to. Those are answers,
      // not faults — flattening them to 500 would leave the user staring at
      // "something went wrong" with no idea they simply need to wait.
      if (error instanceof HttpException) throw error;
      this.logger.error('send-otp failed', error?.stack || error);
      throw new HttpException(
        'Failed to send OTP',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('verify-otp')
  async verifyOTP(@Body() body: VerifyOtpDto) {
    try {
      const status = await this.otpService.verifyOTP(body.phone, body.code);
      if (status !== 'approved') return { status };
      return { status, ...(await this.issueToken(body.phone)) };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      this.logger.error('verify-otp failed', error?.stack || error);
      throw new HttpException(
        'Failed to verify OTP',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Mint the JWT for a phone number that has just cleared this flow.
   *
   * The token carries the caller's role so the client can authenticate
   * subsequent requests — EXCEPT while OTP_BYPASS is on, when it is pinned to
   * customer claims no matter who the number belongs to.
   *
   * That exception is the whole reason this is a method. With verification off,
   * "I am 98xxxxxxxx" is an unproven assertion, and one admin number is a
   * constant in admins.service.ts. Reading the role off an unverified number
   * would hand complete staff access to anyone who typed it in. Staff therefore
   * authenticate with a password instead, and this path cannot grant isAdmin at
   * all until the bypass is lifted.
   */
  private async issueToken(phone: string) {
    const profile = await this.admins.profile(phone);
    const customerOnly = this.otpService.bypassed;

    if (customerOnly && profile.isAdmin) {
      this.logger.warn(
        'OTP_BYPASS — refusing to issue staff claims over an unverified number; ' +
          'use /api/ck/staff/login',
      );
    }

    const claims = {
      phone: profile.phone || phone.replace(/\D/g, '').slice(-10),
      isAdmin: customerOnly ? false : profile.isAdmin,
      type: customerOnly ? undefined : profile.type,
      vendorName: customerOnly ? undefined : profile.vendorName,
      name: customerOnly ? undefined : profile.name,
    };

    return { token: this.jwt.sign(claims), profile: { ...profile, ...claims } };
  }
}
