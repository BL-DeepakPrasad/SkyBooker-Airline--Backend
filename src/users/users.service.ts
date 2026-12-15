import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { UpdateProfileDto } from './dto/update-profile.dto';
import { ApiResponse } from '../common/api-response.dto';
import { UserProfileDto } from './dto/user-profile.dto';
import { UserListItemDto } from './dto/user-list-item.dto';
import {
  USER_PROFILE_SELECT,
  USER_LIST_ITEM_SELECT,
  toUserProfileDto,
  toUserListItemDto,
} from './user.mapper';
import { DatabaseService } from '../database/database.service';
import { PaginatedDto } from '../common/paginated.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: DatabaseService) {}

  // ---------- Self-service ----------

  async getProfile(userId: string): Promise<ApiResponse<UserProfileDto>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });

    if (!user) throw new NotFoundException('User not found');

    return new ApiResponse(200, 'Profile retrieved', toUserProfileDto(user));
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<ApiResponse<UserProfileDto>> {
    const exists = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: USER_PROFILE_SELECT,
    });

    return new ApiResponse(200, 'Profile updated', toUserProfileDto(updated));
  }

  // ---------- Admin ----------
  async findAll(
    page = 1,
    limit = 20,
  ): Promise<ApiResponse<PaginatedDto<UserListItemDto>>> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const skip = (safePage - 1) * safeLimit;

    const [records, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        skip,
        take: safeLimit,
        select: USER_LIST_ITEM_SELECT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count(),
    ]);

    const items = records.map(toUserListItemDto); // pure function as callback

    return new ApiResponse(
      200,
      'Users retrieved',
      new PaginatedDto(items, total, safePage, safeLimit),
    );
  }

  async updateStatus(
    userId: string,
    isActive: boolean,
  ): Promise<ApiResponse<UserProfileDto>> {
    const exists = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: USER_PROFILE_SELECT
    });

    const message = isActive ? 'User reactivated' : 'User suspended';
    return new ApiResponse(200, message, toUserProfileDto(updated));
  }

  async softDelete(userId: string, adminId: string): Promise<ApiResponse<null>> {
    if (userId === adminId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    const exists = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('User not found');

    await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    });

    return new ApiResponse(200, 'User deactivated ', null);
  }
}