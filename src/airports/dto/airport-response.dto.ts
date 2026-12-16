import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AirportResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'DEL' })
  iataCode: string;

  @ApiProperty({ example: 'Indira Gandhi International Airport' })
  name: string;

  @ApiProperty({ example: 'Delhi' })
  city: string;

  @ApiProperty({ example: 'India' })
  country: string;

  @ApiProperty({ example: 'Asia/Kolkata' })
  timezone: string;

  @ApiPropertyOptional({ example: 28.5562 })
  latitude?: number;

  @ApiPropertyOptional({ example: 77.1 })
  longitude?: number;
}