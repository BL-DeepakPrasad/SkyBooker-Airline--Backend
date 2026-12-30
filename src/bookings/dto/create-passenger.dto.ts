import {
  IsString, IsEmail, IsUUID, IsArray, IsEnum, IsOptional,
  IsDateString, IsInt, Min, Max, MaxLength,
  ValidateNested, ArrayMinSize, ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MealPreference, TripType } from '../../generated/prisma/client';

/** Max extra baggage per passenger (kg) — 50 is generous. */
export const MAX_BAGGAGE_KG = 50;

export class CreatePassengerDto {
  @ApiProperty({ example: 'Mr' })
  @IsString() @MaxLength(10)
  title: string;

  @ApiProperty({ example: 'John' })
  @IsString() @MaxLength(50)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString() @MaxLength(50)
  lastName: string;

  @ApiProperty({ example: '1990-05-15', description: 'ISO date' })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ example: 'MALE', description: 'MALE | FEMALE | OTHER' })
  @IsString() @MaxLength(10)
  gender: string;

  @ApiPropertyOptional({ example: 'A12345678' })
  @IsOptional() @IsString() @MaxLength(20)
  passportNumber?: string;

  @ApiPropertyOptional({ example: 'Indian' })
  @IsOptional() @IsString() @MaxLength(60)
  nationality?: string;

  @ApiPropertyOptional({ example: '2030-01-01', description: 'Passport expiry (ISO date)' })
  @IsOptional() @IsDateString()
  passportExpiry?: string;

  @ApiPropertyOptional({ enum: MealPreference, default: MealPreference.VEG })
  @IsOptional() @IsEnum(MealPreference)
  mealPreference?: MealPreference;

  @ApiPropertyOptional({ example: 5, default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_BAGGAGE_KG)
  extraBaggageKg?: number;

  @ApiProperty({ example: 'uuid-of-seat', description: 'Seat assigned to this passenger' })
  @IsUUID()
  seatId: string;
}