import { Role } from '../generated/prisma/client';
import { UserProfileDto } from './dto/user-profile.dto';
import { UserListItemDto } from './dto/user-list-item.dto';

// ---------------------------------------------------------------
// Prisma select objects — single source of truth for query shape
// ---------------------------------------------------------------

export const USER_PROFILE_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  passportNumber: true,
  nationality: true,
  isActive: true,
  createdAt: true,
} as const;

export const USER_LIST_ITEM_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

// ---------------------------------------------------------------
// Record interfaces — what Prisma returns for those selects.
// Nullable columns come back as `T | null`; DTOs use `T | undefined`.
// ---------------------------------------------------------------

export interface UserProfileRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  passportNumber: string | null;
  nationality: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface UserListItemRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: Date;
}

// ---------------------------------------------------------------
// Pure mapper functions — Prisma record → DTO.
// The ONLY place where `null` becomes `undefined`.
// ---------------------------------------------------------------

export function toUserProfileDto(user: UserProfileRecord): UserProfileDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? undefined,
    role: user.role,
    passportNumber: user.passportNumber ?? undefined,
    nationality: user.nationality ?? undefined,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export function toUserListItemDto(user: UserListItemRecord): UserListItemDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? undefined,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}