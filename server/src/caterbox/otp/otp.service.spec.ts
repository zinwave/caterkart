import { HttpException } from '@nestjs/common';
import { OTPService } from './otp.service';
import { Msg91Client, OtpChannel } from './msg91.client';

/**
 * The OTP service is the one place where getting it slightly wrong is both
 * silent and expensive — a code that outlives its window, a guess that is not
 * counted, a resend that renews its own budget. Each of those is a test here.
 *
 * Mongo is faked with a single in-memory document, which is all the real schema
 * ever holds for one number.
 */

const PHONE = '+919876543210';
const KEY = '9876543210';

/** The subset of Model<OtpChallenge> the service actually calls. */
function fakeModel() {
  const store = new Map<string, any>();
  return {
    store,
    findOne: (q: any) => ({ lean: async () => store.get(q.phone) ?? null }),
    findOneAndUpdate: (q: any, update: any) => ({
      lean: async () => {
        const doc = store.get(q.phone);
        if (!doc) return null;
        doc.attempts += update.$inc.attempts;
        return { ...doc };
      },
    }),
    updateOne: async (q: any, update: any) => {
      const doc = store.get(q.phone);
      if (!doc) return;
      Object.assign(doc, update.$set ?? {});
      for (const [k, v] of Object.entries(update.$inc ?? {})) {
        doc[k] = (doc[k] ?? 0) + (v as number);
      }
    },
    replaceOne: async (q: any, doc: any) => {
      store.set(q.phone, { ...doc });
    },
    deleteOne: async (q: any) => {
      store.delete(q.phone);
    },
  } as any;
}

function build(opts: { channels?: OtpChannel[]; send?: jest.Mock; bypass?: boolean } = {}) {
  const send = opts.send ?? jest.fn().mockResolvedValue(undefined);
  const msg91 = { configured: () => true, send } as unknown as Msg91Client;
  const model = fakeModel();
  const service = new OTPService(model, msg91);

  // onModuleInit reads process.env; set the channel list directly so a test is
  // not at the mercy of the developer's own .env.
  (service as any).channels = opts.channels ?? ['sms'];
  (service as any).cfg = {
    bypass: opts.bypass ?? false,
    length: 6,
    ttlMs: 300_000,
    maxAttempts: 5,
    resendCooldownMs: 30_000,
    windowMs: 3_600_000,
    maxSendsPerWindow: 5,
    pepper: 'a'.repeat(64),
  };

  /** The code as it went to the channel — the test's stand-in for the SMS. */
  const lastCode = () => send.mock.calls.at(-1)?.[2] as string;
  return { service, model, send, lastCode };
}

