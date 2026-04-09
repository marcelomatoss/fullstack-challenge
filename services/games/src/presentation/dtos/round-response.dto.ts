import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BetResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  playerId!: string;

  @ApiProperty()
  playerName!: string;

  @ApiProperty({ description: 'Amount in cents as string (bigint)' })
  amountCents!: string;

  @ApiProperty()
  status!: string;

  @ApiPropertyOptional()
  cashoutMultiplier!: number | null;

  @ApiPropertyOptional({ description: 'Payout in cents as string (bigint)' })
  payoutCents!: string | null;

  @ApiPropertyOptional()
  autoCashout!: number | null;
}

export class RoundResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  status!: string;

  @ApiPropertyOptional()
  crashPoint!: number | null;

  @ApiProperty()
  hash!: string;

  @ApiPropertyOptional()
  previousHash!: string | null;

  @ApiPropertyOptional()
  multiplier!: number;

  @ApiProperty({ type: [BetResponseDto] })
  bets!: BetResponseDto[];

  @ApiPropertyOptional()
  startedAt!: string | null;

  @ApiPropertyOptional()
  crashedAt!: string | null;
}

export class VerifyRoundResponseDto {
  @ApiProperty()
  crashPoint!: number;

  @ApiProperty()
  hash!: string;

  @ApiPropertyOptional()
  previousHash!: string | null;
}

export class PaginatedResponseDto<T> {
  data!: T[];
  total!: number;
  page!: number;
  limit!: number;
}
