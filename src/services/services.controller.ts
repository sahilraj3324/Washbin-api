import { Controller, Get, Param, ParseBoolPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Service } from './schemas/service.schema';
import { ServicesService } from './services.service';

@ApiTags('services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @ApiOperation({ summary: 'View all services, optionally by category' })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  findAll(
    @Query('categoryId') categoryId?: string,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Service[]> {
    return this.servicesService.findAll({ categoryId, isActive });
  }

  @Get(':id')
  @ApiOperation({ summary: 'View one service by id' })
  findOne(@Param('id') id: string): Promise<Service> {
    return this.servicesService.findOne(id);
  }
}
