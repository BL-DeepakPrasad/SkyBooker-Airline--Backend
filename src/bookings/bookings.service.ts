import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  HttpStatus,
} from '@nestjs/common';
import {
  Prisma,
  BookingStatus,
  MealPreference,
  Role,
  TripType,
} from '../generated/prisma/client';
import { DatabaseService } from '../database/database.service';
import { SeatsService } from '../seats/seats.service';
import { ApiResponse } from '../common/api-response.dto';
import { PaginatedDto } from '../common/paginated.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingQueryDto, BookingTimeFilter } from './dto/booking-query.dto';
import { AddOnDto } from './dto/add-on.dto';
import { BookingResponseDto } from './dto/booking-response.dto';
import { BOOKING_SELECT, toBookingResponseDto } from './book.mapper';
import { generatePnr, isValidPnrFormat } from './utils/pnr.util';
import {
  calculateFare,
  calculateBaggageFee,
  calculateTotalFare,
} from './utils/fare.util';

// ─── Module-level constants ─────────────────────────────────────
const BOOKING_HOLD_TTL_MINUTES = 15;
const MAX_PNR_ATTEMPTS = 5;

/**
 * Booking statuses that are still editable / cancellable.
 * PENDING = unpaid hold; CONFIRMED = paid.
 * Once COMPLETED, NO_SHOW, or CANCELLED → locked (no more changes).
 */
const EDITABLE_BOOKING_STATUSES = new Set<BookingStatus>([
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
]);

/**
 * Allowed admin status transitions.
 * Empty array = terminal state (no further transitions allowed).
 */
