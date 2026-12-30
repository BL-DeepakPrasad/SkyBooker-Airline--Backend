import { IsUUID, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MAX_BAGGAGE_KG } from './create-passenger.dto';


export class AddOnDto {
  @ApiProperty({ example: 'uuid-of-passenger' })
  @IsUUID()
  passengerId: string;

  @ApiProperty({ example: 10, description: 'New extra baggage total (kg) for this passenger' })
  @IsInt() @Min(0) @Max(MAX_BAGGAGE_KG)
  extraBaggageKg: number;
}