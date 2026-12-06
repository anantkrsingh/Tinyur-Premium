import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedRequest } from './auth.types';
import {
  API_KEY_PREFIX,
  SESSION_COOKIE,
  extractCookie,
  hashApiKey,
  verifyHs256Jwt,
} from './jwt.util';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const authHeader = req.headers.authorization;

    if (authHeader) {
      const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
      const token = (match ? match[1] : authHeader).trim();

      if (token.startsWith(API_KEY_PREFIX)) {
        const keyHash = hashApiKey(token);
        const apiKey = await this.prisma.api_keys.findUnique({
          where: { keyHash },
          select: { id: true, userId: true },
        });
        if (!apiKey) {
          throw new UnauthorizedException('Invalid API key');
        }

        const user = await this.prisma.users.findUnique({
          where: { id: apiKey.userId },
          select: { id: true, email: true, name: true },
        });
        if (!user) {
          throw new UnauthorizedException('User not found');
        }

        this.prisma.api_keys
          .update({
            where: { id: apiKey.id },
            data: { lastUsedAt: new Date() },
          })
          .catch(() => {});

        (req as AuthenticatedRequest).user = user;
        return true;
      }

      const payload = verifyHs256Jwt(token);
      if (!payload) {
        throw new UnauthorizedException('Invalid or expired token');
      }

      (req as AuthenticatedRequest).user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      return true;
    }

    const sessionToken = extractCookie(req.headers.cookie, SESSION_COOKIE);
    if (!sessionToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const payload = verifyHs256Jwt(sessionToken);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    (req as AuthenticatedRequest).user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    return true;
  }
}
