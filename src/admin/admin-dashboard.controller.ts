import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { AdminDataService } from './admin-data.service';

@ApiTags('Admin - Dashboard')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly adminDataService: AdminDataService) {}

  @Get()
  dashboard() {
    return this.adminDataService.dashboard();
  }
}
