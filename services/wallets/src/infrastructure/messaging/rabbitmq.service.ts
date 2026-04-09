import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';

type MessageHandler = (msg: Record<string, unknown>) => Promise<void>;

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private readonly handlers = new Map<string, MessageHandler>();
  private readonly url: string;

  constructor(private readonly configService: ConfigService) {
    this.url =
      this.configService.get<string>('RABBITMQ_URL') ||
      'amqp://admin:admin@rabbitmq:5672';
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.connect();
    } catch (error) {
      this.logger.warn(
        `Failed to connect to RabbitMQ on startup: ${error}. Will retry on first operation.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
  }

  private async connect(): Promise<void> {
    if (this.connection && this.channel) return;

    this.connection = await amqp.connect(this.url);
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

    this.logger.log('Connected to RabbitMQ');
  }

  private async ensureChannel(): Promise<amqp.Channel> {
    if (!this.channel) {
      await this.connect();
    }
    if (!this.channel) {
      throw new Error('Failed to establish RabbitMQ channel');
    }
    return this.channel;
  }

  async publish(
    queue: string,
    routingKey: string,
    message: Record<string, unknown>,
  ): Promise<void> {
    try {
      const channel = await this.ensureChannel();
      await channel.assertQueue(queue, { durable: true });
      channel.sendToQueue(
        queue,
        Buffer.from(
          JSON.stringify({
            pattern: routingKey,
            data: message,
            timestamp: new Date().toISOString(),
          }),
        ),
        { persistent: true },
      );
      this.logger.debug(`Published ${routingKey} to ${queue}`);
    } catch (error) {
      this.logger.error(`Failed to publish message: ${error}`);
      throw error;
    }
  }

  async subscribe(queue: string, handler: MessageHandler): Promise<void> {
    try {
      const channel = await this.ensureChannel();
      await channel.assertQueue(queue, { durable: true });
      await channel.prefetch(1);

      await channel.consume(queue, async (msg) => {
        if (!msg) return;

        try {
          const content = JSON.parse(msg.content.toString());
          const pattern = content.pattern as string;
          const data = content.data;

          this.logger.debug(`Received ${pattern} from ${queue}`);

          const registeredHandler = this.handlers.get(pattern);
          if (registeredHandler) {
            await registeredHandler(data);
          } else {
            this.logger.warn(`No handler registered for pattern: ${pattern}`);
          }

          channel.ack(msg);
        } catch (error) {
          this.logger.error(`Error processing message: ${error}`);
          // Negative ack, don't requeue to avoid infinite loop
          channel.nack(msg, false, false);
        }
      });

      this.logger.log(`Subscribed to queue: ${queue}`);
    } catch (error) {
      this.logger.error(`Failed to subscribe to ${queue}: ${error}`);
    }
  }

  registerHandler(pattern: string, handler: MessageHandler): void {
    this.handlers.set(pattern, handler);
    this.logger.log(`Registered handler for pattern: ${pattern}`);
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
      this.logger.log('Disconnected from RabbitMQ');
    } catch (error) {
      this.logger.error(`Error disconnecting from RabbitMQ: ${error}`);
    }
  }
}
