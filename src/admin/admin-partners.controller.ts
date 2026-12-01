import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { PartnersService } from '../partners/partners.service';
import { AdminDataService } from './admin-data.service';
import {
  AdminPartnerQueryDto,
  RejectAdminPartnerDto,
  UpdateAdminPartnerStatusDto,
} from './dto/admin-partner.dto';

@ApiTags('Admin - Partners')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin/partners')
export class AdminPartnersController {
  constructor(
    private readonly adminDataService: AdminDataService,
    private readonly partnersService: PartnersService,
  ) {}

  @Get()
  findAll(@Query() query: AdminPartnerQueryDto) {
    return this.adminDataService.partners(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.partnersService.findOne(id);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAdminPartnerStatusDto,
  ) {
    return this.adminDataService.updatePartnerStatus(id, dto.status);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.adminDataService.reviewPartner(id, 'verified');
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectAdminPartnerDto) {
    return this.adminDataService.reviewPartner(id, 'rejected', dto.reason);
  }
}
