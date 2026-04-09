import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { WalletsController } from './presentation/controllers/wallets.controller';
import { PrismaModule } from './infrastructure/database/prisma.module';
import { AuthModule } from './infrastructure/auth/auth.module';
import { RabbitMQModule } from './infrastructure/messaging/rabbitmq.module';
import { RabbitMQService } from './infrastructure/messaging/rabbitmq.service';
import { MetricsModule } from './infrastructure/metrics/metrics.module';
import { MetricsController } from './infrastructure/metrics/metrics.controller';
import { WalletService } from './application/services/wallet.service';
import { WalletEventHandler } from './application/services/wallet-event.handler';
import { WALLET_REPOSITORY } from './domain/repositories/wallet.repository';
import { WalletPrismaRepository } from './infrastructure/repositories/wallet-prisma.repository';
import { OutboxService } from './infrastructure/messaging/outbox.service';
import { InboxService } from './infrastructure/messaging/inbox.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    RabbitMQModule,
    MetricsModule,
  ],
  controllers: [WalletsController, MetricsController],
  providers: [
    {
      provide: WALLET_REPOSITORY,
      useClass: WalletPrismaRepository,
    },
    WalletService,
    WalletEventHandler,
    OutboxService,
    InboxService,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(
    private readonly rabbitMQService: RabbitMQService,
    private readonly walletEventHandler: WalletEventHandler,
  ) {}

  async onModuleInit(): Promise<void> {
    // Register event handlers
    this.rabbitMQService.registerHandler(
      'bet.placed',
      (msg) => this.walletEventHandler.handleBetPlaced(msg as any),
    );
    this.rabbitMQService.registerHandler(
      'bet.won',
      (msg) => this.walletEventHandler.handleBetWon(msg as any),
    );
    this.rabbitMQService.registerHandler(
      'bet.lost',
      (msg) => this.walletEventHandler.handleBetLost(msg as any),
    );

    // Start consuming from wallet.commands queue
    await this.rabbitMQService.subscribe('wallet.commands');
  }
}
