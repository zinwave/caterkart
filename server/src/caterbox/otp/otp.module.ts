import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OTPController } from './otp.controller';
import { OTPService } from './otp.service';
import { Msg91Client } from './msg91.client';
import { OtpChallengeSchema, OtpChallengeModelName } from './otp.schema';
import { AdminsModule } from '../admins/admins.module';

@Module({
  imports: [
    // The OTP challenge lives here rather than at the provider — see otp.schema.ts.
    MongooseModule.forFeature([{ name: OtpChallengeModelName, schema: OtpChallengeSchema }]),
    AdminsModule, // resolve the caller's role to embed in the JWT
  ],
  controllers: [OTPController],
  providers: [OTPService, Msg91Client],
})
export class OTPModule {}
