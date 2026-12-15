import {
  Controller,
  Get,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  ParseBoolPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiOkResponse,
  ApiExtraModels,
  getSchemaPath,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserProfileDto } from './dto/user-profile.dto';
import { UserListItemDto } from './dto/user-list-item.dto';

import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../generated/prisma/client';
import { PaginatedDto } from '../common/paginated.dto';
import { ApiResponse } from '../common/api-response.dto';
import { JwtAuthGuard } from '../common/guard/jwt.auth.guard';
import { RolesGuard } from '../common/guard/roles.guard';

interface RequestUser {
  userId: string;
  email: string;
  role: Role;
}

@ApiTags('Users')
@ApiBearerAuth()
@ApiExtraModels(ApiResponse, UserProfileDto, UserListItemDto, PaginatedDto)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ---------- Self-service ----------

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get my profile' })
  @ApiOkResponse({
    description: 'Profile retrieved',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiResponse) },
        { properties: { data: { $ref: getSchemaPath(UserProfileDto) } } },
      ],
    },
  })
  getProfile(@CurrentUser() user: RequestUser): Promise<ApiResponse<UserProfileDto>> {
    return this.usersService.getProfile(user.userId);
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update my profile' })
  @ApiOkResponse({
    description: 'Profile updated',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiResponse) },
        { properties: { data: { $ref: getSchemaPath(UserProfileDto) } } },
      ],
    },
  })
  updateProfile(
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<ApiResponse<UserProfileDto>> {
    return this.usersService.updateProfile(user.userId, dto);
  }

  // ---------- Admin only ----------

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List all users (admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiOkResponse({ description: 'Paginated list of users' })
  findAllUsers(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ): Promise<ApiResponse<PaginatedDto<UserListItemDto>>> {
    return this.usersService.findAll(+page, +limit);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Suspend or reactivate a user (admin)' })
  @ApiQuery({ name: 'active', required: true, type: Boolean, example: false })
  @ApiOkResponse({
    description: 'User status changed',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiResponse) },
        { properties: { data: { $ref: getSchemaPath(UserProfileDto) } } },
      ],
    },
  })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('active', ParseBoolPipe) active: boolean,
  ): Promise<ApiResponse<UserProfileDto>> {
    return this.usersService.updateStatus(id, active);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Soft-delete a user (admin)' })
  @ApiOkResponse({ description: 'User deactivated' })
  deleteUser(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: RequestUser,
  ): Promise<ApiResponse<null>> {
    return this.usersService.softDelete(id, admin.userId);
  }
}