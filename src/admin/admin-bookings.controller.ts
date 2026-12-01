import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { AdminDataService } from './admin-data.service';
import { AdminBookingQueryDto } from './dto/admin-booking.dto';

@ApiTags('Admin - Bookings')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(private readonly adminDataService: AdminDataService) {}

  @Get()
  findAll(@Query() query: AdminBookingQueryDto) {
    return this.adminDataService.bookings(query);
  }
}
