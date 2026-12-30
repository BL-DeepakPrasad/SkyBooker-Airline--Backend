import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { ApiResponse } from '../common/api-response.dto';
import { SeatClass, SeatStatus } from '../generated/prisma/client';
import { SeatQueryDto } from './dto/seat-query.dto';
import { SeatResponseDto } from './dto/seat-response.dto';
import { CreateSeatMapDto } from './dto/create-seat.dto';
import { SEAT_SELECT, toSeatResponseDto } from './seat.mapper';
import {
  computePositionFeatures,
  defaultMultiplier,
} from './utils/seat-layout.helper';
import { UpdateSeatDto } from './dto/update-seat.dto';
import { Prisma } from '../generated/prisma/client';

interface SeatCreateInput {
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
}

@Injectable()
export class SeatsService {
  private readonly logger = new Logger(SeatsService.name);

  constructor(private readonly prisma: DatabaseService) {}

  // configureSeatMap creates the seat map for a flight based on the provided DTO.
  async configureSeatMap(
    flightId: string,
    dto: CreateSeatMapDto,
  ): Promise<ApiResponse<{ flightId: string; totalConfigured: number }>> {
    const flight = await this.prisma.flight.findUnique({
      where: { id: flightId },
      select: { id: true, totalSeats: true, flightNumber: true },
    });
    if (!flight) throw new NotFoundException('Flight not found');

    const totalFromDto = dto.sections.reduce(
      (sum, s) => sum + s.rows * s.columns,
      0,
    );
    if (totalFromDto !== flight.totalSeats) {
      throw new BadRequestException(
        `Configured seats (${totalFromDto}) must equal flight totalSeats (${flight.totalSeats})`,
      );
    }

    const existingCount = await this.prisma.seat.count({ where: { flightId } });
    if (existingCount > 0) {
      throw new ConflictException(
        'Seat map already configured for this flight',
      );
    }

    const seats: SeatCreateInput[] = [];
    let currentRow = 1;

    for (const section of dto.sections) {
      const startCol = section.startColumn ?? 'A';
      const startColIdx = startCol.charCodeAt(0) - 'A'.charCodeAt(0);
      const multiplier =
        section.priceMultiplier ?? defaultMultiplier(section.seatClass);
      const legroom = section.extraLegroom ?? false;

      for (let r = 0; r < section.rows; r++) {
        for (let c = 0; c < section.columns; c++) {
          const columnChar = String.fromCharCode(65 + startColIdx + c);
          const pos = computePositionFeatures(c, section.columns);

          seats.push({
            flightId,
            seatNumber: `${currentRow}${columnChar}`,
            seatClass: section.seatClass,
            row: currentRow,
            column: columnChar,
            isWindow: pos.isWindow,
            isAisle: pos.isAisle,
            hasExtraLegroom: legroom,
            status: SeatStatus.AVAILABLE,
            priceMultiplier: multiplier,
          });
        }
        currentRow++;
      }
    }

    try {
      await this.prisma.seat.createMany({ data: seats });
    } catch (error: unknown) {
      // Race: two admins configure the same flight simultaneously —
      // the loser hits the (flightId, seatNumber) unique constraint.
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException(
          'Seat map already configured for this flight',
        );
      }
      throw error;
    }

    this.logger.log(
      `Seat map configured for ${flight.flightNumber}: ${seats.length} seats`,
    );

