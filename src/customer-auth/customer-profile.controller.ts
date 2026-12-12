import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { CustomersService } from '../customers/customers.service';
import { Customer } from '../customers/customer.schema';
import { CurrentCustomer } from './current-customer.decorator';
import {
  CustomerAuthGuard,
  type CustomerTokenPayload,
} from './customer-auth.guard';

export class UpdateMyCustomerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  profileImage?: string;
}

/**
 * The only customer profile surface exposed to the mobile app.
 *
 * The id always comes from the verified access token. There deliberately is
 * no public `customers/:id` route: accepting an id from the URL would let one
 * customer read or edit another customer's personal data.
 */
@ApiTags('customers')
@ApiBearerAuth()
@UseGuards(CustomerAuthGuard)
@Controller('customers/me')
export class CustomerProfileController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({ summary: "View the signed-in customer's profile" })
  findMine(
    @CurrentCustomer() customer: CustomerTokenPayload,
  ): Promise<Customer> {
    return this.customersService.findOne(customer.sub);
  }

  @Patch()
  @ApiOperation({ summary: "Update the signed-in customer's profile" })
  updateMine(
    @CurrentCustomer() customer: CustomerTokenPayload,
    @Body() dto: UpdateMyCustomerDto,
  ): Promise<Customer> {
    return this.customersService.update(customer.sub, dto);
  }
}
