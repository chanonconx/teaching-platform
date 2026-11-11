import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { ViolationType } from '@prisma/client';
import { Socket } from 'socket.io';
import { attemptRoom, SocketUser } from '../realtime/realtime.gateway';
import { ExamsService } from './exams.service';

/**
 * Socket handlers ของการสอบ (namespace เดียวกับ RealtimeGateway)
 * client ต้อง auth ผ่าน RealtimeGateway.handleConnection ก่อน (client.data.user)
 */
@WebSocketGateway({ namespace: '/ws', cors: { origin: true, credentials: true } })
export class ExamGateway {
  private readonly logger = new Logger(ExamGateway.name);

  constructor(private exams: ExamsService) {}

  private user(client: Socket): SocketUser | null {
    return (client.data?.user as SocketUser) ?? null;
  }

  @SubscribeMessage('exam:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { attemptId: string }) {
    const u = this.user(client);
    if (!u || !body?.attemptId) return { ok: false };
    client.join(attemptRoom(body.attemptId));
    await this.exams.heartbeat(body.attemptId, u.id);
    return { ok: true };
  }

  @SubscribeMessage('exam:heartbeat')
  async heartbeat(@ConnectedSocket() client: Socket, @MessageBody() body: { attemptId: string }) {
    const u = this.user(client);
    if (!u || !body?.attemptId) return;
    await this.exams.heartbeat(body.attemptId, u.id);
    return { ok: true, at: new Date() };
  }

  @SubscribeMessage('exam:violation')
  async violation(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { attemptId: string; type: ViolationType },
  ) {
    const u = this.user(client);
    if (!u || !body?.attemptId) return { ok: false };
    const type =
      body.type === ViolationType.WINDOW_BLUR
        ? ViolationType.WINDOW_BLUR
        : ViolationType.TAB_HIDDEN;
    try {
      const r = await this.exams.recordViolation(body.attemptId, type, u.id);
      return { ok: true, ...r };
    } catch (e: any) {
      this.logger.warn(`violation ${body.attemptId}: ${e?.message}`);
      return { ok: false, message: e?.message };
    }
  }

  @SubscribeMessage('exam:returned')
  async returned(@ConnectedSocket() client: Socket, @MessageBody() body: { attemptId: string }) {
    const u = this.user(client);
    if (!u || !body?.attemptId) return { ok: false };
    await this.exams.markReturned(body.attemptId, u.id);
    return { ok: true };
  }
}
