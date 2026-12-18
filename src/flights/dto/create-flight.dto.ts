import { IsString, IsUUID, IsInt, IsNumber, IsDate, IsNotEmpty, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFlightDto {
  @ApiProperty({ example: 'AI-101' })
  @IsString() @IsNotEmpty()
  flightNumber: string;

  @ApiProperty({ example: 'uuid-of-airline' })
  @IsUUID()
  airlineId: string;

  @ApiProperty({ example: 'uuid-of-origin-airport' })
  @IsUUID()
  originAirportId: string;

  @ApiProperty({ example: 'uuid-of-destination-airport' })
  @IsUUID()
  destinationAirportId: string;

  @ApiProperty({ example: '2026-12-20T10:00:00Z' })
  @Type(() => Date) @IsDate()
  departureTime: Date;

  @ApiProperty({ example: '2026-12-20T12:30:00Z' })
  @Type(() => Date) @IsDate()
  arrivalTime: Date;

  @ApiProperty({ example: 'Boeing 737' })
  @IsString() @IsNotEmpty()
  aircraftType: string;

  @ApiProperty({ example: 180 })
  @IsInt() @Min(1) @Max(1000)
  totalSeats: number;

  @ApiProperty({ example: 5500 })
  @IsNumber() @Min(0)
  basePrice: number;
}