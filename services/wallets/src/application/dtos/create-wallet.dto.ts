import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateWalletDto {
  @ApiPropertyOptional({ description: 'Player ID (extracted from JWT if not provided)' })
  @IsOptional()
  @IsString()
  playerId?: string;
}
