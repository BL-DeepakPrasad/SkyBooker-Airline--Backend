import {
  IsOptional, IsEnum, IsInt, IsString, IsDateString, Min, Max, MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { MealPreference } from '../../generated/prisma/client';
import { MAX_BAGGAGE_KG } from '../../common/constants';

/**
 * Editable fields on a passenger after booking.
 * Identity fields (name, DOB, gender, title) are intentionally NOT editable —
 * real airlines only allow corrections with approval.
 */
export class UpdatePassengerDto {
  @ApiPropertyOptional({ enum: MealPreference, example: 'JAIN' })
  @IsOptional() @IsEnum(MealPreference)
  mealPreference?: MealPreference;

  @ApiPropertyOptional({ example: 10, description: 'Total extra baggage (kg)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_BAGGAGE_KG)
  extraBaggageKg?: number;

  @ApiPropertyOptional({ example: 'A12345678' })
  @IsOptional() @IsString() @MaxLength(20)
  passportNumber?: string;

  @ApiPropertyOptional({ example: 'Indian' })
  @IsOptional() @IsString() @MaxLength(60)
  nationality?: string;

  @ApiPropertyOptional({ example: '2030-01-01' })
  @IsOptional() @IsDateString()
  passportExpiry?: string;
}