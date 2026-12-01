import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import {
  PartnerStatus,
  VerificationStatus,
} from '../../partners/partner.schema';

export class AdminPartnerQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(PartnerStatus)
  status?: PartnerStatus;

  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;
}

export class UpdateAdminPartnerStatusDto {
  @IsEnum(PartnerStatus)
  status!: PartnerStatus;
}

export class RejectAdminPartnerDto {
  @IsString()
  @MinLength(3)
  reason!: string;
}
