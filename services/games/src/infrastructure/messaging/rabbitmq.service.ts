import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';

export type MessageHandler = (msg: Record<string, unknown>) => Promise<void>;

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqplib.Connection | null = null;
  private channel: amqplib.Channel | null = null;
  private handlers = new Map<string, MessageHandler>();
  private readonly url: string;

  constructor(private readonly configService: ConfigService) {
    this.url = this.configService.get<string>('RABBITMQ_URL') || 'amqp://admin:admin@rabbitmq:5672';
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.connect();
    } catch (error) {
      this.logger.warn(`Failed to connect to RabbitMQ on startup: ${error}. Will retry.`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
  }

  private async connect(): Promise<void> {
    if (this.connection && this.channel) return;

    this.connection = await amqplib.connect(this.url);
    this.channel = await this.connection.createChannel();

    this.connection.on('error', (err) => {
      this.logger.error(`RabbitMQ connection error: ${err.message}`);
      this.connection = null;
      this.channel = null;
    });

    this.connection.on('close', () => {
      this.logger.warn('RabbitMQ connection closed');
      this.connection = null;
      this.channel = null;
    });

    // Assert queues
    await this.channel.assertQueue('wallet.commands', { durable: true });
    await this.channel.assertQueue('wallet.events', { durable: true });

    // Consume wallet events (responses from wallet service)
    await this.channel.prefetch(1);
    await this.channel.consume('wallet.events', async (msg) => {
      if (!msg) return;
      try {
        const content = JSON.parse(msg.content.toString());
        const pattern = content.pattern as string;
        const data = content.data;

        this.logger.debug(`Received ${pattern} from wallet.events`);

        const handler = this.handlers.get(pattern);
        if (handler) {
          await handler(data);
        } else {
          this.logger.warn(`No handler for pattern: ${pattern}`);
        }

        this.channel!.ack(msg);
      } catch (err) {
        this.logger.error(`Error processing message: ${err}`);
        this.channel!.nack(msg, false, false);
      }
    });

    this.logger.log('Connected to RabbitMQ');
  }

  private async ensureChannel(): Promise<amqplib.Channel> {
    if (!this.channel) {
      await this.connect();
    }
    if (!this.channel) {
      throw new Error('Failed to establish RabbitMQ channel');
    }
    return this.channel;
  }

  registerHandler(pattern: string, handler: MessageHandler): void {
    this.handlers.set(pattern, handler);
    this.logger.log(`Registered handler for pattern: ${pattern}`);
  }

  async publish(queue: string, pattern: string, data: Record<string, unknown>): Promise<void> {
    try {
      const channel = await this.ensureChannel();
      channel.sendToQueue(
        queue,
        Buffer.from(
          JSON.stringify({
            pattern,
            data,
            timestamp: new Date().toISOString(),
          }),
        ),
        { persistent: true },
      );
      this.logger.debug(`Published ${pattern} to ${queue}`);
    } catch (error) {
      this.logger.error(`Failed to publish message: ${error}`);
      throw error;
    }
  }

  /** Publish command to debit player wallet for a bet */
  async publishBetPlaced(data: {
    playerId: string;
    amountCents: bigint;
    roundId: string;
    betId: string;
  }): Promise<void> {
    await this.publish('wallet.commands', 'bet.placed', {
      playerId: data.playerId,
      amountCents: Number(data.amountCents),
      roundId: data.roundId,
      betId: data.betId,
    });
  }

  /** Publish command to credit player wallet for a win */
  async publishBetWon(data: {
    playerId: string;
    amountCents: bigint;
    roundId: string;
    betId: string;
  }): Promise<void> {
    await this.publish('wallet.commands', 'bet.won', {
      playerId: data.playerId,
      amountCents: Number(data.amountCents),
      roundId: data.roundId,
      betId: data.betId,
    });
  }

  private async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.connection) {
        await this.connection.close();
        this.connection = null;
      }
    } catch (error) {
      this.logger.error(`Error disconnecting from RabbitMQ: ${error}`);
    }
  }
}
