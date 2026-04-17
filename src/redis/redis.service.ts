import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly memoryStore = new Map<string, { value: string; expiresAt: number }>();
  private readonly redisClient: Redis | null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('REDIS_HOST', '127.0.0.1');
    const port = this.configService.get<number>('REDIS_PORT', 6379);
    const password = this.configService.get<string>('REDIS_PASSWORD', '');
    const db = this.configService.get<number>('REDIS_DB', 0);

    try {
      this.redisClient = new Redis({ host, port, password: password || undefined, db, lazyConnect: true });
      void this.redisClient.connect().catch(() => {
        this.logger.warn('Redis unavailable. Falling back to in-memory store.');
      });
    } catch (_error) {
      this.redisClient = null;
      this.logger.warn('Redis initialization failed. Falling back to in-memory store.');
    }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (this.redisClient?.status === 'ready') {
      await this.redisClient.set(key, value, 'EX', ttlSeconds);
      return;
    }

    this.memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async get(key: string): Promise<string | null> {
    if (this.redisClient?.status === 'ready') {
      return this.redisClient.get(key);
    }

    const item = this.memoryStore.get(key);
    if (!item) {
      return null;
    }

    if (item.expiresAt < Date.now()) {
      this.memoryStore.delete(key);
      return null;
    }

    return item.value;
  }

  async del(key: string): Promise<void> {
    if (this.redisClient?.status === 'ready') {
      await this.redisClient.del(key);
      return;
    }

    this.memoryStore.delete(key);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redisClient && this.redisClient.status !== 'end') {
      await this.redisClient.quit();
    }
  }
}
