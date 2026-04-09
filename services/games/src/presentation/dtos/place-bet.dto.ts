import { IsNumber, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PlaceBetDto {
  @ApiProperty({
    description: 'Bet amount in dollars (will be converted to cents)',
    example: 10.5,
    minimum: 1,
    maximum: 1000,
  })
  @IsNumber()
  @Min(1)
  @Max(1000)
  amount!: number;

  @ApiPropertyOptional({
    description: 'Auto-cashout multiplier (optional)',
    example: 2.0,
    minimum: 1.01,
  })
  @IsOptional()
  @IsNumber()
  @Min(1.01)
  autoCashout?: number;
}
