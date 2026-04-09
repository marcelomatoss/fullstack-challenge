import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Verifica se a mensagem ja foi processada (deduplicacao) */
  async isDuplicate(messageId: string): Promise<boolean> {
    const existing = await this.prisma.inboxMessage.findUnique({
      where: { messageId },
    });
    return !!existing;
  }

  /** Marca mensagem como processada */
  async markProcessed(messageId: string, type: string): Promise<void> {
    await this.prisma.inboxMessage.create({
      data: { messageId, type },
    });
  }
}
