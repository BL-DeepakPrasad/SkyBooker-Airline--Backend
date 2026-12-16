import { IsString, IsOptional, IsNumber, Min, Max, Length, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAirportDto {
  @ApiProperty({ example: 'DEL', description: 'IATA 3-letter code' })
  @IsString()
  @Length(3, 3, { message: 'IATA code must be exactly 3 characters' })
  iataCode: string;

  @ApiProperty({ example: 'Indira Gandhi International Airport' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Delhi' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ example: 'Asia/Kolkata' })
  @IsString()
  @IsNotEmpty()
  timezone: string;

  @ApiPropertyOptional({ example: 28.5562 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 77.1 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}