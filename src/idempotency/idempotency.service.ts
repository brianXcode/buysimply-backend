import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../redis/redis.service';

@Injectable()
export class IdempotencyService {
  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService
  ) {}

  async get<T>(key: string): Promise<T | null> {
    const payload = await this.redisService.get(this.storeKey(key));
    if (!payload) {
      return null;
    }

    return JSON.parse(payload) as T;
  }

  async set<T>(key: string, value: T): Promise<void> {
    const ttl = this.configService.get<number>('IDEMPOTENCY_TTL_SECONDS', 300);
    await this.redisService.set(this.storeKey(key), JSON.stringify(value), ttl);
  }

  private storeKey(key: string): string {
    return `idempotency:${key}`;
  }
}
