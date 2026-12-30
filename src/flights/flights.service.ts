import {
  Injectable, Logger, NotFoundException, ConflictException, BadRequestException,
} from '@nestjs/common';

import { CreateFlightDto } from './dto/create-flight.dto';
import { UpdateFlightDto } from './dto/update-flight.dto';
import { FlightSortBy,SortOrder } from '../common/enums';
import { FlightResponseDto } from './dto/flight-response.dto';
import { FLIGHT_SELECT, toFlightResponseDto } from './flight.mapper';
import { DatabaseService } from '../database/database.service';
import { ApiResponse } from '../common/api-response.dto';
import { PaginatedDto } from '../common/paginated.dto';
import { fromZonedTime } from 'date-fns-tz';
import { SearchFlightsQueryDto } from './dto/search-flights-query.dto';


@Injectable()
export class FlightsService {
  private readonly logger = new Logger(FlightsService.name);

  constructor(private readonly prisma: DatabaseService) {}

  // helper methods to check fk

  private async assertAirlineExists(id: string): Promise<void> {
    const a = await this.prisma.airline.findUnique({ where: { id }, select: { id: true } });
    if (!a) throw new NotFoundException(`Airline ${id} not found`);
  }

  private async assertAirportExists(id: string, label: 'origin' | 'destination'): Promise<void> {
    const a = await this.prisma.airport.findUnique({ where: { id }, select: { id: true } });
    if (!a) throw new NotFoundException(`${label} airport ${id} not found`);
  }

  // ---------- Create ----------
  // check foreign keys, 
  async createFlight(dto: CreateFlightDto): Promise<ApiResponse<FlightResponseDto>> {
    // Validate FK targets exist
    await Promise.all([
      this.assertAirlineExists(dto.airlineId),
      this.assertAirportExists(dto.originAirportId, 'origin'),
      this.assertAirportExists(dto.destinationAirportId, 'destination'),
    ]);

    // check that origin and destination differ, departure < arrival, departure in future
    if (dto.originAirportId === dto.destinationAirportId) {
      throw new BadRequestException('Origin and destination airports must differ');
    }
    if (dto.departureTime >= dto.arrivalTime) {
      throw new BadRequestException('Arrival time must be after departure time');
    }
    if (dto.departureTime <= new Date()) {
      throw new BadRequestException('Departure time must be in the future');
    }

    // check for duplicate flight number for the same airline
    // if exits, throw ConflictException
    const dup = await this.prisma.flight.findUnique({
      where: {
        airlineId_flightNumber: {
          airlineId: dto.airlineId,
          flightNumber: dto.flightNumber,
        },
      },
      select: { id: true },
    });
    if (dup) {
      throw new ConflictException(
        `Flight ${dto.flightNumber} already exists for this airline`,
      );
    }

    // calculate duration in minutes
    const durationMinutes = Math.round(
      (dto.arrivalTime.getTime() - dto.departureTime.getTime()) / 60000,
    );

    const flight = await this.prisma.flight.create({
      data: {
        flightNumber: dto.flightNumber,
        airlineId: dto.airlineId,
        originAirportId: dto.originAirportId,
        destinationAirportId: dto.destinationAirportId,
        departureTime: dto.departureTime,
        arrivalTime: dto.arrivalTime,
        durationMinutes,
        aircraftType: dto.aircraftType,
        totalSeats: dto.totalSeats,
        availableSeats: dto.totalSeats,   
        basePrice: dto.basePrice,
      },
      select: FLIGHT_SELECT,
    });

    this.logger.log(
      `Flight created: ${flight.flightNumber} (${dto.originAirportId} → ${dto.destinationAirportId})`,
    );

    return new ApiResponse(201, 'Flight created', toFlightResponseDto(flight));
  }

  private readonly flightsCache = new Map<
  string,
  { expiresAt: number; data: ApiResponse<PaginatedDto<FlightResponseDto>> }
>();
private readonly inFlight = new Map<
  string,
  Promise<ApiResponse<PaginatedDto<FlightResponseDto>>>
>();

async findAllFlights(
  page = 1,
  limit = 20,
): Promise<ApiResponse<PaginatedDto<FlightResponseDto>>> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const cacheKey = `flights:p${safePage}:l${safeLimit}`;

