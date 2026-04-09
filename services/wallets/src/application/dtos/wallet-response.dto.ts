import { ApiProperty } from '@nestjs/swagger';
import { Wallet } from '../../domain/entities/wallet.entity';

export class WalletResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  playerId: string;

  @ApiProperty({ description: 'Balance in cents as string (bigint safe)' })
  balanceCents: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(wallet: Wallet): WalletResponseDto {
    const dto = new WalletResponseDto();
    dto.id = wallet.id;
    dto.playerId = wallet.playerId;
    dto.balanceCents = wallet.balanceCents.toString();
    dto.createdAt = wallet.createdAt;
    dto.updatedAt = wallet.updatedAt;
    return dto;
  }
}
