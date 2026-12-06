import { Module } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { PremiumGuard } from './premium.guard';
import { SubscriptionService } from './subscription.service';
import { RedisService } from '../redis/redis.service';

@Module({
  providers: [AuthGuard, PremiumGuard, SubscriptionService, RedisService],
  exports: [AuthGuard, PremiumGuard, SubscriptionService],
})
export class AuthModule {}