const ALLOWED_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.PENDING]: [BookingStatus.CANCELLED],
  [BookingStatus.CONFIRMED]:[BookingStatus.CANCELLED,BookingStatus.COMPLETED,BookingStatus.NO_SHOW,
  ],
  [BookingStatus.CANCELLED]: [],
  [BookingStatus.COMPLETED]: [],
  [BookingStatus.NO_SHOW]: [],
};

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: DatabaseService,
    private readonly seatsService: SeatsService,
  ) {}

  // CREATE — user holds seats, generates PNR, and creates booking row
  async create(
    dto: CreateBookingDto,
    userId: string,
  ): Promise<ApiResponse<BookingResponseDto>> {
    // 1. Validate flight
    const flight = await this.prisma.flight.findUnique({
      where: { id: dto.flightId },
      select: {
        id: true,
        flightNumber: true,
        totalSeats: true,
        basePrice: true,
        status: true,
        departureTime: true,
      },
    });
    if (!flight) throw new NotFoundException('Flight not found');
    if (flight.status === 'CANCELLED') {
      throw new BadRequestException('Flight is cancelled');
    }
    if (flight.departureTime <= new Date()) {
      throw new BadRequestException('Flight has already departed');
    }

    // 2. Seat map must be configured
    const seatCount = await this.prisma.seat.count({
      where: { flightId: dto.flightId },
    });
    if (seatCount === 0) {
      throw new ConflictException(
        'Seat map not configured for this flight — contact admin',
      );
    }

    // 3. Validate requested seats
    const seatIds = dto.passengers.map((p) => p.seatId);
    if (new Set(seatIds).size !== seatIds.length) {
      throw new BadRequestException('Duplicate seatId in the request');
    }

    const seats = await this.prisma.seat.findMany({
      where: { id: { in: seatIds } },
      select: {
        id: true,
        flightId: true,
        seatNumber: true,
        priceMultiplier: true,
      },
    });

    if (seats.length !== seatIds.length) {
      const found = new Set(seats.map((s) => s.id));
      const missing = seatIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Seat(s) not found: ${missing.join(', ')}`);
    }

    const wrongFlight = seats.find((s) => s.flightId !== dto.flightId);
    if (wrongFlight) {
      throw new BadRequestException(
        `Seat ${wrongFlight.seatNumber} does not belong to flight ${flight.flightNumber}`,
      );
    }

    // 4. Opportunistic sweep of expired holds for this flight
    await this.seatsService.releaseExpiredHolds(dto.flightId);

    // 5. Compute seat prices + fare
    const seatPriceMap = new Map<string, number>();
    const farePassengers = dto.passengers.map((p) => {
      const seat = seats.find((s) => s.id === p.seatId)!;
      const seatPrice =
        Math.round(flight.basePrice * seat.priceMultiplier * 100) / 100;
      seatPriceMap.set(p.seatId, seatPrice);
      return { seatPrice, extraBaggageKg: p.extraBaggageKg ?? 0 };
    });
    console.log(seatPriceMap);
    const fare = calculateFare(farePassengers);

    // 5b. Compute expiresAt ONCE — shared by every seat hold + the booking row
    const expiresAt = new Date(
      Date.now() + BOOKING_HOLD_TTL_MINUTES * 60 * 1000,
    );

    // 6. Transaction — all-or-nothing
    const full = await this.prisma.$transaction(async (tx) => {
      // 6a. Hold every seat atomically — first failure rolls back everything
      for (const seatId of seatIds) {
        await this.seatsService.holdSeat(seatId, expiresAt, tx);
      }

      // 6b. Generate unique PNR
      const pnrCode = await this.generateUniquePnr(tx);

      // 6c. Create booking
      const booking = await tx.booking.create({
        data: {
          userId,
          flightId: dto.flightId,
          pnrCode,
          tripType: dto.tripType ?? TripType.ONE_WAY,
          status: BookingStatus.PENDING,
          baseFare: fare.baseFare,
          taxes: fare.taxes,
          ancillaryFare: fare.ancillaryFare,
          totalFare: fare.totalFare,
          contactEmail: dto.contactEmail,
          contactPhone: dto.contactPhone,
          expiresAt,
        },
        select: { id: true },
      });

      // 6d. Create passengers + bookingSeats
      const bookingSeatsData: Array<{
        bookingId: string;
        seatId: string;
        passengerId: string;
        seatPrice: number;
      }> = [];

      for (let i = 0; i < dto.passengers.length; i++) {
        const p = dto.passengers[i];
        const created = await tx.passenger.create({
          data: {
            bookingId: booking.id,
            title: p.title,
            firstName: p.firstName,
            lastName: p.lastName,
            dateOfBirth: new Date(p.dateOfBirth),
            gender: p.gender,
            passportNumber: p.passportNumber ?? null,
            nationality: p.nationality ?? null,
            passportExpiry: p.passportExpiry
              ? new Date(p.passportExpiry)
              : null,
            mealPreference: p.mealPreference ?? MealPreference.VEG,
            extraBaggageKg: p.extraBaggageKg ?? 0,
          },
          select: { id: true },
        });
        bookingSeatsData.push({
          bookingId: booking.id,
          seatId: p.seatId,
          passengerId: created.id,
          seatPrice: seatPriceMap.get(p.seatId)!,
        });
      }

      await tx.bookingSeat.createMany({ data: bookingSeatsData });

      // 6e. Return the record — COMMIT happens right after this callback returns
      return tx.booking.findUniqueOrThrow({
        where: { id: booking.id },
        select: BOOKING_SELECT,
      });
    });

  
    this.logger.log(
      `Booking created: ${full.pnrCode} (${dto.passengers.length} seat(s), userId=${userId})`,
    );
    return new ApiResponse(
      HttpStatus.CREATED,
      'Booking created',
      toBookingResponseDto(full),
    );
  }
  // CONFIRM — payment success (PENDING → CONFIRMED, seats HELD → CONFIRMED)
  // Called by the payments branch; not exposed as a public endpoint

  async confirm(id: string): Promise<ApiResponse<BookingResponseDto>> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          expiresAt: true,
          bookingSeats: { select: { seatId: true } },
        },
      });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.status !== BookingStatus.PENDING) {
        throw new ConflictException(
          `Booking is ${booking.status}, cannot confirm`,
        );
      }
      if (booking.expiresAt && booking.expiresAt < new Date()) {
        throw new ConflictException('Booking hold has expired');
      }

      // Confirm each seat atomically (HELD → CONFIRMED)
      for (const bs of booking.bookingSeats) {
        await this.seatsService.confirmSeat(bs.seatId, tx);
      }

      return tx.booking.update({
        where: { id },
        data: { status: BookingStatus.CONFIRMED, expiresAt: null },
        select: BOOKING_SELECT,
      });
    });

    // ─── After COMMIT — safe to log and wrap ──────────────────────
    this.logger.log(`Booking ${updated.id} confirmed`);
    return new ApiResponse(
      HttpStatus.OK,
      'Booking confirmed',
      toBookingResponseDto(updated),
    );
  }

  // FIND ONE — user must own it, or be ADMIN
  async findOne(
    id: string,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<BookingResponseDto>> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      select: { ...BOOKING_SELECT, userId: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId && role !== Role.ADMIN) {
      throw new ForbiddenException('You can only view your own bookings');
    }

    return new ApiResponse(
      HttpStatus.OK,
      'Booking retrieved',
      toBookingResponseDto(booking),
    );
  }


  // FIND BY PNR — public 
  async findByPnr(pnr: string): Promise<ApiResponse<BookingResponseDto>> {
    const code = pnr.toUpperCase();
    if (!isValidPnrFormat(code)) {
      throw new BadRequestException('Invalid PNR format');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { pnrCode: code },
      select: BOOKING_SELECT,
    });
    if (!booking) throw new NotFoundException('Booking not found');

    return new ApiResponse(
      HttpStatus.OK,
      'Booking retrieved',
      toBookingResponseDto(booking),
    );
  }

  // FIND BY USER — paginated list of bookings for a user
  async findByUser(
    userId: string,
    query: BookingQueryDto,
  ): Promise<ApiResponse<PaginatedDto<BookingResponseDto>>> {
    const where: Prisma.BookingWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.time === BookingTimeFilter.UPCOMING) {
      where.flight = { departureTime: { gt: new Date() } };
    } else if (query.time === BookingTimeFilter.PAST) {
      where.flight = { departureTime: { lte: new Date() } };
    }

    const page = await this.paginateBookings(where, query);
    return new ApiResponse(HttpStatus.OK, 'Bookings retrieved', page);
  }


  // UPCOMING — convenience wrapper around findByUser
  async findUpcoming(
    userId: string,
  ): Promise<ApiResponse<PaginatedDto<BookingResponseDto>>> {
    return this.findByUser(userId, { time: BookingTimeFilter.UPCOMING });
  }


  // FIND BY FLIGHT — admin only (for passenger manifest / ops)
  async findByFlight(
    flightId: string,
    query: BookingQueryDto,
  ): Promise<ApiResponse<PaginatedDto<BookingResponseDto>>> {
    const flight = await this.prisma.flight.findUnique({
      where: { id: flightId },
      select: { id: true },
    });
    if (!flight) throw new NotFoundException('Flight not found');

    const where: Prisma.BookingWhereInput = { flightId };
    if (query.status) where.status = query.status;

    const page = await this.paginateBookings(where, query);
    return new ApiResponse(HttpStatus.OK, 'Bookings for flight retrieved', page);
  }

  // CANCEL — user (own) or admin; releases seats atomically
  async cancel(
    id: string,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<BookingResponseDto>> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          status: true,
          expiresAt: true,
          bookingSeats: { select: { seatId: true } },
        },
      });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.userId !== userId && role !== Role.ADMIN) {
        throw new ForbiddenException('You can only cancel your own bookings');
      }
      if (!EDITABLE_BOOKING_STATUSES.has(booking.status)) {
        throw new ConflictException(
          `Cannot cancel booking in ${booking.status} state`,
        );
      }

      const seatIds = booking.bookingSeats.map((b) => b.seatId);

    
      const holdExpired =
        booking.status === BookingStatus.PENDING &&
        booking.expiresAt !== null &&
        booking.expiresAt < new Date();

      if (holdExpired) {
        // Expired hold → seats may have been swept and re-booked by another user.
        // Only release seats whose heldUntil still equals our expiresAt.
        await this.seatsService.releaseSeats(seatIds, tx, {
          onlyIfHeldUntilMatches: booking.expiresAt!,
        });
      } else {
        // Active hold or CONFIRMED → seats are still ours. Release unconditionally.
        await this.seatsService.releaseSeats(seatIds, tx);
      }

      return tx.booking.update({
        where: { id },
        data: { status: BookingStatus.CANCELLED, expiresAt: null },
        select: BOOKING_SELECT,
      });
    });

    
    this.logger.log(
      `Booking ${updated.id} cancelled (by=${userId}, role=${role})`,
    );
    return new ApiResponse(
      HttpStatus.OK,
      'Booking cancelled',
      toBookingResponseDto(updated),
    );
  }

  // UPDATE STATUS — admin lifecycle transitions
  async updateStatus(
    id: string,
    status: BookingStatus,
  ): Promise<ApiResponse<BookingResponseDto>> {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Booking not found');
    if (!ALLOWED_STATUS_TRANSITIONS[existing.status].includes(status)) {
      throw new BadRequestException(
        `Cannot transition from ${existing.status} to ${status}`,
      );
    }

    // CANCELLED requires seat release — delegate to cancel() with admin bypass
    if (status === BookingStatus.CANCELLED) {
      return this.cancel(id, '', Role.ADMIN);
    }

    const updated = await this.prisma.booking.update({
      where: { id },
      data: { status },
      select: BOOKING_SELECT,
    });

    this.logger.log(`Booking ${id} status → ${status}`);
    return new ApiResponse(
      HttpStatus.OK,
      `Booking status updated to ${status}`,
      toBookingResponseDto(updated),
    );
  }

 
  // ADD-ON — add extra baggage for a passenger in an existing booking
  async addOn(
    id: string,
    dto: AddOnDto,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<BookingResponseDto>> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          status: true,
          baseFare: true,
          taxes: true,
        },
      });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.userId !== userId && role !== Role.ADMIN) {
        throw new ForbiddenException('You can only modify your own bookings');
      }
      if (!EDITABLE_BOOKING_STATUSES.has(booking.status)) {
        throw new ConflictException(
          `Cannot modify booking in ${booking.status} state`,
        );
      }

      const passenger = await tx.passenger.findUnique({
        where: { id: dto.passengerId },
        select: { id: true, bookingId: true },
      });
      if (!passenger) throw new NotFoundException('Passenger not found');
      if (passenger.bookingId !== booking.id) {
        throw new BadRequestException(
          'Passenger does not belong to this booking',
        );
      }

      await tx.passenger.update({
        where: { id: dto.passengerId },
        data: { extraBaggageKg: dto.extraBaggageKg },
      });

      // Recompute ancillary fare from all passengers
      const passengers = await tx.passenger.findMany({
        where: { bookingId: booking.id },
        select: { extraBaggageKg: true },
      });
      const totalKg = passengers.reduce((s, p) => s + p.extraBaggageKg, 0);
      const newAncillary = calculateBaggageFee(totalKg);
      const newTotal = calculateTotalFare(
        booking.baseFare,
        booking.taxes,
        newAncillary,
      );

      return tx.booking.update({
        where: { id },
        data: { ancillaryFare: newAncillary, totalFare: newTotal },
        select: BOOKING_SELECT,
      });
    });

    
    this.logger.log(`Add-on updated for booking ${updated.id}`);
    return new ApiResponse(
      HttpStatus.OK,
      'Add-on updated',
      toBookingResponseDto(updated),
    );
  }

  
  // PRIVATE — PNR generation with collision retry
  private async generateUniquePnr(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const db = tx ?? this.prisma;
    for (let i = 0; i < MAX_PNR_ATTEMPTS; i++) {
      const pnr = generatePnr();
      const existing = await db.booking.findUnique({
        where: { pnrCode: pnr },
        select: { id: true },
      });
      if (!existing) return pnr;
    }
    throw new InternalServerErrorException('Could not generate a unique PNR');
  }


  // PRIVATE — shared pagination helper for findByUser / findByFlight
  private async paginateBookings(
    where: Prisma.BookingWhereInput,
    query: BookingQueryDto,
  ): Promise<PaginatedDto<BookingResponseDto>> {
    const safePage = Math.max(1, query.page ?? 1);
    const safeLimit = Math.min(Math.max(1, query.limit ?? 20), 100);
    const skip = (safePage - 1) * safeLimit;

    const [records, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        skip,
        take: safeLimit,
        select: BOOKING_SELECT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return new PaginatedDto(
      records.map(toBookingResponseDto),
      total,
      safePage,
      safeLimit,
    );
  }
}