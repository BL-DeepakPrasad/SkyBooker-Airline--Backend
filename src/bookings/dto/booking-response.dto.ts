import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  BookingStatus,
  MealPreference,
  SeatClass,
  TripType,
} from '../../generated/prisma/client';

export class FareSummaryDto {
  @ApiProperty({ example: 11000 }) baseFare: number;
  @ApiProperty({ example: 550 }) gst: number;
  @ApiProperty({ example: 1000 }) fuelSurcharge: number;
  @ApiProperty({ example: 1550 }) taxes: number;
  @ApiProperty({ example: 2500 }) baggageFee: number;
  @ApiProperty({ example: 2500 }) ancillaryFare: number;
  @ApiProperty({ example: 15050 }) totalFare: number;
  @ApiProperty({ example: 'INR' }) currency: string;
}

export class BookingSeatSummaryDto {
  @ApiProperty() seatId: string;
  @ApiProperty({ example: '12A' }) seatNumber: string;
  @ApiProperty({ enum: SeatClass }) seatClass: SeatClass;
  @ApiProperty({ example: true }) isWindow: boolean;
  @ApiProperty({ example: false }) isAisle: boolean;
  @ApiProperty({ example: false }) hasExtraLegroom: boolean;
  @ApiProperty({ example: 5500 }) seatPrice: number;
}

export class PassengerResponseDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'Mr' }) title: string;
  @ApiProperty({ example: 'Raj' }) firstName: string;
  @ApiProperty({ example: 'Sharma' }) lastName: string;
  @ApiProperty({ example: '1990-05-15T00:00:00.000Z' }) dateOfBirth: Date;
  @ApiProperty({ example: 'MALE' }) gender: string;
  @ApiPropertyOptional({ example: 'A12345678' }) passportNumber?: string;
  @ApiPropertyOptional({ example: 'Indian' }) nationality?: string;
  @ApiPropertyOptional({ example: '2030-01-01T00:00:00.000Z' })
  passportExpiry?: Date;
  @ApiProperty({ enum: MealPreference }) mealPreference: MealPreference;
  @ApiProperty({ example: 5 }) extraBaggageKg: number;
  @ApiPropertyOptional({ type: BookingSeatSummaryDto })
  seat?: BookingSeatSummaryDto;
}

export class BookingFlightSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'AI-101' }) flightNumber: string;
  @ApiProperty({ example: 'AI' }) airlineCode: string;
  @ApiProperty({ example: 'Air India' }) airlineName: string;
  @ApiProperty({ example: 'DEL' }) originCode: string;
  @ApiProperty({ example: 'Delhi' }) originCity: string;
  @ApiProperty({ example: 'BOM' }) destinationCode: string;
  @ApiProperty({ example: 'Mumbai' }) destinationCity: string;
  @ApiProperty({ example: '2026-12-22T08:00:00.000Z' }) departureTime: Date;
  @ApiProperty({ example: '2026-12-22T10:30:00.000Z' }) arrivalTime: Date;
}

export class BookingResponseDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'A7K2M9' }) pnrCode: string;
  @ApiProperty({ enum: BookingStatus }) status: BookingStatus;
  @ApiProperty({ enum: TripType }) tripType: TripType;

  @ApiProperty({ example: 'raj@example.com' }) contactEmail: string;
  @ApiProperty({ example: '+919876543210' }) contactPhone: string;

  @ApiProperty({ type: BookingFlightSummaryDto })
  flight: BookingFlightSummaryDto;
  @ApiProperty({ type: [PassengerResponseDto] })
  passengers: PassengerResponseDto[];
  @ApiProperty({ type: FareSummaryDto }) fareSummary: FareSummaryDto;

  @ApiProperty({ example: '2026-12-22T08:00:00.000Z' }) createdAt: Date;
  @ApiPropertyOptional({ example: '2026-12-22T08:15:00.000Z' })
  expiresAt?: Date;
  @ApiPropertyOptional({ example: 'pay_xyz' }) paymentId?: string;
}
