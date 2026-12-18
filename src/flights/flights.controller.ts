import {
  Controller, Get, Post, Put, Delete, Body, Param, Query,
  UseGuards, ParseUUIDPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { FlightsService } from './flights.service';
import { CreateFlightDto } from './dto/create-flight.dto';
import { UpdateFlightDto } from './dto/update-flight.dto';
import { SearchFlightsQueryDto } from './dto/search-flights-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';

@ApiTags('Flights')
@Controller('flights')
export class FlightsController {
  constructor(private readonly flightsService: FlightsService) {}

  // ---------- Public ----------

  @Get('search')
  @ApiOperation({ summary: 'Search flights by origin, destination, and date (public)' })
  search(@Query() query: SearchFlightsQueryDto) {
    return this.flightsService.searchFlights(query);
  }

  @Get()
  @ApiOperation({ summary: 'List flights (public, paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.flightsService.findAllFlights(+page, +limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get flight details (public)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.flightsService.findOneFlight(id);
  }

  // ---------- Admin ----------

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a flight (admin)' })
  create(@Body() dto: CreateFlightDto) {
    return this.flightsService.createFlight(dto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a flight (admin)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFlightDto) {
    return this.flightsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a flight (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.flightsService.remove(id);
  }
}