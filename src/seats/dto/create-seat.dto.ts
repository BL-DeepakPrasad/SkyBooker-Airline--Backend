import {
  IsEnum, IsInt, IsNumber, IsOptional, IsString, IsBoolean,
  Min, Max, Length, ArrayMinSize, ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SeatClass } from '../../generated/prisma/client';

export class SeatSectionDto {
  @ApiProperty({ enum: SeatClass, example: 'ECONOMY' })
  @IsEnum(SeatClass)
  seatClass: SeatClass;

  @ApiProperty({ example: 28, description: 'Number of rows in this section' })
  @IsInt() @Min(1) @Max(100)
  rows: number;

  @ApiProperty({ example: 6, description: 'Seats per row (columns)' })
  @IsInt() @Min(1) @Max(10)
  columns: number;

  @ApiPropertyOptional({ example: 'A', description: 'Starting column letter (default: A)' })
  @IsOptional() @IsString() @Length(1, 1)
  startColumn?: string;

  @ApiPropertyOptional({
    example: 1.0,
    description: 'Price multiplier. Defaults by class: ECONOMY=1.0, BUSINESS=2.5, FIRST=4.0',
  })
  @IsOptional() @IsNumber() @Min(0.1) @Max(10)
  priceMultiplier?: number;

  @ApiPropertyOptional({
    example: false,
    description: 'Apply extra-legroom flag to every seat in this section',
  })
  @IsOptional() @IsBoolean()
  extraLegroom?: boolean;
}

export class CreateSeatMapDto {
  @ApiProperty({
    type: [SeatSectionDto],
    description: 'Sections of the cabin. Sum of (rows × columns) must equal flight.totalSeats.',
  })
  @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SeatSectionDto)
  sections: SeatSectionDto[];
}