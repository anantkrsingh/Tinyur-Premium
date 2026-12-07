import { Module } from '@nestjs/common';
import { SubscriptionService } from '../auth/subscription.service';
import { RedisService } from '../redis/redis.service';
import { AnalyticsService } from './analytics.service';

@Module({
  providers: [AnalyticsService, SubscriptionService, RedisService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
