import { AirlineResponseDto } from './dto/airline-response.dto';

export const AIRLINE_SELECT = {
  id: true,
  iataCode: true,
  name: true,
  country: true,
  isActive: true,
} as const;

export interface AirlineRecord {
  id: string;
  iataCode: string;
  name: string;
  country: string;
  isActive: boolean;
}

export function toAirlineResponseDto(a: AirlineRecord): AirlineResponseDto {
  return {
    id: a.id,
    iataCode: a.iataCode,
    name: a.name,
    country: a.country,
    isActive: a.isActive,
  };
}