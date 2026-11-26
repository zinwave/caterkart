import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { PincodesService } from './pincodes.service';
import { CreatePincodeDto, UpdatePincodeDto } from './pincodes.dto';
import { FullAdmin, Public, Staff } from '../auth/decorators';

@Controller('ck/pincodes')
export class PincodesController {
  constructor(private readonly pincodes: PincodesService) {}

  @Staff()
  @Get()
  list() {
    return this.pincodes.list();
  }

  // public serviceability check: GET /pincodes/check/560001
  @Public()
  @Get('check/:pincode')
  check(@Param('pincode') pincode: string) {
    return this.pincodes.serviceability(pincode);
  }

  @FullAdmin()
  @Post()
  create(@Body() body: CreatePincodeDto) {
    return this.pincodes.create(body);
  }

  @FullAdmin()
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdatePincodeDto) {
    return this.pincodes.update(id, body);
  }

  @FullAdmin()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pincodes.remove(id);
  }
}
