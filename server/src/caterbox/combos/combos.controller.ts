import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CombosService } from './combos.service';
import { Public, Staff } from '../auth/decorators';

@Controller('ck/combos')
export class CombosController {
  constructor(private readonly combos: CombosService) {}

  /**
   * Declared before the bare @Get so it is matched as a path, not swallowed
   * as a query of the list route.
   */
  @Public()
  @Get('availability')
  availability(@Query('area') area?: string, @Query('diet') diet?: string) {
    return this.combos.availability({
      area: area || undefined,
      diet: diet === 'veg' || diet === 'mixed' ? diet : undefined,
    });
  }

  @Public()
  @Get()
  list(
    @Query('mealSlot') mealSlot?: string,
    @Query('boxType') boxType?: string,
    @Query('veg') veg?: string,
    @Query('area') area?: string,
  ) {
    return this.combos.list({
      mealSlot: mealSlot || undefined,
      boxType: boxType ? Number(boxType) : undefined,
      // only 'true' narrows the list; anything else means "show me everything"
      veg: veg === 'true' ? true : undefined,
      area: area || undefined,
    });
  }

  // Bodies are flexible blobs (combo content) — the global ValidationPipe skips
  // plain Record<string, any> params; the service normalises/sanitises them.
  @Staff()
  @Post()
  create(@Body() body: Record<string, any>) {
    return this.combos.create(body);
  }

  @Staff()
  @Put(':id')
  update(@Param('id') id: string, @Body() body: Record<string, any>) {
    return this.combos.update(id, body);
  }

  @Staff()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.combos.remove(id);
  }
}
