import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { timingSafeEqual } from 'crypto';

/**
 * Guards the /generate endpoint.
 *
 * Reads the X-API-Key header and compares against NESTFORGE_API_KEY env var.
 * If NESTFORGE_API_KEY is not set, the guard allows all requests (dev mode).
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);
  private readonly expectedKey = process.env.NESTFORGE_API_KEY;

  canActivate(context: ExecutionContext): boolean {
    // If no API key is configured, allow all requests (development mode)
    if (!this.expectedKey) {
      this.logger.warn(
        'NESTFORGE_API_KEY not set — all requests allowed (dev mode). Set it for production.',
      );
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const providedKey = request.headers['x-api-key'];
    const key = Array.isArray(providedKey) ? providedKey[0] : providedKey;

    if (!key) {
      throw new UnauthorizedException('Missing X-API-Key header.');
    }

    const provided = Buffer.from(key);
    const expected = Buffer.from(this.expectedKey as string);
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      this.logger.warn(`Invalid API key attempt from ${request.ip}`);
      throw new UnauthorizedException('Invalid API key.');
    }

    return true;
  }
}
