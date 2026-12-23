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

/** Default price multiplier per seat class. */
export function defaultMultiplier(cls: SeatClass): number {
  switch (cls) {
    case SeatClass.FIRST:    return 4.0;
    case SeatClass.BUSINESS: return 2.5;
    case SeatClass.ECONOMY:  return 1.0;
  }
}

/**
 * Compute window/aisle flags from the column's position in the row.
 * Assumes the aisle is centered in the section:
 *   - 6 columns (A-F): A=window, B=middle, C=aisle, D=aisle, E=middle, F=window
 *   - 4 columns (A-D): A=window, B=aisle,  C=aisle,  D=window
 *   - 5 columns:       A=window, B=middle, C=aisle,  D=middle, E=window
 *   - 3 columns:       A=window, B=aisle,  C=window
 */
export function computePositionFeatures(columnIndex: number, totalColumns: number,
): { isWindow: boolean; isAisle: boolean } {
  const isFirst = columnIndex === 0;
  const isLast = columnIndex === totalColumns - 1;

  if (isFirst || isLast) {
    return { isWindow: true, isAisle: false };
  }

  if (totalColumns % 2 === 0) {
    const leftAisle = totalColumns / 2 - 1;
    const rightAisle = totalColumns / 2;
    if (columnIndex === leftAisle || columnIndex === rightAisle) {
      return { isWindow: false, isAisle: true };
    }
  } else {
    const mid = Math.floor(totalColumns / 2);
    if (columnIndex === mid) {
      return { isWindow: false, isAisle: true };
    }
  }

  return { isWindow: false, isAisle: false };
}