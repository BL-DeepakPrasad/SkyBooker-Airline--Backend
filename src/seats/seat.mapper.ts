import { SeatClass, SeatStatus } from '../generated/prisma/client';
import { SeatResponseDto } from './dto/seat-response.dto';

export const SEAT_SELECT = {
  id: true,
  flightId: true,
  seatNumber: true,
  seatClass: true,
  row: true,
  column: true,
  isWindow: true,
  isAisle: true,
  hasExtraLegroom: true,
  status: true,
  priceMultiplier: true,
  heldUntil: true,
} as const;

export interface SeatRecord {
  id: string;
  flightId: string;
  seatNumber: string;
  seatClass: SeatClass;
  row: number;
  column: string;
  isWindow: boolean;
  isAisle: boolean;
  hasExtraLegroom: boolean;
  status: SeatStatus;
  priceMultiplier: number;
  heldUntil: Date | null;
}

export function toSeatResponseDto(s: SeatRecord): SeatResponseDto {
  return {
    id: s.id,
    flightId: s.flightId,
    seatNumber: s.seatNumber,
    seatClass: s.seatClass,
    row: s.row,
    column: s.column,
    isWindow: s.isWindow,
    isAisle: s.isAisle,
    hasExtraLegroom: s.hasExtraLegroom,
    status: s.status,
    priceMultiplier: s.priceMultiplier,
    heldUntil: s.heldUntil ?? undefined,
  };
}
