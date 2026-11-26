import { Injectable, Logger } from '@nestjs/common';
import constants from '../config/constants';
import { maskString } from '../../common/redact';

export type OtpChannel = 'whatsapp' | 'sms';

/**
 * SMS goes to control.msg91.com, WhatsApp to api.msg91.com. Not a typo on our
 * side — MSG91 serves the two products from different hosts.
 */
const SMS_URL = 'https://control.msg91.com/api/v5/flow';
const WHATSAPP_URL = 'https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/';

/** A sign-in screen is waiting on this call; a channel that hangs must fail fast. */
const TIMEOUT_MS = 10_000;

/**
 * Delivery for one OTP, over MSG91.
 *
 * Nothing in here knows what an OTP is or decides whether one is valid — it
 * takes a number and a code and hands them to a channel. OTPService owns the
 * challenge; this owns the two request shapes MSG91 expects and the fact that
 * MSG91 reports failure in a 200 body as readily as in a status code.
 */
@Injectable()
export class Msg91Client {
  private readonly logger = new Logger(Msg91Client.name);
  private readonly cfg = constants.msg91Config;

  /** Whether a channel has everything it needs to be attempted. */
  configured(channel: OtpChannel): boolean {
    if (!this.cfg.authKey) return false;
    return channel === 'sms'
      ? Boolean(this.cfg.smsTemplateId)
      : Boolean(this.cfg.whatsappNumber && this.cfg.whatsappTemplate);
  }

  /** Resolves when MSG91 has accepted the message; throws otherwise. */
  async send(channel: OtpChannel, phone: string, code: string): Promise<void> {
    const mobile = `${this.cfg.countryCode}${phone}`;
    return channel === 'whatsapp' ? this.whatsapp(mobile, code) : this.sms(mobile, code);
  }

  private async sms(mobile: string, code: string): Promise<void> {
    await this.post(SMS_URL, {
      template_id: this.cfg.smsTemplateId,
      short_url: '0',
      // The variable key has to match the one in the DLT-approved flow — a
      // template written with ##OTP## wants `otp`. Get it wrong and MSG91
      // cheerfully delivers the template with an empty variable, which is why
      // the name is configuration rather than a literal.
      recipients: [{ mobiles: mobile, [this.cfg.smsVariable]: code }],
      ...(this.cfg.senderId ? { sender: this.cfg.senderId } : {}),
    });
  }

  private async whatsapp(mobile: string, code: string): Promise<void> {
    await this.post(WHATSAPP_URL, {
      integrated_number: this.cfg.whatsappNumber,
      content_type: 'template',
      payload: {
        messaging_product: 'whatsapp',
        type: 'template',
        template: {
          name: this.cfg.whatsappTemplate,
          language: { code: this.cfg.whatsappLanguage, policy: 'deterministic' },
          ...(this.cfg.whatsappNamespace ? { namespace: this.cfg.whatsappNamespace } : {}),
          to_and_components: [
            {
              to: [mobile],
              components: {
                body_1: { type: 'text', value: code },
                // Meta's authentication templates ship with a copy-code button,
                // and the button carries the code as its own parameter. If the
                // approved template has no button, drop this line.
                button_1: { subtype: 'url', type: 'text', value: code },
              },
            },
          ],
        },
      },
    });
  }

  /**
   * One POST, with the two failure modes MSG91 actually has.
   *
   * The request body carries a live OTP, so it is never logged — only the
   * response, and that through maskString in case MSG91 echoes the recipient
   * back in an error.
   */
  private async post(url: string, body: unknown): Promise<void> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: this.cfg.authKey as string,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err: any) {
      // Timeout, DNS, TLS. The caller still has another channel to try.
      throw new Error(`request failed (${err?.name || 'error'}: ${err?.message || err})`);
    }

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} — ${maskString(text).slice(0, 300)}`);
    }

    // MSG91 answers 200 with {"type":"error"} for a rejected template, an
    // unregistered sender or an empty balance, so the status code on its own is
    // not a success signal. An unparseable 200 is treated as success: the
    // message is more likely sent than not, and a false failure here would send
    // a second one at our cost.
    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      return;
    }
    if (parsed?.type === 'error' || parsed?.status === 'error' || parsed?.hasError === true) {
      throw new Error(`rejected — ${maskString(String(parsed?.message ?? text)).slice(0, 300)}`);
    }
  }
}
