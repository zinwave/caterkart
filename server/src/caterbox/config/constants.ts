/**
 * CaterBox configuration read off the environment.
 *
 * Every group below is a GETTER, and that is load-bearing. main.ts imports
 * AppModule, which transitively imports this file, and all of that resolves
 * before the `@Module({...})` decorator argument in app.module.ts is evaluated
 * — which is where ConfigModule.forRoot() calls dotenv. So a plain
 * `process.env.X` at module scope here reads undefined for everything that
 * lives in `.env`, and only appears to work in production because docker
 * compose --env-file puts those values in the real process environment.
 *
 * That bit us for real: OTP_BYPASS read as `false` locally however it was set,
 * and the OTP pepper read as empty, which made OTPService refuse to boot.
 * Reading lazily resolves each value on first access — construction time at the
 * earliest, long after dotenv has run — so `.env` and the real environment
 * behave identically.
 */

/** A positive integer from the environment, or the fallback. */
const int = (key: string, fallback: number): number => {
  const n = Number(process.env[key]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export default {
  /** MSG91 — OTP delivery. See otp/otp.service.ts for the channel model. */
  get msg91Config() {
    return {
      authKey: process.env.MSG91_AUTH_KEY,

      // SMS. `smsTemplateId` is a DLT-approved flow in the MSG91 panel, and
      // `smsVariable` is the variable name inside it — a template written with
      // ##OTP## wants 'otp'.
      smsTemplateId: process.env.MSG91_SMS_TEMPLATE_ID,
      smsVariable: process.env.MSG91_SMS_VARIABLE || 'otp',
      senderId: process.env.MSG91_SENDER_ID,

      // WhatsApp. An approved authentication template on a connected WABA.
      // Optional: with these unset the SMS channel carries everything.
      whatsappNumber: process.env.MSG91_WHATSAPP_NUMBER,
      whatsappTemplate: process.env.MSG91_WHATSAPP_TEMPLATE,
      whatsappNamespace: process.env.MSG91_WHATSAPP_NAMESPACE,
      whatsappLanguage: process.env.MSG91_WHATSAPP_LANGUAGE || 'en',

      countryCode: process.env.MSG91_COUNTRY_CODE || '91',

      // Delivery preference, in order. Channels missing their configuration are
      // dropped at boot, so the default is "WhatsApp when it is set up,
      // otherwise SMS" without needing to be changed.
      channels: (process.env.OTP_CHANNELS || 'whatsapp,sms')
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter((c): c is 'whatsapp' | 'sms' => c === 'whatsapp' || c === 'sms'),
    };
  },

  /** OTP challenge policy. Every value has a working default. */
  get otpConfig() {
    return {
      /**
       * Switch phone verification OFF: no code is sent, and any well-formed
       * code verifies. Set while MSG91 and DLT registration are in progress, so
       * sign-up and checkout work in the meantime.
       *
       * The consequence is that a caller can claim any phone number, so a token
       * minted under the bypass carries CUSTOMER claims only — never isAdmin.
       * Staff sign in with a password instead (see caterbox/staff-auth). Clear
       * this the moment MSG91 is live.
       */
      bypass: process.env.OTP_BYPASS === 'true',

      /** The web client's input is 6 boxes wide; changing this needs a UI change too. */
      length: int('OTP_LENGTH', 6),
      ttlMs: int('OTP_TTL_SECONDS', 300) * 1000,
      /** Guesses allowed against one code before it is dead. */
      maxAttempts: int('OTP_MAX_ATTEMPTS', 5),
      resendCooldownMs: int('OTP_RESEND_COOLDOWN_SECONDS', 30) * 1000,
      /** How long one number's send budget lasts, and how long the row survives. */
      windowMs: int('OTP_SEND_WINDOW_MINUTES', 60) * 60_000,
      maxSendsPerWindow: int('OTP_MAX_SENDS_PER_WINDOW', 5),
      /**
       * HMAC key for the stored code. Falls back to JWT_SECRET so that adopting
       * MSG91 required no new secret, but a dedicated value is preferable: it
       * means rotating one does not invalidate the other.
       */
      pepper: process.env.OTP_PEPPER || process.env.JWT_SECRET || '',
    };
  },
};
