import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../generated/prisma/client';

export class UserResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Deepak Prasad' })
  fullName: string;

  @ApiProperty({ example: 'passenger@example.com' })
  email: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  phone?: string;

  @ApiProperty({ example: 'PASSENGER', enum: Role })
  role: Role;

  @ApiProperty({ example: '2026-12-14T10:00:00.000Z' })
  createdAt: Date;
}