import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';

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
    const providedKey =
      (request.headers['x-api-key'] as string) ||
      (request.query['apiKey'] as string);

    if (!providedKey) {
      throw new UnauthorizedException(
        'Missing API key. Set X-API-Key header or ?apiKey= query param.',
      );
    }

    if (providedKey !== this.expectedKey) {
      this.logger.warn(`Invalid API key attempt from ${request.ip}`);
      throw new UnauthorizedException('Invalid API key.');
    }

    return true;
  }
}
