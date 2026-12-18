import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { CreateAirlineDto } from './dto/create-airline.dto';
import { UpdateAirlineDto } from './dto/update-airline.dto';
import { AirlineResponseDto } from './dto/airline-response.dto';
import { DatabaseService } from '../database/database.service';
import { ApiResponse } from '../common/api-response.dto';
import { AIRLINE_SELECT, toAirlineResponseDto } from './airline-mapper';
import { PaginatedDto } from '../common/paginated.dto';


@Injectable()
export class AirlinesService {
   private readonly logger = new Logger(AirlinesService.name);
  constructor(private readonly prisma: DatabaseService) {}

  async createAirline(dto: CreateAirlineDto): Promise<ApiResponse<AirlineResponseDto>> {
    const iataCode = dto.iataCode.toUpperCase();

    const existing = await this.prisma.airline.findUnique({
      where: { iataCode },
      select: { id: true },
    });

    if (existing) {
      this.logger.warn(`Attempt to create airline with existing IATA code: ${iataCode}`);
      throw new ConflictException(`Airline with IATA code ${iataCode} already exists`);
    }

    const airline = await this.prisma.airline.create({
      data: { ...dto, iataCode },
      select: AIRLINE_SELECT,
    });

    return new ApiResponse(201, 'Airline created', toAirlineResponseDto(airline));
  }

  async findAllAirline(
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<ApiResponse<PaginatedDto<AirlineResponseDto>>> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const skip = (safePage - 1) * safeLimit;

    const where = search
      ? {
          OR: [
            { iataCode: { contains: search, mode: 'insensitive' as const } },
            { name:     { contains: search, mode: 'insensitive' as const } },
            { country:  { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [records, total] = await this.prisma.$transaction([
      this.prisma.airline.findMany({
        where,
        skip,
        take: safeLimit,
        select: AIRLINE_SELECT,
        orderBy: { name: 'asc' },
      }),
      this.prisma.airline.count({ where }),
    ]);

    const items = records.map(toAirlineResponseDto);

    return new ApiResponse(
      200,
      'Airlines retrieved',
      new PaginatedDto(items, total, safePage, safeLimit),
    );
  }

  async findOneAirline(id: string): Promise<ApiResponse<AirlineResponseDto>> {
    const airline = await this.prisma.airline.findUnique({
      where: { id },
      select: AIRLINE_SELECT,
    });
    if (!airline){
      this.logger.warn(`Attempt to find airline with non-existent ID: ${id}`);
      throw new NotFoundException('Airline not found');
    } 
      

    return new ApiResponse(200, 'Airline retrieved', toAirlineResponseDto(airline));
  }

  async updateAirline(
    id: string,
    dto: UpdateAirlineDto,
  ): Promise<ApiResponse<AirlineResponseDto>> {
    const exists = await this.prisma.airline.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      this.logger.warn(`Attempt to update non-existent airline: ${id}`);
      throw new NotFoundException('Airline not found');
    }

    if (dto.iataCode) {
      const iataCode = dto.iataCode.toUpperCase();
      const conflict = await this.prisma.airline.findUnique({
        where: { iataCode },
        select: { id: true },
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictException(`Airline with IATA code ${iataCode} already exists`);
      }
    }

    const updated = await this.prisma.airline.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.iataCode ? { iataCode: dto.iataCode.toUpperCase() } : {}),
      },
      select: AIRLINE_SELECT,
    });

    return new ApiResponse(200, 'Airline updated', toAirlineResponseDto(updated));
  }

  async deleteAirline(id: string): Promise<ApiResponse<null>> {
    const exists = await this.prisma.airline.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      this.logger.warn(`Attempt to delete non-existent airline: ${id}`);
      throw new NotFoundException('Airline not found');
    }

    // Airline has a Flight[] relation — deleting one with flights will fail
    // with a foreign-key constraint. Catch that and return a clean 400.
    try {
      await this.prisma.airline.delete({ where: { id } });
    } catch (error: unknown) {
      // Prisma P2003 = foreign key constraint failed
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: string }).code === 'P2003'
      ) {
        throw new BadRequestException(
          'Cannot delete airline with existing flights. Deactivate it instead.',
        );
      }
      throw error;
    }

    return new ApiResponse(200, 'Airline deleted', null);
  }
}