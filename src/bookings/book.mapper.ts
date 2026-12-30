import {
  BookingStatus, MealPreference, SeatClass, TripType,
} from '../generated/prisma/client';
import { BookingResponseDto } from './dto/booking-response.dto';
import { CURRENCY, GST_RATE } from './utils/fare.util';

export const BOOKING_SELECT = {
  id: true,
  pnrCode: true,
  status: true,
  tripType: true,
  baseFare: true,
  taxes: true,
  ancillaryFare: true,
  totalFare: true,
  contactEmail: true,
  contactPhone: true,
  paymentId: true,
  expiresAt: true,
  createdAt: true,
  flight: {
    select: {
      id: true,
      flightNumber: true,
      departureTime: true,
      arrivalTime: true,
      airline: { select: { iataCode: true, name: true } },
      originAirport: { select: { iataCode: true, city: true } },
      destinationAirport: { select: { iataCode: true, city: true } },
    },
  },
  passengers: {
    select: {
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
    },
  },
} as const;

export interface BookingRecord {
  id: string;
  pnrCode: string;
  status: BookingStatus;
  tripType: TripType;
  baseFare: number;
  taxes: number;
  ancillaryFare: number;
  totalFare: number;
  contactEmail: string;
  contactPhone: string;
  paymentId: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  flight: {
    id: string;
    flightNumber: string;
    departureTime: Date;
    arrivalTime: Date;
    airline: { iataCode: string; name: string };
    originAirport: { iataCode: string; city: string };
    destinationAirport: { iataCode: string; city: string };
  };
  passengers: Array<{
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
  }>;
}

export function toBookingResponseDto(r: BookingRecord): BookingResponseDto {
  // Recompute fine-grained fare breakdown from stored totals
  const gst = Math.round(r.baseFare * GST_RATE);
  const fuelSurcharge = r.taxes - gst;
  const baggageFee = r.ancillaryFare;

  return {
    id: r.id,
    pnrCode: r.pnrCode,
    status: r.status,
    tripType: r.tripType,
    contactEmail: r.contactEmail,
    contactPhone: r.contactPhone,
    flight: {
      id: r.flight.id,
      flightNumber: r.flight.flightNumber,
      airlineCode: r.flight.airline.iataCode,
      airlineName: r.flight.airline.name,
      originCode: r.flight.originAirport.iataCode,
      originCity: r.flight.originAirport.city,
      destinationCode: r.flight.destinationAirport.iataCode,
      destinationCity: r.flight.destinationAirport.city,
      departureTime: r.flight.departureTime,
      arrivalTime: r.flight.arrivalTime,
    },
    passengers: r.passengers.map((p) => ({
      id: p.id,
      title: p.title,
      firstName: p.firstName,
      lastName: p.lastName,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender,
      passportNumber: p.passportNumber ?? undefined,
      nationality: p.nationality ?? undefined,
      passportExpiry: p.passportExpiry ?? undefined,
      mealPreference: p.mealPreference,
      extraBaggageKg: p.extraBaggageKg,
      seat: p.bookingSeat
        ? {
            seatId: p.bookingSeat.seat.id,
            seatNumber: p.bookingSeat.seat.seatNumber,
            seatClass: p.bookingSeat.seat.seatClass,
            isWindow: p.bookingSeat.seat.isWindow,
            isAisle: p.bookingSeat.seat.isAisle,
            hasExtraLegroom: p.bookingSeat.seat.hasExtraLegroom,
            seatPrice: p.bookingSeat.seatPrice,
          }
        : undefined,
    })),
    fareSummary: {
      baseFare: r.baseFare,
      gst,
      fuelSurcharge,
      taxes: r.taxes,
      baggageFee,
      ancillaryFare: r.ancillaryFare,
      totalFare: r.totalFare,
      currency: CURRENCY,
    },
    createdAt: r.createdAt,
    expiresAt: r.expiresAt ?? undefined,
    paymentId: r.paymentId ?? undefined,
  };
}