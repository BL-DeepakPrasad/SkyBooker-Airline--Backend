import { IsString, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAirlineDto {
  @ApiProperty({ example: 'AI', description: 'IATA 2-letter airline code' })
  @IsString()
  @Length(2, 2, { message: 'Airline IATA code must be exactly 2 characters' })
  iataCode: string;

  @ApiProperty({ example: 'Air India' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @IsNotEmpty()
  country: string;
}