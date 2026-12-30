import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus } from '../../generated/prisma/client';

export class UpdateBookingStatusDto {
  @ApiProperty({ enum: BookingStatus, example: 'COMPLETED' })
  @IsEnum(BookingStatus)
  status: BookingStatus;
}