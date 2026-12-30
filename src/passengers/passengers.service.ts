import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import {
  Prisma,
  BookingStatus,
  Role,
} from '../generated/prisma/client';
import { DatabaseService } from '../database/database.service';
import { BookingsService } from '../bookings/bookings.service';
import { ApiResponse } from '../common/api-response.dto';
import { UpdatePassengerDto } from './dto/update-passenger.dto';
import { PassengerDetailDto } from './dto/passenger-detail.dto';
import {
  PASSENGER_DETAIL_SELECT,
  toPassengerDetailDto,
} from './passenger.mapper';

/**
 * Booking statuses in which passenger fields can still be edited.
 * Matches BookingsService.EDITABLE_BOOKING_STATUSES — kept local to avoid
 * a circular import for a 2-value constant.
 */
const EDITABLE_BOOKING_STATUSES = new Set<BookingStatus>([
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
]);

@Injectable()
export class PassengersService {
  private readonly logger = new Logger(PassengersService.name);

  constructor(
    private readonly prisma: DatabaseService,
    private readonly bookingsService: BookingsService,
  ) {}

  // ================================================================
  // GET /passengers/:id
  // ================================================================
  async findById(
    passengerId: string,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<PassengerDetailDto>> {
    const passenger = await this.prisma.passenger.findUnique({
      where: { id: passengerId },
      select: {
        ...PASSENGER_DETAIL_SELECT,
        booking: {
          select: {
            id: true, pnrCode: true, status: true, userId: true,
          },
        },
      },
    });

    if (!passenger) throw new NotFoundException('Passenger not found');
    if (passenger.booking.userId !== userId && role !== Role.ADMIN) {
      throw new ForbiddenException('You can only view your own passengers');
    }

    return new ApiResponse(
      HttpStatus.OK,
      'Passenger retrieved',
      toPassengerDetailDto(passenger),
    );
  }

  // ================================================================
  // GET /passengers/booking/:bookingId
  // ================================================================
  async listByBooking(
    bookingId: string,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<PassengerDetailDto[]>> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, userId: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId && role !== Role.ADMIN) {
      throw new ForbiddenException('You can only view passengers of your own bookings');
    }

    const passengers = await this.prisma.passenger.findMany({
      where: { bookingId },
      select: PASSENGER_DETAIL_SELECT,
      orderBy: { firstName: 'asc' },
    });

    return new ApiResponse(
      HttpStatus.OK,
      `Found ${passengers.length} passenger(s)`,
      passengers.map(toPassengerDetailDto),
    );
  }

  // ================================================================
  // PATCH /passengers/:id
  // ================================================================
  async update(
    passengerId: string,
    dto: UpdatePassengerDto,
    userId: string,
    role: Role,
  ): Promise<ApiResponse<PassengerDetailDto>> {
    // Validate at least one field was sent
    const hasField =
      dto.mealPreference !== undefined ||
      dto.extraBaggageKg !== undefined ||
      dto.passportNumber !== undefined ||
      dto.nationality !== undefined ||
      dto.passportExpiry !== undefined;
    if (!hasField) {
      throw new BadRequestException(
        'Provide at least one field to update: mealPreference, extraBaggageKg, passportNumber, nationality, passportExpiry',
      );
    }

    // Pre-check ownership & status outside tx (fast fail)
    const precheck = await this.prisma.passenger.findUnique({
      where: { id: passengerId },
      select: {
        id: true,
        booking: { select: { id: true, userId: true, status: true } },
      },
    });
    if (!precheck) throw new NotFoundException('Passenger not found');
    if (precheck.booking.userId !== userId && role !== Role.ADMIN) {
      throw new ForbiddenException('You can only edit your own passengers');
    }
    if (!EDITABLE_BOOKING_STATUSES.has(precheck.booking.status)) {
      throw new ConflictException(
        `Cannot modify passenger in ${precheck.booking.status} booking state`,
      );
    }

    // Transaction: update passenger + recompute booking fare if baggage changed
    const updated = await this.prisma.$transaction(async (tx) => {
      const patch: Prisma.PassengerUpdateInput = {};
      if (dto.mealPreference !== undefined) patch.mealPreference = dto.mealPreference;
      if (dto.extraBaggageKg !== undefined) patch.extraBaggageKg = dto.extraBaggageKg;
      if (dto.passportNumber !== undefined) patch.passportNumber = dto.passportNumber;
      if (dto.nationality !== undefined) patch.nationality = dto.nationality;
      if (dto.passportExpiry !== undefined) {
        patch.passportExpiry = new Date(dto.passportExpiry);
      }

      await tx.passenger.update({
        where: { id: passengerId },
        data: patch,
      });

      // Only recompute booking fare if baggage changed — meal/passport don't affect money
      if (dto.extraBaggageKg !== undefined) {
        await this.bookingsService.recomputeFareForBooking(
          precheck.booking.id,
          tx,
        );
      }

      return tx.passenger.findUniqueOrThrow({
        where: { id: passengerId },
        select: PASSENGER_DETAIL_SELECT,
      });
    });

    this.logger.log(
      `Passenger ${updated.firstName} ${updated.lastName} (${passengerId}) updated`,
    );

    return new ApiResponse(
      HttpStatus.OK,
      'Passenger updated',
      toPassengerDetailDto(updated),
    );
  }
}