import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPartner } from '../partner-auth/current-partner.decorator';
import { PartnerAuthGuard } from '../partner-auth/partner-auth.guard';
import type { PartnerTokenPayload } from '../partner-auth/partner-auth.guard';
import { UpdateMyPartnerDto } from './dto/update-my-partner.dto';
import { Partner } from './partner.schema';
import { PartnersService } from './partners.service';
import type { SubmitForReviewResult } from './partners.service';

@ApiTags('partners')
@Controller('partners')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  // The /me routes are declared before ':id' so that path does not swallow
  // "me" as an object id.

  @Get('me')
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'View the signed-in partner' })
  findMine(@CurrentPartner() partner: PartnerTokenPayload): Promise<Partner> {
    return this.partnersService.findMe(partner.sub);
  }

  @Patch('me')
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Update the signed-in partner's own profile",
    description:
      'Accepts only the fields a partner may change about themselves. ' +
      "verificationStatus and status are Washbin's to set and are rejected.",
  })
  updateMine(
    @CurrentPartner() partner: PartnerTokenPayload,
    @Body() dto: UpdateMyPartnerDto,
  ): Promise<Partner> {
    return this.partnersService.updateMe(partner.sub, dto);
  }

  @Post('me/submit-for-review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(PartnerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Put the signed-in partner forward for verification',
    description:
      'Moves pending or rejected to submitted. Refused with 400 when the ' +
      'profile is incomplete or no service has been chosen.',
  })
  submitForReview(
    @CurrentPartner() partner: PartnerTokenPayload,
  ): Promise<SubmitForReviewResult> {
    return this.partnersService.submitForReview(partner.sub);
  }
}
