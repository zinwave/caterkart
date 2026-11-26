import { Controller, Get, Param, Put, Body, NotFoundException } from '@nestjs/common';
import { ServicesService } from './services.service';
import { FullAdmin, Public } from '../auth/decorators';

@Controller('ck/services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Public()
  @Get('inventory/:category')
  async getInventory(@Param('category') category: string) {
    return this.servicesService.getInventory(category);
  }

  // Decorations, artists and live stations are admin-only pages; a vendor
  // supplies food, and has no reason to reprice someone else's inventory.
  @FullAdmin()
  @Put('inventory/:category/:id')
  async updateInventoryItem(
    @Param('category') category: string,
    @Param('id') id: string,
    @Body() item: any,
  ) {
    const updated = await this.servicesService.updateInventory(category, id, item);
    if (!updated) throw new NotFoundException('Item not found or update failed');
    return updated;
  }

  @Public()
  @Get(':eventName')
  async getServicesByEvent(@Param('eventName') eventName: string) {
    return this.servicesService.getServicesByEvent(eventName);
  }
}
