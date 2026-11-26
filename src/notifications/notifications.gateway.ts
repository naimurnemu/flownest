import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service.js';
import { UnauthorizedException } from '@nestjs/common';

const configuredOrigins = process.env.CLIENT_URL?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: configuredOrigins?.length
      ? configuredOrigins
      : ['http://localhost:3000'],
    credentials: true,
  },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authToken = client.handshake.auth?.token;
      const queryToken = client.handshake.query?.token;
      const authorization = client.handshake.headers.authorization;

      const rawToken =
        typeof authToken === 'string' && authToken.length > 0
          ? authToken
          : typeof queryToken === 'string' && queryToken.length > 0
            ? queryToken
            : authorization;

      const token = rawToken?.startsWith('Bearer ')
        ? rawToken.slice(7)
        : rawToken;

      if (!token) {
        throw new UnauthorizedException();
      }

      const payload = await this.jwtService.verifyAsync<{
        sub: number;
      }>(token);

      if (!Number.isInteger(payload.sub)) {
        throw new UnauthorizedException();
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!user?.isActive) {
        throw new UnauthorizedException();
      }

      await client.join(`user:${user.id}`);

      client.data.userId = user.id;
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: Socket) {
    // automatically removes disconnected client from rooms
  }

  emitNotification(userId: number, notification: unknown) {
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }
}