  const cached = this.flightsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const existing = this.inFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const skip = (safePage - 1) * safeLimit;
    const records = await this.prisma.flight.findMany({
      skip,
      take: safeLimit,
      select: FLIGHT_SELECT,
      orderBy: { departureTime: 'asc' },
    });
    const total = await this.prisma.flight.count();

    const response = new ApiResponse(
      200,
      'Flights retrieved',
      new PaginatedDto(records.map(toFlightResponseDto), total, safePage, safeLimit),
    );

    this.flightsCache.set(cacheKey, {
      expiresAt: Date.now() + 30_000,
      data: response,
    });

    return response;
  })().finally(() => {
    this.inFlight.delete(cacheKey);
  });

  this.inFlight.set(cacheKey, promise);
  return promise;
}

  // ---------- Find one ----------

  async findOneFlight(id: string): Promise<ApiResponse<FlightResponseDto>> {
    const flight = await this.prisma.flight.findUnique({
      where: { id },
      select: FLIGHT_SELECT,
    });
    if (!flight) throw new NotFoundException('Flight not found');

    return new ApiResponse(200, 'Flight retrieved', toFlightResponseDto(flight));
  }

  // ---------- Search: origin , destination ,  date ----------

  async searchFlights(query: SearchFlightsQueryDto): Promise<ApiResponse<FlightResponseDto[]>> {
  const originCode = query.origin.toUpperCase();
  const destCode = query.destination.toUpperCase();

  // --- Basic sanity ---
  if (originCode === destCode) {
    throw new BadRequestException('Origin and destination must differ');
  }
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw new BadRequestException('minPrice cannot be greater than maxPrice');
  }
  if (
    query.departureAfter &&
    query.departureBefore &&
    query.departureAfter >= query.departureBefore
  ) {
    throw new BadRequestException('departureAfter must be before departureBefore');
  }
  if (
    query.arrivalAfter &&
    query.arrivalBefore &&
    query.arrivalAfter >= query.arrivalBefore
  ) {
    throw new BadRequestException('arrivalAfter must be before arrivalBefore');
  }

  // --- Resolve IATA codes → IDs ---
  const [origin, destination] = await Promise.all([
    this.prisma.airport.findUnique({
      where: { iataCode: originCode }, select: { id: true ,timezone: true},
    }),
    this.prisma.airport.findUnique({
      where: { iataCode: destCode }, select: { id: true ,timezone: true},
    }),
  ]);
  if (!origin) throw new NotFoundException(`Origin airport ${originCode} not found`);
  if (!destination) throw new NotFoundException(`Destination airport ${destCode} not found`);

  let airlineIdFilter: string | undefined;
  if (query.airline) {
    const airline = await this.prisma.airline.findUnique({
      where: { iataCode: query.airline.toUpperCase() },
      select: { id: true },
    });
    if (!airline) throw new NotFoundException(`Airline ${query.airline} not found`);
    airlineIdFilter = airline.id;
  }

 

  // resolve timezone
  const timezone = query.timezone ?? origin.timezone ?? 'UTC';

   // Validate the timezone string — throws RangeError on invalid names
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
  } catch {
    throw new BadRequestException(`Invalid timezone: ${timezone}`);
  }

  // --- UTC day window ---
   const dayStart = fromZonedTime(`${query.date} 00:00`, timezone);
  const nextDay = new Date(query.date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const nextDayStr = nextDay.toISOString().slice(0, 10);  // "2026-12-23"
  const dayEnd = fromZonedTime(`${nextDayStr} 00:00`, timezone);

  // Helper: "HH:MM" → Date offset from dayStart
  const atTime = (hhmm: string): Date =>
    fromZonedTime(`${query.date} ${hhmm}`, timezone);

  // --- Build where clause ---
  const departureBounds: { gte: Date; lt: Date } = {
    gte: dayStart,
    lt: dayEnd,
  };
  if (query.departureAfter) {
    departureBounds.gte = atTime(query.departureAfter);   // narrows [gte]
  }
  if (query.departureBefore) {
    departureBounds.lt = atTime(query.departureBefore);   // narrows [lt]
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    originAirportId: origin.id,
    destinationAirportId: destination.id,
    departureTime: departureBounds,
    availableSeats: { gte: query.passengers ?? 1 },
    status: { not: 'CANCELLED' },
  };

  if (airlineIdFilter) where.airlineId = airlineIdFilter;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.basePrice = {};
    if (query.minPrice !== undefined) where.basePrice.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.basePrice.lte = query.maxPrice;
  }

  if (query.arrivalAfter || query.arrivalBefore) {
    where.arrivalTime = {};
    if (query.arrivalAfter)  where.arrivalTime.gte = atTime(query.arrivalAfter);
    if (query.arrivalBefore) where.arrivalTime.lt  = atTime(query.arrivalBefore);
  }

  // --- Sorting ---
  const sortBy = query.sortBy ?? FlightSortBy.DEPARTURE;
  const sortOrder = query.sortOrder ?? SortOrder.ASC;
  const orderBy =
    sortBy === FlightSortBy.PRICE     ? { basePrice: sortOrder } :
    sortBy === FlightSortBy.DURATION  ? { durationMinutes: sortOrder } :
    sortBy === FlightSortBy.ARRIVAL   ? { arrivalTime: sortOrder } :
    /* DEPARTURE default */             { departureTime: sortOrder };

  const flights = await this.prisma.flight.findMany({
    where,
    select: FLIGHT_SELECT,
    orderBy,
  });

  return new ApiResponse(
    200,
    `Found ${flights.length} flight(s)`,
    flights.map(toFlightResponseDto),
  );
}

  // ---------- Update ----------

  async update(id: string, dto: UpdateFlightDto): Promise<ApiResponse<FlightResponseDto>> {
    const existing = await this.prisma.flight.findUnique({
      where: { id },
      select: { id: true, departureTime: true, arrivalTime: true, airlineId: true, flightNumber: true },
    });
    if (!existing) throw new NotFoundException('Flight not found');

    // Validate time changes: new departure < new arrival
    const newDeparture = dto.departureTime ?? existing.departureTime;
    const newArrival = dto.arrivalTime ?? existing.arrivalTime;
    if (newDeparture >= newArrival) {
      throw new BadRequestException('Arrival time must be after departure time');
    }

    // Duplicate flight number check (only if flightNumber is being changed)
    if (dto.flightNumber && dto.flightNumber !== existing.flightNumber) {
      const dup = await this.prisma.flight.findUnique({
        where: {
          airlineId_flightNumber: {
            airlineId: existing.airlineId,
            flightNumber: dto.flightNumber,
          },
        },
        select: { id: true },
      });
      if (dup && dup.id !== id) {
        throw new ConflictException(
          `Flight ${dto.flightNumber} already exists for this airline`,
        );
      }
    }

    // Recalculate duration if either time changed
    const durationMinutes = Math.round(
      (newArrival.getTime() - newDeparture.getTime()) / 60000,
    );

    const updated = await this.prisma.flight.update({
      where: { id },
      data: { ...dto, durationMinutes },
      select: FLIGHT_SELECT,
    });

    this.logger.log(`Flight updated: ${updated.flightNumber}`);
    return new ApiResponse(200, 'Flight updated', toFlightResponseDto(updated));
  }

  // ---------- Delete ----------

  async remove(id: string): Promise<ApiResponse<null>> {
    const existing = await this.prisma.flight.findUnique({
      where: { id },
      select: { id: true, flightNumber: true },
    });
    if (!existing) throw new NotFoundException('Flight not found');

    try {
      await this.prisma.flight.delete({ where: { id } });
    } catch (error: unknown) {
      // P2003 — FK constraint (bookings exist later)
      if (
        typeof error === 'object' && error !== null &&
        'code' in error && (error as { code: string }).code === 'P2003'
      ) {
        throw new BadRequestException(
          'Cannot delete flight with existing bookings. Cancel it instead.',
        );
      }
      throw error;
    }

    this.logger.warn(`Flight deleted: ${existing.flightNumber}`);
    return new ApiResponse(200, 'Flight deleted', null);
  }
}