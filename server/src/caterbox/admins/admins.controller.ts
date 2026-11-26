import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { AdminsService } from './admins.service';
import { CreateAdminDto, SetAdminPasswordDto } from './admins.dto';
import { AuthUser, CurrentUser, FullAdmin, Staff } from '../auth/decorators';

/**
 * Staff administration. Full-admin only, with one exception: a vendor may
 * change their OWN password (see setPassword), which is why the class stays
 * @Staff() and the restriction is applied per route rather than here.
 */
@Staff()
@Controller('ck/admins')
export class AdminsController {
  constructor(private readonly admins: AdminsService) {}

  @FullAdmin()
  @Get()
  list() {
    return this.admins.list();
  }

  @FullAdmin()
  @Get('is-admin/:phone')
  async isAdmin(@Param('phone') phone: string) {
    return { isAdmin: await this.admins.isAdmin(phone) };
  }

  @FullAdmin()
  @Get('profile/:phone')
  profile(@Param('phone') phone: string) {
    return this.admins.profile(phone);
  }

  @FullAdmin()
  @Post()
  create(@Body() body: CreateAdminDto) {
    return this.admins.create(body);
  }

  /**
   * Set a staff password. Class-level @Staff() applies, so only someone already
   * signed in can call it — which is how a new vendor gets their first password
   * and how anyone changes theirs.
   *
   * Full admins can set a password for any staff number; a vendor only for their
   * own, or they could lock out the admin who created them.
   */
  @Post('password')
  async setPassword(
    @Body() body: SetAdminPasswordDto,
    @CurrentUser() user: AuthUser,
  ) {
    const target = body.phone.replace(/\D/g, '').slice(-10);
    if (user.type !== 'admin' && target !== user.phone) {
      throw new ForbiddenException('You can only change your own password');
    }
    await this.admins.setPassword(body.phone, body.password);
    return { ok: true };
  }

  @FullAdmin()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.admins.remove(id);
  }
}