    return new ApiResponse(
      HttpStatus.CREATED,
      `Configured ${seats.length} seats`,
      {
        flightId,
        totalConfigured: seats.length,
      },
    );
  }

  // get all seats for a flight, optionally filtered by query parameters
  async getSeatMap(
    flightId: string,
    query: SeatQueryDto,
  ): Promise<ApiResponse<SeatResponseDto[]>> {
    const flight = await this.prisma.flight.findUnique({
      where: { id: flightId },
      select: { id: true },
    });
    if (!flight) throw new NotFoundException('Flight not found');

    const seats = await this.prisma.seat.findMany({
      where: {
        flightId,
        ...(query.seatClass !== undefined
          ? { seatClass: query.seatClass }
          : {}),
        ...(query.status !== undefined ? { status: query.status } : {}),
        ...(query.isWindow !== undefined ? { isWindow: query.isWindow } : {}),
        ...(query.isAisle !== undefined ? { isAisle: query.isAisle } : {}),
        ...(query.hasExtraLegroom !== undefined
          ? { hasExtraLegroom: query.hasExtraLegroom }
          : {}),
      },
      select: SEAT_SELECT,
      orderBy: [{ row: 'asc' }, { column: 'asc' }],
    });

    return new ApiResponse(
      HttpStatus.OK,
      `Found ${seats.length} seat(s)`,
      seats.map(toSeatResponseDto),
    );
  }

  // get a single seat by ID (public)
  async getSeatById(seatId: string): Promise<ApiResponse<SeatResponseDto>> {
    const seat = await this.prisma.seat.findUnique({
      where: { id: seatId },
      select: SEAT_SELECT,
    });
    if (!seat) throw new NotFoundException('Seat not found');
    return new ApiResponse(
      HttpStatus.OK,
      'Seat retrieved',
      toSeatResponseDto(seat),
    );
  }

  // update a seat legroom or price multiplier (admin only)
  async updateSeat(
    seatId: string,
    dto: UpdateSeatDto,
  ): Promise<ApiResponse<SeatResponseDto>> {
    const exists = await this.prisma.seat.findUnique({
      where: { id: seatId },
      select: { id: true, status: true },
    });
    if (!exists) throw new NotFoundException('Seat not found');
    if (exists.status === SeatStatus.CONFIRMED) {
      throw new ConflictException('Cannot update a confirmed seat');
    }

    const updated = await this.prisma.seat.update({
      where: { id: seatId },
      data: dto,
      select: SEAT_SELECT,
    });

    this.logger.log(`Seat ${updated.seatNumber} updated`);
    return new ApiResponse(
      HttpStatus.OK,
      'Seat updated',
      toSeatResponseDto(updated),
    );
  }

  // Hold a seat for a limited time (HELD status). 409 if not AVAILABLE.

  /**
   * AVAILABLE → HELD.
   * The `where: { status: AVAILABLE }` condition makes this atomic —
   * under concurrent calls only ONE gets count > 0, the rest get 409.
   */
  async holdSeat(
  seatId: string,
  heldUntil: Date,                       
  tx?: Prisma.TransactionClient,
): Promise<SeatResponseDto> {
  const db = tx ?? this.prisma;
  const result = await db.seat.updateMany({
    where: { id: seatId, status: SeatStatus.AVAILABLE },
    data: { status: SeatStatus.HELD, heldUntil },
  });

  if (result.count === 0) {
    const exists = await db.seat.findUnique({
      where: { id: seatId },
      select: { status: true },
    });
    if (!exists) throw new NotFoundException('Seat not found');
    throw new ConflictException(`Seat is not available (status: ${exists.status})`);
  }

  const seat = await db.seat.findUniqueOrThrow({
    where: { id: seatId },
    select: SEAT_SELECT,
  });
  this.logger.log(`Seat ${seat.seatNumber} held until ${heldUntil.toISOString()}`);
  return toSeatResponseDto(seat);
}

  /**
   * HELD → CONFIRMED (on payment success). 409 if not HELD.
   */
  async confirmSeat( seatId: string, tx?: Prisma.TransactionClient,): Promise<SeatResponseDto> {
    const db = tx ?? this.prisma;
    const result = await db.seat.updateMany({
      where: { id: seatId, status: SeatStatus.HELD },
      data: { status: SeatStatus.CONFIRMED, heldUntil: null },
    });

    if (result.count === 0) {
      const exists = await db.seat.findUnique({
        where: { id: seatId },
        select: { status: true },
      });
      if (!exists) throw new NotFoundException('Seat not found');
      throw new ConflictException(
        `Seat is not held (status: ${exists.status})`,
      );
    }

    const seat = await db.seat.findUniqueOrThrow({
      where: { id: seatId },
      select: SEAT_SELECT,
    });
    this.logger.log(`Seat ${seat.seatNumber} confirmed`);
    return toSeatResponseDto(seat);
  }

  /**
 * Bulk release of seats. Used by BookingsService.cancel().
 *
 * @param seatIds - the seats to release
 * @param tx      - optional transaction client (so releases run in the
 *                  caller's transaction and roll back with it)
 * @param options.onlyIfHeldUntilMatches - when set, ONLY release seats
 *                  whose current `heldUntil` matches this timestamp.
 *                  This prevents cancelling an expired booking from wiping
 *                  a seat that another user has since re-booked.
 */
async releaseSeats(
  seatIds: string[],
  tx?: Prisma.TransactionClient,
  options?: { onlyIfHeldUntilMatches?: Date },
): Promise<number> {
  if (seatIds.length === 0) return 0;
  const db = tx ?? this.prisma;

  // Base filter: only touch seats that are currently "held or confirmed"
  const where: Prisma.SeatWhereInput = {
    id: { in: seatIds },
    status: { in: [SeatStatus.HELD, SeatStatus.CONFIRMED] },
  };

  // If caller wants ownership proof: narrow to HELD seats whose heldUntil
  // matches the (expired) booking's expiresAt. Any seat with a different
  // heldUntil — or CONFIRMED — will NOT match, so it stays untouched.
  if (options?.onlyIfHeldUntilMatches) {
    where.status = SeatStatus.HELD;
    where.heldUntil = options.onlyIfHeldUntilMatches;
  }

  const result = await db.seat.updateMany({
    where,
    data: { status: SeatStatus.AVAILABLE, heldUntil: null },
  });

  if (result.count > 0) {
    this.logger.log(`Released ${result.count} seat(s)`);
  }
  return result.count;
}

  /**
   * Release any HELD seat whose hold has expired (heldUntil < now).
   * Call this before every hold attempt, or via a scheduled cron job
   * Returns the number of seats released.
   */
  async releaseExpiredHolds(flightId?: string): Promise<number> {
    const result = await this.prisma.seat.updateMany({
      where: {
        status: SeatStatus.HELD,
        heldUntil: { lt: new Date() },
        ...(flightId ? { flightId } : {}),
      },
      data: { status: SeatStatus.AVAILABLE, heldUntil: null },
    });

    if (result.count > 0) {
      this.logger.log(`Released ${result.count} expired seat hold(s)`);
    }
    return result.count;
  }
}
