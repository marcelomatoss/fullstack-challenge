import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { PrismaModule } from './infrastructure/database/prisma.module';
import { RabbitMQModule } from './infrastructure/messaging/rabbitmq.module';
import { AuthModule } from './infrastructure/auth/auth.module';
import { MetricsModule } from './infrastructure/metrics/metrics.module';
import { MetricsController } from './infrastructure/metrics/metrics.controller';
import { GameGateway } from './infrastructure/websocket/game.gateway';

import { ROUND_REPOSITORY } from './domain/repositories/round.repository';
import { BET_REPOSITORY } from './domain/repositories/bet.repository';
import { RoundPrismaRepository } from './infrastructure/repositories/round-prisma.repository';
import { BetPrismaRepository } from './infrastructure/repositories/bet-prisma.repository';

import { GameEngineService } from './application/services/game-engine.service';
import { GameService } from './application/services/game.service';
import { GameEventHandler } from './application/services/game-event.handler';
import { OutboxService } from './infrastructure/messaging/outbox.service';

import { GamesController } from './presentation/controllers/games.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    RabbitMQModule,
    AuthModule,
    MetricsModule,
  ],
  controllers: [GamesController, MetricsController],
  providers: [
    // Repositories
    {
      provide: ROUND_REPOSITORY,
      useClass: RoundPrismaRepository,
    },
    {
      provide: BET_REPOSITORY,
      useClass: BetPrismaRepository,
    },
    // WebSocket
    GameGateway,
    // Application services
    GameEngineService,
    GameService,
    GameEventHandler,
    OutboxService,
  ],
})
export class AppModule {}
