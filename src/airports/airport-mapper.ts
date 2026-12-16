import { AirportResponseDto } from './dto/airport-response.dto';

export const AIRPORT_SELECT = {
  id: true,
  iataCode: true,
  name: true,
  city: true,
  country: true,
  timezone: true,
  latitude: true,
  longitude: true,
} as const;

export interface AirportRecord {
  id: string;
  iataCode: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  latitude: number | null;
  longitude: number | null;
}

export function toAirportResponseDto(a: AirportRecord): AirportResponseDto {
  return {
    id: a.id,
    iataCode: a.iataCode,
    name: a.name,
    city: a.city,
    country: a.country,
    timezone: a.timezone,
    latitude: a.latitude ?? undefined,
    longitude: a.longitude ?? undefined,
  };
}