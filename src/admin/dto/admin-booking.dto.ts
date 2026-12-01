import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BOOKING_STATUSES, BOOKING_TYPES } from '../../bookings/booking-status';
import type { BookingStatus, BookingType } from '../../bookings/booking-status';

export class AdminBookingQueryDto {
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
  @IsIn(BOOKING_STATUSES)
  status?: BookingStatus;

  @IsOptional()
  @IsIn(BOOKING_TYPES)
  bookingType?: BookingType;
}
