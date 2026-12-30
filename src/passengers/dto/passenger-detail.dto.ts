import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingStatus, MealPreference, SeatClass } from '../../generated/prisma/client';

export class PassengerSeatDto {
  @ApiProperty() seatId: string;
  @ApiProperty({ example: '12A' }) seatNumber: string;
  @ApiProperty({ enum: SeatClass }) seatClass: SeatClass;
  @ApiProperty({ example: true }) isWindow: boolean;
  @ApiProperty({ example: false }) isAisle: boolean;
  @ApiProperty({ example: false }) hasExtraLegroom: boolean;
  @ApiProperty({ example: 5500 }) seatPrice: number;
}

export class PassengerBookingSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'A7K2M9' }) pnrCode: string;
  @ApiProperty({ enum: BookingStatus }) status: BookingStatus;
}

export class PassengerDetailDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'Mr' }) title: string;
  @ApiProperty({ example: 'John' }) firstName: string;
  @ApiProperty({ example: 'Doe' }) lastName: string;
  @ApiProperty({ example: '1990-05-15T00:00:00.000Z' }) dateOfBirth: Date;
  @ApiProperty({ example: 'MALE' }) gender: string;

  @ApiPropertyOptional({ example: 'A12345678' }) passportNumber?: string;
  @ApiPropertyOptional({ example: 'Indian' }) nationality?: string;
  @ApiPropertyOptional({ example: '2030-01-01T00:00:00.000Z' }) passportExpiry?: Date;

  @ApiProperty({ enum: MealPreference }) mealPreference: MealPreference;
  @ApiProperty({ example: 5 }) extraBaggageKg: number;

  @ApiPropertyOptional({ type: PassengerSeatDto }) seat?: PassengerSeatDto;
  @ApiProperty({ type: PassengerBookingSummaryDto }) booking: PassengerBookingSummaryDto;
}