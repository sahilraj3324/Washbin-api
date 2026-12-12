import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPartner } from '../partner-auth/current-partner.decorator';
import { PartnerAuthGuard } from '../partner-auth/partner-auth.guard';
import type { PartnerTokenPayload } from '../partner-auth/partner-auth.guard';
import { CreateMyPartnerServiceDto } from './dto/create-my-partner-service.dto';
import { UpdatePartnerServiceDto } from './dto/update-partner-service.dto';
import { PartnerServicesService } from './partner-services.service';
import { PartnerService } from './schemas/partner-service.schema';

@ApiTags('partner-services')
@Controller('partner-services')
export class PartnerServicesController {
  constructor(
    private readonly partnerServicesService: PartnerServicesService,
  ) {}

  // The /me routes are declared before ':id' so that path does not swallow
  // "me" as an object id.

  @Get('me')
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "View the signed-in partner's services" })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  findMine(
    @CurrentPartner() partner: PartnerTokenPayload,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<PartnerService[]> {
    return this.partnerServicesService.findAllForPartner(partner.sub, isActive);
  }

  @Post('me')
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a service to the signed-in partner' })
  createMine(
    @CurrentPartner() partner: PartnerTokenPayload,
    @Body() dto: CreateMyPartnerServiceDto,
  ): Promise<PartnerService> {
    return this.partnerServicesService.createForPartner(partner.sub, dto);
  }

  @Patch('me/:id')
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Activate or pause one of the partner's services" })
  updateMine(
    @CurrentPartner() partner: PartnerTokenPayload,
    @Param('id') id: string,
    @Body() dto: UpdatePartnerServiceDto,
  ): Promise<PartnerService> {
    return this.partnerServicesService.updateForPartner(partner.sub, id, dto);
  }
}
