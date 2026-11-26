import { Body, Controller, HttpException, Logger, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { AdminsService } from '../admins/admins.service';
import { Public } from '../auth/decorators';
import { StaffLoginDto } from './staff-auth.dto';

/**
 * Password sign-in for the admin and vendor consoles.
 *
 * Staff used to authenticate through the same phone+OTP flow as customers, with
 * the role read off the number afterwards. That stopped being safe the moment
 * OTP_BYPASS went on: with verification off, anyone who knows an admin's number
 * — and one is hardcoded in admins.service.ts — could have asked for a staff
 * token and been given one. So the console moved to a password, which also
 * stands on its own merits: an SMS code is a weak gate for something that can
 * read every customer's order and payout.
 *
 * Customers keep the OTP flow in otp.controller.ts, which mints customer-only
 * claims and is the only thing the bypass affects.
 */
@Controller('ck/staff')
export class StaffAuthController {
  private readonly logger = new Logger(StaffAuthController.name);

  constructor(
    private readonly admins: AdminsService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Five attempts a minute per IP. Low enough to make online guessing useless,
   * high enough to survive someone fat-fingering their own password.
   */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  async login(@Body() body: StaffLoginDto) {
    try {
      const profile = await this.admins.login(body.phone, body.password);
      const token = this.jwt.sign({
        phone: profile.phone,
        isAdmin: profile.isAdmin,
        type: profile.type,
        vendorName: profile.vendorName,
        name: profile.name,
      });
      return { token, profile };
    } catch (error: any) {
      // The service already answers every failure with one indistinguishable
      // 401; anything else is ours and must not leak a reason either.
      if (error instanceof HttpException) throw error;
      this.logger.error('staff login failed', error?.stack || error);
      throw new HttpException('Login failed', 500);
    }
  }
}
