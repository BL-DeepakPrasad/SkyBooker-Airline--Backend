import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Patch,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { SeatsService } from './seats.service';
import { CreateSeatMapDto } from './dto/create-seat.dto';
import { SeatQueryDto } from './dto/seat-query.dto';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { UpdateSeatDto } from './dto/update-seat.dto';

@ApiTags('Seats')
@Controller('flights/:flightId/seats')
export class SeatsController {
  constructor(private readonly seatsService: SeatsService) {}

  @Get()
  @ApiOperation({ summary: 'View seat map for a flight (public, filterable)' })
  @ApiParam({ name: 'flightId', type: String })
  getSeatMap(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Query() query: SeatQueryDto,
  ) {
    return this.seatsService.getSeatMap(flightId, query);
  }

  @Post('map')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Configure the seat map for a flight (admin)' })
  @ApiParam({ name: 'flightId', type: String })
  configureSeatMap(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Body() dto: CreateSeatMapDto,
  ) {
    return this.seatsService.configureSeatMap(flightId, dto);
  }

  @Get(':seatId')
  @ApiOperation({ summary: 'Get a single seat (public)' })
  getSeatById(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Param('seatId', ParseUUIDPipe) seatId: string,
  ) {
    return this.seatsService.getSeatById(seatId);
  }

  @Patch(':seatId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a seat (admin)' })
  updateSeat(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Param('seatId', ParseUUIDPipe) seatId: string,
    @Body() dto: UpdateSeatDto,
  ) {
    return this.seatsService.updateSeat(seatId, dto);
  }
}
