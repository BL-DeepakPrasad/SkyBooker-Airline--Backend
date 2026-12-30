import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags, ApiBearerAuth, ApiOperation, ApiParam,
} from '@nestjs/swagger';
import { PassengersService } from './passengers.service';
import { UpdatePassengerDto } from './dto/update-passenger.dto';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../generated/prisma/client';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';

interface RequestUser {
  userId: string;
  email: string;
  role: Role;
}

@ApiTags('Passengers')
@ApiBearerAuth()
@Controller('passengers')
export class PassengersController {
  constructor(private readonly passengersService: PassengersService) {}

  // ---------- Static route first ----------

  @Get('booking/:bookingId')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List all passengers of a booking (owner or admin)' })
  @ApiParam({ name: 'bookingId', type: String })
  listByBooking(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.passengersService.listByBooking(bookingId, user.userId, user.role);
  }

  // ---------- `:id` route after static ----------

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get a passenger by ID (owner or admin)' })
  @ApiParam({ name: 'id', type: String })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.passengersService.findById(id, user.userId, user.role);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update a passenger — meal, baggage, or passport details (owner or admin)',
    description:
      'Editable fields: mealPreference, extraBaggageKg, passportNumber, nationality, passportExpiry. ' +
      'Identity fields (name, DOB, gender, title) are locked after booking. ' +
      'Changing extraBaggageKg recomputes the booking fare automatically.',
  })
  @ApiParam({ name: 'id', type: String })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePassengerDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.passengersService.update(id, dto, user.userId, user.role);
  }
}