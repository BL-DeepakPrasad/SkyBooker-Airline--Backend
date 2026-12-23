import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SeatClass, SeatStatus } from '../../generated/prisma/client';

export class SeatResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() flightId: string;
  @ApiProperty({ example: '12A' }) seatNumber: string;
  @ApiProperty({ enum: SeatClass }) seatClass: SeatClass;
  @ApiProperty({ example: 12 }) row: number;
  @ApiProperty({ example: 'A' }) column: string;
  @ApiProperty({ example: true }) isWindow: boolean;
  @ApiProperty({ example: false }) isAisle: boolean;
  @ApiProperty({ example: false }) hasExtraLegroom: boolean;
  @ApiProperty({ enum: SeatStatus }) status: SeatStatus;
  @ApiProperty({ example: 1.0 }) priceMultiplier: number;
  @ApiPropertyOptional({ example: '2026-12-22T10:15:00.000Z' }) heldUntil?: Date;
}