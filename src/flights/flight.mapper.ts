import { formatInTimeZone } from 'date-fns-tz';
import { FlightStatus } from '../generated/prisma/client';
import { FlightResponseDto } from './dto/flight-response.dto';

export const FLIGHT_SELECT = {
  id: true,
  flightNumber: true,
  departureTime: true,
  arrivalTime: true,
  durationMinutes: true,
  aircraftType: true,
  totalSeats: true,
  availableSeats: true,
  _count: { select: { seats: true } },
  basePrice: true,
  status: true,
  airline: { select: { id: true, iataCode: true, name: true } },
  originAirport: { select: { id: true, iataCode: true, city: true, name: true ,timezone: true} },
  destinationAirport: { select: { id: true, iataCode: true, city: true, name: true ,timezone: true} },
} as const;

export interface FlightRecord {
  id: string;
  flightNumber: string;
  departureTime: Date;
  arrivalTime: Date;
  durationMinutes: number;
  aircraftType: string;
  totalSeats: number;
  availableSeats: number;
  _count: { seats: number };
  basePrice: number;
  status: FlightStatus;
  airline: { id: string; iataCode: string; name: string };
  originAirport: { id: string; iataCode: string; city: string; name: string; timezone: string };
  destinationAirport: { id: string; iataCode: string; city: string; name: string; timezone: string };
}

export function toFlightResponseDto(r: FlightRecord): FlightResponseDto {
  const depTz = r.originAirport.timezone;
  const arrTz = r.destinationAirport.timezone;

  return {
    id: r.id,
    flightNumber: r.flightNumber,

    // Departure — UTC + origin local
    departureTime: r.departureTime,
    departureLocal: formatInTimeZone(r.departureTime, depTz, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    departureDisplay: formatInTimeZone(r.departureTime, depTz, 'dd MMM yyyy, HH:mm'),
    departureTimezone: depTz,

    // Arrival — UTC + destination local
    arrivalTime: r.arrivalTime,
    arrivalLocal: formatInTimeZone(r.arrivalTime, arrTz, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    arrivalDisplay: formatInTimeZone(r.arrivalTime, arrTz, 'dd MMM yyyy, HH:mm'),
    arrivalTimezone: arrTz,

    durationMinutes: r.durationMinutes,
    aircraftType: r.aircraftType,
    totalSeats: r.totalSeats,
    availableSeats: r.availableSeats,
    basePrice: r.basePrice,
    status: r.status,
    seatMapConfigured: r._count.seats > 0,

    airline: r.airline,
    originAirport: r.originAirport,
    destinationAirport: r.destinationAirport,
  };

}