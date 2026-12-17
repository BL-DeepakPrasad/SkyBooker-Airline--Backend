import { ApiProperty } from '@nestjs/swagger';

export class AirlineResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'AI' })
  iataCode: string;

  @ApiProperty({ example: 'Air India' })
  name: string;

  @ApiProperty({ example: 'India' })
  country: string;

  @ApiProperty({ example: true })
  isActive: boolean;
}