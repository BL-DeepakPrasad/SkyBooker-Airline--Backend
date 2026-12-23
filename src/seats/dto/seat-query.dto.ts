import { IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SeatClass, SeatStatus } from '../../generated/prisma/client';

export class SeatQueryDto {
  @ApiPropertyOptional({ enum: SeatClass, example: 'ECONOMY' })
  @IsOptional() @IsEnum(SeatClass)
  seatClass?: SeatClass;

  @ApiPropertyOptional({ enum: SeatStatus, example: 'AVAILABLE' })
  @IsOptional() @IsEnum(SeatStatus)
  status?: SeatStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isWindow?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isAisle?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  hasExtraLegroom?: boolean;
}