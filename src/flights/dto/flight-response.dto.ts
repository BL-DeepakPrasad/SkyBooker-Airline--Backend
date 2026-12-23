import { ApiProperty } from '@nestjs/swagger';
import { FlightStatus } from '../../generated/prisma/client';

export class FlightAirlineDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'AI' }) iataCode: string;
  @ApiProperty({ example: 'Air India' }) name: string;
}

export class FlightAirportDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'DEL' }) iataCode: string;
  @ApiProperty({ example: 'Delhi' }) city: string;
  @ApiProperty({ example: 'Indira Gandhi International' }) name: string;
  @ApiProperty({ example: 'Asia/Kolkata' }) timezone: string;
}

export class FlightResponseDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'AI-101' }) flightNumber: string;

  // --- Departure ---
  @ApiProperty({ example: '2026-12-22T08:00:00.000Z', description: 'UTC time' })
  departureTime: Date;

  @ApiProperty({ example: '2026-12-22T13:30:00+05:30', description: 'Origin local time with offset' })
  departureLocal: string;

  @ApiProperty({ example: '22 Dec 2026, 13:30', description: 'Human-readable local time' })
  departureDisplay: string;

  @ApiProperty({ example: 'Asia/Kolkata', description: 'Origin airport timezone' })
  departureTimezone: string;

  // --- Arrival ---
  @ApiProperty({ example: '2026-12-22T10:30:00.000Z', description: 'UTC time' })
  arrivalTime: Date;

  @ApiProperty({ example: '2026-12-22T16:00:00+05:30', description: 'Destination local time with offset' })
  arrivalLocal: string;

  @ApiProperty({ example: '22 Dec 2026, 16:00', description: 'Human-readable local time' })
  arrivalDisplay: string;

  @ApiProperty({ example: 'Asia/Kolkata', description: 'Destination airport timezone' })
  arrivalTimezone: string;

  // --- Derived ---
  @ApiProperty({ example: 150 }) durationMinutes: number;
  @ApiProperty({ example: 'Boeing 737' }) aircraftType: string;
  @ApiProperty({ example: 180 }) totalSeats: number;
  @ApiProperty({ example: 180 }) availableSeats: number;
  @ApiProperty({ example: 5500 }) basePrice: number;
  @ApiProperty({ enum: FlightStatus }) status: FlightStatus;

  @ApiProperty({
  example: true,
  description: 'True if seat map is configured (admin created seats). Bookings require this.',
})
seatMapConfigured: boolean;

  // --- Relations ---
  @ApiProperty({ type: FlightAirlineDto }) airline: FlightAirlineDto;
  @ApiProperty({ type: FlightAirportDto }) originAirport: FlightAirportDto;
  @ApiProperty({ type: FlightAirportDto }) destinationAirport: FlightAirportDto;
}