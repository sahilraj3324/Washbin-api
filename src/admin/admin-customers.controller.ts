import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { CustomersService } from '../customers/customers.service';
import { AdminDataService } from './admin-data.service';

@ApiTags('Admin - Customers')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly adminDataService: AdminDataService,
  ) {}

  @Get('stats')
  getStats() {
    return this.customersService.getStats();
  }

  @Get()
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.customersService.findPaginated({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
      status,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const [customer, addresses] = await Promise.all([
      this.customersService.findOne(id),
      this.adminDataService.customerAddresses(id),
    ]);

    return { customer, addresses };
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Query('status') status: string) {
    return this.customersService.updateStatus(id, status);
  }
}
