import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor
} from '@nestjs/common';
import { Observable, from } from 'rxjs';
import { mergeMap } from 'rxjs/operators';

import { IdempotencyService } from './idempotency.service';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly idempotencyService: IdempotencyService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      method: string;
      originalUrl: string;
      user?: { sub: number };
    }>();

    const headerKey = request.headers['idempotency-key'];
    if (!headerKey) {
      throw new BadRequestException('Idempotency-Key header is required for this operation');
    }

    const scopedKey = `${request.method}:${request.originalUrl}:${request.user?.sub ?? 'anonymous'}:${headerKey}`;

    return from(this.idempotencyService.get<unknown>(scopedKey)).pipe(
      mergeMap((cached) => {
        if (cached) {
          return from(Promise.resolve(cached));
        }

        return next.handle().pipe(
          mergeMap((result) =>
            from(this.idempotencyService.set(scopedKey, result)).pipe(
              mergeMap(() => from(Promise.resolve(result)))
            )
          )
        );
      })
    );
  }
}
