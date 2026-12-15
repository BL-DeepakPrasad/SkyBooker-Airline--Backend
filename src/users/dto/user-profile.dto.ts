import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../generated/prisma/client';

export class UserProfileDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Deepak Prasad' })
  fullName: string;

  @ApiProperty({ example: 'test123@gmai.com' })
  email: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  phone?: string;

  @ApiProperty({ enum: Role, example: Role.PASSENGER })
  role: Role;

  @ApiPropertyOptional({ example: 'A12345678' })
  passportNumber?: string;

  @ApiPropertyOptional({ example: 'Indian' })
  nationality?: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-12-14T08:57:24.473Z' })
  createdAt: Date;
}