import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OtpChallengeDocument = OtpChallenge & Document;

/**
 * The one live OTP challenge for a phone number.
 *
 * The provider does not hold this for us, by choice. A WhatsApp authentication
 * template is a template send where the caller supplies the code, so there is no
 * provider-side OTP to check against — holding the challenge here is what lets
 * one verify path serve both channels. It also puts expiry, attempt limits and
 * the resend cooldown in code under test rather than in a dashboard setting
 * nobody reviews, and it keeps the per-verification fee at zero.
 *
 * `codeHash` is an HMAC over phone+code, never the code: a database read should
 * not hand over live login codes, and a hash lifted from one row should not be
 * replayable against another number.
 */
@Schema({ collection: 'OtpChallenges', timestamps: true })
export class OtpChallenge {
  /** Last 10 digits, the phone key every other CaterBox collection uses. */
  @Prop({ type: String, required: true, unique: true, index: true })
  phone!: string;

  @Prop({ type: String, required: true })
  codeHash!: string;

  /** When the code stops being accepted. */
  @Prop({ type: Date, required: true })
  codeExpiresAt!: Date;

  /**
   * When the document itself is dropped — and with it the send budget below.
   * Deliberately longer than `codeExpiresAt`: if the row vanished the moment
   * the code expired, `sends` would reset every few minutes and the per-number
   * send cap would cap nothing.
   */
  @Prop({ type: Date, required: true })
  expiresAt!: Date;

  /** Guesses made against the current code. */
  @Prop({ type: Number, required: true, default: 0 })
  attempts!: number;

  /** Codes successfully delivered inside the current window. */
  @Prop({ type: Number, required: true, default: 1 })
  sends!: number;

  @Prop({ type: Date, required: true })
  lastSentAt!: Date;

  /** Channel that delivered the last code — cost attribution in the logs. */
  @Prop({ type: String })
  channel?: string;
}

export const OtpChallengeSchema = SchemaFactory.createForClass(OtpChallenge);

// TTL index — Mongo's background monitor reaps expired challenges, so there is
// no sweeper to own. `expireAfterSeconds: 0` means "delete once expiresAt has
// passed", not "delete immediately".
OtpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallengeModelName = 'OtpChallenges';
