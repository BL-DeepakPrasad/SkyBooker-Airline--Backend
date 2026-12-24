import { IsOptional, IsBoolean, IsNumber, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSeatDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional() @IsBoolean()
  hasExtraLegroom?: boolean;

  @ApiPropertyOptional({ example: 1.5 })
  @IsOptional() @IsNumber() @Min(0.1) @Max(10)
  priceMultiplier?: number;
}