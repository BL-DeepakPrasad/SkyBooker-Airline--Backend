import {Controller, Get, Post,  Put,  Delete,  Body,  Param, Query,UseGuards,ParseUUIDPipe,HttpCode,  HttpStatus,
} from '@nestjs/common';
import {ApiTags,ApiBearerAuth, ApiOperation, ApiQuery,} from '@nestjs/swagger';
import { AirlinesService } from './airlines.service';
import { CreateAirlineDto } from './dto/create-airline.dto';
import { UpdateAirlineDto } from './dto/update-airline.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';

@ApiTags('Airlines')
@Controller('airlines')
export class AirlinesController {
  constructor(private readonly airlinesService: AirlinesService) {}


  @Get()
  @ApiOperation({ summary: 'List / search airlines (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Match by code, name, or country' })
  findAllAirlines(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.airlinesService.findAllAirline(+page, +limit, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one airline (public)' })
  findOneAirline(@Param('id', ParseUUIDPipe) id: string) {
    return this.airlinesService.findOneAirline(id);
  }


  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create an airline (admin)' })
  createAirline(@Body() dto: CreateAirlineDto) {
    return this.airlinesService.createAirline(dto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update an airline, or toggle isActive (admin)' })
  updateAirline(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAirlineDto,
  ) {
    return this.airlinesService.updateAirline(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an airline (admin)' })
  deleteAirline(@Param('id', ParseUUIDPipe) id: string) {
    return this.airlinesService.deleteAirline(id);
  }
}