import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { AirportsService } from './airports.service';
import { CreateAirportDto } from './dto/create-airport.dto';
import { UpdateAirportDto } from './dto/update-airport.dto';

import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';

@ApiTags('Airports')
@Controller('airports') 
export class AirportsController {
  constructor(private readonly airportsService: AirportsService) {}

  
  @Get()
  @ApiOperation({ summary: 'List / search airports (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Match by code, city, or name' })
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.airportsService.findAllAirports(+page, +limit, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one airport (public)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.airportsService.findOneAirport(id);
  }


  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create an airport (admin)' })
  create(@Body() createAirportDto: CreateAirportDto) {
    return this.airportsService.createAirport(createAirportDto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update an airport (admin)' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateAirportDto: UpdateAirportDto,
  ) {
    return this.airportsService.updateAirport(id, updateAirportDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an airport (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.airportsService.deleteAirport(id);
  }
}