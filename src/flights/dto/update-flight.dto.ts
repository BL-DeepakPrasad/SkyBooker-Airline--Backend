import { PartialType, OmitType } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateFlightDto } from './create-flight.dto';
import { FlightStatus } from '../../generated/prisma/client';

export class UpdateFlightDto extends PartialType(
  OmitType(CreateFlightDto, [
    'airlineId',
    'originAirportId',
    'destinationAirportId',
    'totalSeats',
  ] as const),
) {
  @ApiPropertyOptional({ enum: FlightStatus, example: FlightStatus.DELAYED })
  @IsOptional() @IsEnum(FlightStatus)
  status?: FlightStatus;
}