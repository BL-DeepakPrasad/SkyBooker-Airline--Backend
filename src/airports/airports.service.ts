import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateAirportDto } from './dto/create-airport.dto';
import { ApiResponse } from '../common/api-response.dto';
import { AirportResponseDto } from './dto/airport-response.dto';
import { DatabaseService } from '../database/database.service';
import { AIRPORT_SELECT, toAirportResponseDto } from './airport-mapper';
import { PaginatedDto } from '../common/paginated.dto';
import { UpdateAirportDto } from './dto/update-airport.dto';

@Injectable()
export class AirportsService {

    constructor(
        private readonly prisma: DatabaseService
    ){}

    // first check ita code exist if not create the airport
    async createAirport(createAirportDto: CreateAirportDto):Promise<ApiResponse<AirportResponseDto>>{

        const exist = await this.prisma.airport.findUnique({
            where:{iataCode: createAirportDto.iataCode.toUpperCase()},
            select:{id:true}
        })

        if(exist){
            throw new ConflictException(`Airport with IATA code ${createAirportDto.iataCode} exist`)
        }

        const airport  = await this.prisma.airport.create({
            data: {...createAirportDto, iataCode: createAirportDto.iataCode.toUpperCase()},
            select: AIRPORT_SELECT
        });

        return new ApiResponse(201, 'Airport created' , toAirportResponseDto(airport));

    }


     async findAllAirports(page = 1,limit = 20,search?: string,)
     :Promise<ApiResponse<PaginatedDto<AirportResponseDto>>> {

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const skip = (safePage - 1) * safeLimit;

    // If a search term is provided, match on code, city, or name (case-insensitive)
    const where = search
      ? {
          OR: [
            { iataCode: { contains: search, mode: 'insensitive' as const } },
            { city:     { contains: search, mode: 'insensitive' as const } },
            { name:     { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [records, total] = await this.prisma.$transaction([
      this.prisma.airport.findMany({
        where,
        skip,
        take: safeLimit,
        select: AIRPORT_SELECT,
        orderBy: { city: 'asc' },
      }),
      this.prisma.airport.count({ where }),
    ]);

    const items = records.map(toAirportResponseDto);

    return new ApiResponse(
      200,
      'Airports retrieved',
      new PaginatedDto(items, total, safePage, safeLimit),
    );
    }


    async findOneAirport(id: string): Promise<ApiResponse<AirportResponseDto>> {
    const airport = await this.prisma.airport.findUnique({
      where: { id },
      select: AIRPORT_SELECT,
    });
    if (!airport) throw new NotFoundException('Airport not found');

    return new ApiResponse(200, 'Airport retrieved', toAirportResponseDto(airport));
  }


  async updateAirport(id: string,dto: UpdateAirportDto,
  ): Promise<ApiResponse<AirportResponseDto>> {

    const exists = await this.prisma.airport.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) throw new NotFoundException('Airport not found');

    // If iataCode is being changed, ensure it's still unique
    if (dto.iataCode) {

      const conflict = await this.prisma.airport.findUnique({
        where: { iataCode: dto.iataCode.toUpperCase() },
        select: { id: true },
      });

      if (conflict && conflict.id !== id) {
        throw new ConflictException(`Airport with IATA code ${dto.iataCode} already exists`);
      }

    }

    const updated = await this.prisma.airport.update({
      where: { id },
      data: {...dto,...(dto.iataCode ? { iataCode: dto.iataCode.toUpperCase() } : {}),
      },
      select: AIRPORT_SELECT,
    });

    return new ApiResponse(200, 'Airport updated', toAirportResponseDto(updated));
  }

  
  async deleteAirport(id:string):Promise<ApiResponse<null>>{

    const exist = this.prisma.airport.findUnique({
        where:{id},
        select:AIRPORT_SELECT
    })

    if(!exist){
        throw new NotFoundException("Airport not found")
    }

    await this.prisma.airport.delete({
        where:{id}
    })

    return new ApiResponse(200,"Airport deleted", null);

  }

}
