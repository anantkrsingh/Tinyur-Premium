import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      // fail fast when Redis is down so callers fall back to the DB instead of hanging
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
    });
    const log = new Logger(RedisService.name);
    this.on('error', (e) => log.warn(e.message));
  }

  onModuleDestroy() {
    return this.quit();
  }
}
