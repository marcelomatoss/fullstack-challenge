import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GameService } from '../../application/services/game.service';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { PlaceBetDto } from '../dtos/place-bet.dto';
import { HealthCheckResponseDto } from '../dtos/health-check-response.dto';
import {
  RoundResponseDto,
  BetResponseDto,
  VerifyRoundResponseDto,
} from '../dtos/round-response.dto';
import { Round, RoundStatus } from '../../domain/entities/round.entity';
import { Bet } from '../../domain/entities/bet.entity';

interface AuthenticatedRequest {
  user: { id: string; name: string; email: string };
}

@ApiTags('games')
@Controller()
export class GamesController {
  constructor(private readonly gameService: GameService) {}

  @Get('health')
  @ApiOperation({ summary: 'Health check' })
  health(): HealthCheckResponseDto {
    return { status: 'ok', service: 'games' };
  }

  @Get('rounds/current')
  @ApiOperation({ summary: 'Get current round state' })
  getCurrentRound(): RoundResponseDto | { status: string } {
    const { round, multiplier } = this.gameService.getCurrentRound();
    if (!round) {
      return { status: 'no_active_round' };
    }
    return this.toRoundResponse(round, multiplier);
  }

  @Get('rounds/history')
  @ApiOperation({ summary: 'Get round history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRoundHistory(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<{ data: RoundResponseDto[]; total: number; page: number; limit: number }> {
    const result = await this.gameService.getRoundHistory(page, limit);
    return {
      data: result.rounds.map((r) => this.toRoundResponse(r, r.crashPoint)),
      total: result.total,
      page,
      limit,
    };
  }

  @Get('rounds/:roundId/verify')
  @ApiOperation({ summary: 'Verify round provably fair data' })
  async verifyRound(
    @Param('roundId') roundId: string,
  ): Promise<VerifyRoundResponseDto> {
    return this.gameService.verifyRound(roundId);
  }

  @Get('bets/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my bet history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMyBets(
    @Req() req: AuthenticatedRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<{ data: BetResponseDto[]; total: number; page: number; limit: number }> {
    const result = await this.gameService.getPlayerBets(req.user.id, page, limit);
    return {
      data: result.bets.map((b) => this.toBetResponse(b)),
      total: result.total,
      page,
      limit,
    };
  }

  @Post('bet')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Place a bet in the current round' })
  async placeBet(
    @Req() req: AuthenticatedRequest,
    @Body() dto: PlaceBetDto,
  ): Promise<BetResponseDto> {
    // Converter dollars para cents
    const amountCents = BigInt(Math.round(dto.amount * 100));

    const bet = await this.gameService.placeBet(
      req.user.id,
      req.user.name,
      amountCents,
      dto.autoCashout,
    );

    return this.toBetResponse(bet);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get top players by profit' })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'all'] })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getLeaderboard(
    @Query('period', new DefaultValuePipe('week')) period: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<Array<{ playerName: string; totalProfit: string; totalBets: number }>> {
    const leaders = await this.gameService.getLeaderboard(
      period as 'day' | 'week' | 'all',
      limit,
    );
    return leaders.map((l) => ({
      playerName: l.playerName,
      totalProfit: l.totalProfit.toString(),
      totalBets: l.totalBets,
    }));
  }

  @Post('bet/cashout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cash out current bet' })
  async cashout(@Req() req: AuthenticatedRequest): Promise<BetResponseDto> {
    const bet = await this.gameService.cashout(req.user.id);
    return this.toBetResponse(bet);
  }

  private toRoundResponse(round: Round, multiplier: number): RoundResponseDto {
    const dto = new RoundResponseDto();
    dto.id = round.id;
    dto.status = round.status;
    // Apenas revelar crashPoint se a round ja acabou
    dto.crashPoint = round.status === RoundStatus.CRASHED ? round.crashPoint : null;
    dto.hash = round.hash;
    dto.previousHash = round.previousHash;
    dto.multiplier = multiplier;
    dto.bets = round.allBets.map((b) => this.toBetResponse(b));
    dto.startedAt = round.startedAt?.toISOString() ?? null;
    dto.crashedAt = round.crashedAt?.toISOString() ?? null;
    return dto;
  }

  private toBetResponse(bet: Bet): BetResponseDto {
    const dto = new BetResponseDto();
    dto.id = bet.id;
    dto.playerId = bet.playerId;
    dto.playerName = bet.playerName;
    dto.amountCents = bet.amountCents.toString();
    dto.status = bet.status;
    dto.cashoutMultiplier = bet.cashoutMultiplier;
    dto.payoutCents = bet.payoutCents?.toString() ?? null;
    dto.autoCashout = bet.autoCashout;
    return dto;
  }
}
