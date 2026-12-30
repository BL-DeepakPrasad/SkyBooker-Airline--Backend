import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { BookingStatus } from '../../generated/prisma/client';

export enum BookingTimeFilter {
  UPCOMING = 'upcoming',
  PAST = 'past',
  ALL = 'all',
}

export class BookingQueryDto {
  @ApiPropertyOptional({ enum: BookingStatus, example: 'CONFIRMED' })
  @IsOptional() @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({
    enum: BookingTimeFilter,
    default: BookingTimeFilter.ALL,
    description: 'Filter by flight departure time vs now',
  })
  @IsOptional() @IsEnum(BookingTimeFilter)
  time?: BookingTimeFilter;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit?: number;
}