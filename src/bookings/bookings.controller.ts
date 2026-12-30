import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingQueryDto, BookingTimeFilter } from './dto/booking-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role, BookingStatus } from '../generated/prisma/client';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';
import { AddOnDto } from './dto/add-on.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';

interface RequestUser {
  userId: string;
  email: string;
  role: Role;
}

@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // ================================================================
  // STATIC ROUTES — must come BEFORE `:id` route
  // ================================================================

  // ---------- Public: PNR lookup (capability token) ----------

  @Get('pnr/:pnr')
  @ApiOperation({
    summary: 'Retrieve booking by PNR (public — PNR acts as a capability token)',
  })
  findByPnr(@Param('pnr') pnr: string) {
    return this.bookingsService.findByPnr(pnr);
  }

  // ---------- Auth: own bookings ----------

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List my bookings (paginated, filterable)' })
  @ApiQuery({ name: 'status', required: false, enum: BookingStatus })
  @ApiQuery({ name: 'time', required: false, enum: BookingTimeFilter })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findMyBookings(
    @CurrentUser() user: RequestUser,
    @Query() query: BookingQueryDto,
  ) {
    return this.bookingsService.findByUser(user.userId, query);
  }

  @Get('my/upcoming')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'My upcoming bookings (future departures only)' })
  findMyUpcoming(@CurrentUser() user: RequestUser) {
    return this.bookingsService.findUpcoming(user.userId);
  }

  // ---------- Admin: all bookings on a flight (manifest view) ----------

  @Get('flight/:flightId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'All bookings on a flight (admin — manifest view)' })
  @ApiQuery({ name: 'status', required: false, enum: BookingStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findByFlight(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Query() query: BookingQueryDto,
  ) {
    return this.bookingsService.findByFlight(flightId, query);
  }

  // ================================================================
  // CREATE — any authenticated user
  // ================================================================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Create a booking (holds seats atomically + generates PNR)',
  })
  create(
    @Body() dto: CreateBookingDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.bookingsService.create(dto, user.userId);
  }

  // ================================================================
  // `:id` ROUTES — after all static routes
  // ================================================================

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get booking by ID (owner or admin)' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.bookingsService.findOne(id, user.userId, user.role);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Cancel booking (owner or admin) — releases held/confirmed seats',
  })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.bookingsService.cancel(id, user.userId, user.role);
  }

  @Post(':id/add-on')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update extra baggage for a passenger (owner or admin) — recomputes fare',
  })
  addAddOn(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddOnDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.bookingsService.addOn(id, dto, user.userId, user.role);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary:
      'Confirm a PENDING booking (temporary — payments branch will call this from the service)',
  })
  confirm(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingsService.confirm(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Admin status transition (COMPLETED / NO_SHOW / CANCELLED)',
  })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.bookingsService.updateStatus(id, dto.status);
  }
}