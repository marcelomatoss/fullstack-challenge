import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { Logger } from '@nestjs/common';

export interface RoundDto {
  id: string;
  status: string;
  hash: string;
  bets: BetDto[];
}

export interface BetDto {
  id: string;
  playerId: string;
  playerName: string;
  amountCents: string;
  status: string;
  cashoutMultiplier: number | null;
  payoutCents: string | null;
}

export interface RoundResultDto {
  roundId: string;
  crashPoint: number;
  hash: string;
  bets: BetDto[];
}

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/game',
})
export class GameGateway {
  private readonly logger = new Logger(GameGateway.name);

  @WebSocketServer()
  server!: Server;

  emitRoundStart(round: RoundDto): void {
    this.logger.log(`Emitting round:start for round ${round.id}`);
    this.server.emit('round:start', round);
  }

  emitBettingClosed(): void {
    this.logger.log('Emitting round:betting-closed');
    this.server.emit('round:betting-closed', {});
  }

  emitMultiplierUpdate(multiplier: number): void {
    this.server.emit('round:tick', { multiplier });
  }

  emitCrash(crashPoint: number, hash: string): void {
    this.logger.log(`Emitting round:crash at ${crashPoint}x`);
    this.server.emit('round:crash', { crashPoint, hash });
  }

  emitBetPlaced(bet: BetDto): void {
    this.server.emit('bet:placed', bet);
  }

  emitCashout(bet: BetDto): void {
    this.server.emit('bet:cashout', bet);
  }

  emitRoundResult(results: RoundResultDto): void {
    this.logger.log(`Emitting round:result for round ${results.roundId}`);
    this.server.emit('round:result', results);
  }
}
