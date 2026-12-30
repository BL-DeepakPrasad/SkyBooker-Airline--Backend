import {
  IsString, IsEmail, IsUUID, IsArray, IsEnum, IsOptional,
  IsDateString, IsInt, Min, Max, MaxLength,
  ValidateNested, ArrayMinSize, ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MealPreference, TripType } from '../../generated/prisma/client';
import { CreatePassengerDto } from './create-passenger.dto';

/** Airlines cap bookings at 9 passengers (IATA standard). */
export const MAX_PASSENGERS_PER_BOOKING = 9;


export class CreateBookingDto {
  @ApiProperty({ example: 'uuid-of-flight' })
  @IsUUID()
  flightId: string;

  @ApiProperty({
    type: [CreatePassengerDto],
    description: 'One passenger per seat. Count = number of seats to hold.',
  })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_PASSENGERS_PER_BOOKING)
  @ValidateNested({ each: true }) @Type(() => CreatePassengerDto)
  passengers: CreatePassengerDto[];

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  contactEmail: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString() @MaxLength(20)
  contactPhone: string;

  @ApiPropertyOptional({ enum: TripType, default: TripType.ONE_WAY })
  @IsOptional() @IsEnum(TripType)
  tripType?: TripType;
}