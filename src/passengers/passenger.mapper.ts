import { BookingStatus, MealPreference, SeatClass } from '../generated/prisma/client';
import { PassengerDetailDto } from './dto/passenger-detail.dto';

export const PASSENGER_DETAIL_SELECT = {
  id: true,
  title: true,
  firstName: true,
  lastName: true,
  dateOfBirth: true,
  gender: true,
  passportNumber: true,
  nationality: true,
  passportExpiry: true,
  mealPreference: true,
  extraBaggageKg: true,
  bookingSeat: {
    select: {
      seatPrice: true,
      seat: {
        select: {
          id: true,
          seatNumber: true,
          seatClass: true,
          isWindow: true,
          isAisle: true,
          hasExtraLegroom: true,
        },
      },
    },
  },
  booking: {
    select: { id: true, pnrCode: true, status: true },
  },
} as const;

export interface PassengerDetailRecord {
  id: string;
  title: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: string;
  passportNumber: string | null;
  nationality: string | null;
  passportExpiry: Date | null;
  mealPreference: MealPreference;
  extraBaggageKg: number;
  bookingSeat: {
    seatPrice: number;
    seat: {
      id: string;
      seatNumber: string;
      seatClass: SeatClass;
      isWindow: boolean;
      isAisle: boolean;
      hasExtraLegroom: boolean;
    };
  } | null;
  booking: { id: string; pnrCode: string; status: BookingStatus };
}

export function toPassengerDetailDto(r: PassengerDetailRecord): PassengerDetailDto {
  return {
    id: r.id,
    title: r.title,
    firstName: r.firstName,
    lastName: r.lastName,
    dateOfBirth: r.dateOfBirth,
    gender: r.gender,
    passportNumber: r.passportNumber ?? undefined,
    nationality: r.nationality ?? undefined,
    passportExpiry: r.passportExpiry ?? undefined,
    mealPreference: r.mealPreference,
    extraBaggageKg: r.extraBaggageKg,
    seat: r.bookingSeat
      ? {
          seatId: r.bookingSeat.seat.id,
          seatNumber: r.bookingSeat.seat.seatNumber,
          seatClass: r.bookingSeat.seat.seatClass,
          isWindow: r.bookingSeat.seat.isWindow,
          isAisle: r.bookingSeat.seat.isAisle,
          hasExtraLegroom: r.bookingSeat.seat.hasExtraLegroom,
          seatPrice: r.bookingSeat.seatPrice,
        }
      : undefined,
    booking: r.booking,
  };
}