import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Role } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

export interface SocketUser {
  id: string;
  role: Role;
}

export const userRoom = (userId: string) => `user:${userId}`;
export const classTeacherRoom = (classId: string) => `class:${classId}:teacher`;
export const attemptRoom = (attemptId: string) => `attempt:${attemptId}`;

@WebSocketGateway({ namespace: '/ws', cors: { origin: true, credentials: true } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private jwt: JwtService,
    private cfg: ConfigService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string) ||
      (client.handshake.headers.authorization?.toString().replace(/^Bearer /, '') ?? '');
    try {
      const payload = await this.jwt.verifyAsync(token, {
        secret: this.cfg.get('JWT_ACCESS_SECRET'),
      });
      const user: SocketUser = { id: payload.sub, role: payload.role };
      client.data.user = user;
      client.join(userRoom(user.id));
      if (user.role === Role.TEACHER) {
        const classes = await this.prisma.class.findMany({
          where: { ownerId: user.id },
          select: { id: true },
        });
        classes.forEach((c) => client.join(classTeacherRoom(c.id)));
      }
      client.emit('connected', { userId: user.id });
    } catch {
      client.emit('error', { message: 'unauthorized' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`disconnect ${client.data?.user?.id ?? 'anon'}`);
  }

  // ---------- helpers ----------
  emitToUser(userId: string, event: string, payload: unknown) {
    this.server?.to(userRoom(userId)).emit(event, payload);
  }

  emitToClassTeacher(classId: string, event: string, payload: unknown) {
    this.server?.to(classTeacherRoom(classId)).emit(event, payload);
  }

  emitToAttempt(attemptId: string, event: string, payload: unknown) {
    this.server?.to(attemptRoom(attemptId)).emit(event, payload);
  }

  /** ให้ teacher ที่เพิ่งสร้างชั้นเรียนใหม่ join room ด้วยโดยไม่ต้อง reconnect */
  async joinTeacherToClass(userId: string, classId: string) {
    const sockets = await this.server?.in(userRoom(userId)).fetchSockets();
    sockets?.forEach((s) => s.join(classTeacherRoom(classId)));
  }
}
