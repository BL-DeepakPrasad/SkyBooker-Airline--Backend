import {
  IsString, IsDateString, IsOptional, IsInt, IsNumber,
  IsEnum, Length, Min, Max, Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FlightSortBy, SortOrder, Timezone } from '../../common/enums';

const TIME_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;


export class SearchFlightsQueryDto {
  // --- Required ---
  @ApiProperty({ example: 'DEL' })
  @IsString() @Length(3, 3)
  origin: string;

  @ApiProperty({ example: 'BOM' })
  @IsString() @Length(3, 3)
  destination: string;

  @ApiProperty({ example: '2026-12-22', description: 'Travel date (UTC)' })
  @IsDateString()
  date: string;

  // --- Existing ---
  @ApiPropertyOptional({ example: 2, description: 'Minimum available seats' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20)
  passengers?: number;

  // --- Price range ---
  @ApiPropertyOptional({ example: 3000, description: 'Minimum base price' })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ example: 10000, description: 'Maximum base price' })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  maxPrice?: number;

  // --- Airline ---
  @ApiPropertyOptional({ example: 'AI', description: 'Airline IATA code' })
  @IsOptional() @IsString() @Length(2, 2)
  airline?: string;

  // --- Time-of-day windows (HH:MM, UTC, relative to travel day) ---
  @ApiPropertyOptional({ example: '06:00', description: 'Depart at or after (UTC)' })
  @IsOptional() @Matches(TIME_HHMM, { message: 'departureAfter must be HH:MM' })
  departureAfter?: string;

  @ApiPropertyOptional({ example: '12:00', description: 'Depart before (UTC, exclusive)' })
  @IsOptional() @Matches(TIME_HHMM, { message: 'departureBefore must be HH:MM' })
  departureBefore?: string;

  @ApiPropertyOptional({ example: '10:00', description: 'Arrive before (UTC, exclusive)' })
  @IsOptional() @Matches(TIME_HHMM, { message: 'arrivalBefore must be HH:MM' })
  arrivalBefore?: string;

  @ApiPropertyOptional({ example: '18:00', description: 'Arrive at or after (UTC)' })
  @IsOptional() @Matches(TIME_HHMM, { message: 'arrivalAfter must be HH:MM' })
  arrivalAfter?: string;

   //timezone--
    @ApiPropertyOptional({
      enum:Timezone,
      default: Timezone.Aise_Kolkata,
      example: 'Asia/Kolkata',
      description:
        'IANA timezone for interpreting date + time filters. ' +
        'Defaults to the origin airport\'s timezone. ' +
        'Use "UTC" to interpret everything in UTC.',
    })
    @IsOptional() @IsEnum(Timezone)
    timezone?: string;

  // --- Sorting ---
  @ApiPropertyOptional({ enum: FlightSortBy, default: FlightSortBy.DEPARTURE })
  @IsOptional() @IsEnum(FlightSortBy)
  sortBy?: FlightSortBy;

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.ASC })
  @IsOptional() @IsEnum(SortOrder)
  sortOrder?: SortOrder;
}