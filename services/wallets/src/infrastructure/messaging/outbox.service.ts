import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { RabbitMQService } from './rabbitmq.service';

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);
  private processing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly rabbitMQ: RabbitMQService,
  ) {}

  /** Salva mensagem no outbox dentro de uma transacao Prisma */
  async saveToOutbox(
    tx: any, // Prisma transaction client
    aggregateId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<string> {
    const msg = await tx.outboxMessage.create({
      data: { aggregateId, type, payload },
    });
    return msg.id;
  }

  /** Salva mensagem no outbox usando o PrismaService diretamente (fora de transacao existente) */
  async saveToOutboxDirect(
    aggregateId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<string> {
    const msg = await this.prisma.outboxMessage.create({
      data: { aggregateId, type, payload },
    });
    return msg.id;
  }

  /** Poll e publica mensagens nao publicadas a cada segundo */
  @Cron(CronExpression.EVERY_SECOND)
  async processOutbox(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      const messages = await this.prisma.outboxMessage.findMany({
        where: { published: false },
        orderBy: { createdAt: 'asc' },
        take: 50,
      });

      for (const msg of messages) {
        try {
          await this.rabbitMQ.publish(
            'wallet.events',
            msg.type,
            { ...(msg.payload as Record<string, unknown>), messageId: msg.id },
          );

          await this.prisma.outboxMessage.update({
            where: { id: msg.id },
            data: { published: true, publishedAt: new Date() },
          });
        } catch (err) {
          this.logger.error(`Falha ao publicar outbox message ${msg.id}: ${err}`);
          break;
        }
      }
    } catch (err) {
      this.logger.error(`Erro no processamento do outbox: ${err}`);
    } finally {
      this.processing = false;
    }
  }
}
