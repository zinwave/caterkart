import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class StaffLoginDto {
  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'Enter a valid phone number' })
  phone!: string;

  // Deliberately no MinLength that mirrors the real policy: rejecting a short
  // password here with a different message than a wrong one tells an attacker
  // something about the policy. Length is checked where passwords are SET.
  @IsString()
  @MinLength(1, { message: 'Enter your password' })
  @MaxLength(200)
  password!: string;
}
