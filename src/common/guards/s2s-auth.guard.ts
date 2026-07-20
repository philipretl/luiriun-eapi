import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Service-to-service (S2S) authentication.
 * luriun-api signs a JWT with the shared secret `S2S_JWT_SECRET`; this
 * guard validates it on every request except routes marked @Public (e.g. /health).
 */
@Injectable()
export class S2sAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const auth = request.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing S2S bearer token');
    }

    const token = auth.slice('Bearer '.length);
    try {
      const secret = this.config.get<string>('s2sJwtSecret');
      this.jwt.verify(token, { secret });
      return true;
    } catch {
      throw new UnauthorizedException('Invalid S2S token');
    }
  }
}
