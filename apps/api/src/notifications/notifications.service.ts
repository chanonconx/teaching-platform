import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export type NotificationType =
  | 'JOIN_REQUEST'
  | 'JOIN_APPROVED'
  | 'NEW_ASSIGNMENT'
  | 'SUBMISSION_GRADED'
  | 'SUBMISSION_RETURNED'
  | 'CODE_RESULT'
  | 'EXAM_VIOLATION'
  | 'EXAM_DECISION'
  | 'NEW_EXAM'
  | 'NEW_VIDEO';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private rt: RealtimeGateway,
  ) {}

  async notify(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: Prisma.InputJsonValue,
  ) {
    const n = await this.prisma.notification.create({ data: { userId, type, title, body, data } });
    this.rt.emitToUser(userId, 'notification', n);
    return n;
  }

  async notifyMany(
    userIds: string[],
    type: NotificationType,
    title: string,
    body: string,
    data?: Prisma.InputJsonValue,
  ) {
    if (userIds.length === 0) return;
    await this.prisma.notification.createMany({
      data: userIds.map((userId) => ({ userId, type, title, body, data })),
    });
    userIds.forEach((id) =>
      this.rt.emitToUser(id, 'notification', { type, title, body, data, createdAt: new Date() }),
    );
  }

  list(userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { readAt: null } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(userId: string, id: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}
