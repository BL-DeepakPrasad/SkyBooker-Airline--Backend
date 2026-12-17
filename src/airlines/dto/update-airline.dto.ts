import { PartialType } from '@nestjs/swagger';
import { CreateAirlineDto } from './create-airline.dto';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateAirlineDto extends PartialType(CreateAirlineDto) {
  @ApiPropertyOptional({ example: false, description: 'Activate or deactivate the airline' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}