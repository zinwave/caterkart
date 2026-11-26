import { Module } from '@nestjs/common';
import { StaffAuthController } from './staff-auth.controller';
import { AdminsModule } from '../admins/admins.module';

@Module({
  imports: [AdminsModule], // AdminsService owns the password hashes
  controllers: [StaffAuthController],
})
export class StaffAuthModule {}
