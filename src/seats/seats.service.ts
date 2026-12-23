import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';

import { SeatQueryDto } from './dto/seat-query.dto';
import { SeatResponseDto } from './dto/seat-response.dto';
import { SeatClass, SeatStatus } from '../generated/prisma/client';
import {
  SEAT_SELECT,
  toSeatResponseDto,
  defaultMultiplier,
  computePositionFeatures,
} from './seat.mapper';
import { DatabaseService } from '../database/database.service';
import { ApiResponse } from '../common/api-response.dto';
import { CreateSeatMapDto } from './dto/create-seat.dto';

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

  async configureSeatMap(flightId: string,dto: CreateSeatMapDto,): 
  Promise<ApiResponse<{ flightId: string; totalConfigured: number }>> {

    // find the flight and validate totalSeats
    const flight = await this.prisma.flight.findUnique({
      where: { id: flightId },
      select: { id: true, totalSeats: true, flightNumber: true },
    });

    if (!flight) throw new NotFoundException('Flight not found');

    // validate that the total seats in the dto matches the flight's totalSeats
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
      throw new ConflictException('Seat map already configured for this flight');
    }

    const seats: SeatCreateInput[] = [];
    let currentRow = 1;

    for (const section of dto.sections) {
      const startCol = section.startColumn ?? 'A';
      const startColIdx = startCol.charCodeAt(0) - 'A'.charCodeAt(0);
      const multiplier = section.priceMultiplier ?? defaultMultiplier(section.seatClass);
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

    await this.prisma.seat.createMany({ data: seats });

    this.logger.log(
      `Seat map configured for ${flight.flightNumber}: ${seats.length} seats`,
    );

    return new ApiResponse(HttpStatus.CREATED, `Configured ${seats.length} seats`, {
      flightId,
      totalConfigured: seats.length,
    });
  }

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
        ...(query.seatClass       !== undefined ? { seatClass:       query.seatClass }       : {}),
        ...(query.status          !== undefined ? { status:          query.status }          : {}),
        ...(query.isWindow        !== undefined ? { isWindow:        query.isWindow }        : {}),
        ...(query.isAisle         !== undefined ? { isAisle:         query.isAisle }         : {}),
        ...(query.hasExtraLegroom !== undefined ? { hasExtraLegroom: query.hasExtraLegroom } : {}),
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
}