describe('OTPService', () => {
  it('sends a 6-digit code and approves it', async () => {
    const { service, send, lastCode } = build();

    await expect(service.sendOTP(PHONE)).resolves.toBe('pending');
    expect(send).toHaveBeenCalledTimes(1);
    expect(lastCode()).toMatch(/^\d{6}$/);

    await expect(service.verifyOTP(PHONE, lastCode())).resolves.toBe('approved');
  });

  it('never stores the code itself', async () => {
    const { service, model, lastCode } = build();
    await service.sendOTP(PHONE);

    const stored = JSON.stringify(model.store.get(KEY));
    expect(stored).not.toContain(lastCode());
    expect(model.store.get(KEY).codeHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rejects a wrong code, and consumes the code on success', async () => {
    const { service, lastCode } = build();
    await service.sendOTP(PHONE);
    const code = lastCode();

    await expect(service.verifyOTP(PHONE, '000000')).resolves.toBe('pending');
    await expect(service.verifyOTP(PHONE, code)).resolves.toBe('approved');
    // Replaying the same code must not mint a second JWT.
    await expect(service.verifyOTP(PHONE, code)).resolves.toBe('pending');
  });

  it('stops accepting guesses once attempts are exhausted', async () => {
    const { service, lastCode } = build();
    await service.sendOTP(PHONE);
    const code = lastCode();

    for (let i = 0; i < 5; i += 1) {
      await expect(service.verifyOTP(PHONE, '000000')).resolves.toBe('pending');
    }
    // The 6th guess is refused even though it is the right code.
    await expect(service.verifyOTP(PHONE, code)).resolves.toBe('pending');
  });

  it('rejects an expired code', async () => {
    const { service, model, lastCode } = build();
    await service.sendOTP(PHONE);
    model.store.get(KEY).codeExpiresAt = new Date(Date.now() - 1);

    await expect(service.verifyOTP(PHONE, lastCode())).resolves.toBe('pending');
  });

  it('refuses a resend inside the cooldown', async () => {
    const { service, send } = build();
    await service.sendOTP(PHONE);

    await expect(service.sendOTP(PHONE)).rejects.toThrow(HttpException);
    expect(send).toHaveBeenCalledTimes(1); // the second never reached MSG91
  });

  it('caps sends per number, and a resend cannot renew the budget', async () => {
    const { service, model, send } = build();
    await service.sendOTP(PHONE);

    const windowEnd = model.store.get(KEY).expiresAt;
    for (let i = 1; i < 5; i += 1) {
      model.store.get(KEY).lastSentAt = new Date(Date.now() - 60_000); // clear cooldown
      await expect(service.sendOTP(PHONE)).resolves.toBe('pending');
    }
    expect(send).toHaveBeenCalledTimes(5);

    model.store.get(KEY).lastSentAt = new Date(Date.now() - 60_000);
    await expect(service.sendOTP(PHONE)).rejects.toThrow(/Too many codes/);
    expect(send).toHaveBeenCalledTimes(5);
    // Four resends must not have pushed the window out.
    expect(model.store.get(KEY).expiresAt).toEqual(windowEnd);
  });

  it('forgives earlier wrong guesses when a new code is sent', async () => {
    const { service, model, lastCode } = build();
    await service.sendOTP(PHONE);
    await service.verifyOTP(PHONE, '000000');
    await service.verifyOTP(PHONE, '000000');

    model.store.get(KEY).lastSentAt = new Date(Date.now() - 60_000);
    await service.sendOTP(PHONE);
    await expect(service.verifyOTP(PHONE, lastCode())).resolves.toBe('approved');
  });

  it('falls back to the next channel and still delivers', async () => {
    const send = jest
      .fn()
      .mockRejectedValueOnce(new Error('no WhatsApp account'))
      .mockResolvedValueOnce(undefined);
    const { service, lastCode } = build({ channels: ['whatsapp', 'sms'], send });

    await expect(service.sendOTP(PHONE)).resolves.toBe('pending');
    expect(send.mock.calls.map((c) => c[0])).toEqual(['whatsapp', 'sms']);
    await expect(service.verifyOTP(PHONE, lastCode())).resolves.toBe('approved');
  });

  it('leaves the previous challenge intact when every channel fails', async () => {
    const { service, model, send, lastCode } = build();
    await service.sendOTP(PHONE);
    const good = lastCode();
    const hash = model.store.get(KEY).codeHash;

    send.mockRejectedValue(new Error('balance exhausted'));
    model.store.get(KEY).lastSentAt = new Date(Date.now() - 60_000);
    await expect(service.sendOTP(PHONE)).rejects.toThrow(/Failed to send OTP/);

    // The in-flight code still works, and the failed send cost no budget.
    expect(model.store.get(KEY).codeHash).toBe(hash);
    expect(model.store.get(KEY).sends).toBe(1);
    await expect(service.verifyOTP(PHONE, good)).resolves.toBe('approved');
  });

  it('refuses a number it cannot deliver to', async () => {
    const { service, send } = build();
    await expect(service.sendOTP('+1415555')).rejects.toThrow(/10-digit/);
    expect(send).not.toHaveBeenCalled();
  });

  it('answers pending for a number that never requested a code', async () => {
    const { service } = build();
    await expect(service.verifyOTP(PHONE, '123456')).resolves.toBe('pending');
  });

  describe('with OTP_BYPASS on', () => {
    it('sends nothing, writes nothing, and approves any code', async () => {
      const { service, model, send } = build({ bypass: true });

      await expect(service.sendOTP(PHONE)).resolves.toBe('bypassed');
      expect(send).not.toHaveBeenCalled();
      // No challenge row: one written now would outlive the bypass and start
      // rejecting real codes once MSG91 is switched on.
      expect(model.store.size).toBe(0);

      await expect(service.verifyOTP(PHONE, '000000')).resolves.toBe('approved');
      await expect(service.verifyOTP(PHONE, '999999')).resolves.toBe('approved');
    });

    it('still refuses a number it could never deliver to', async () => {
      const { service } = build({ bypass: true });
      await expect(service.sendOTP('+1415555')).rejects.toThrow(/10-digit/);
      await expect(service.verifyOTP('+1415555', '000000')).resolves.toBe('pending');
    });
  });
});
