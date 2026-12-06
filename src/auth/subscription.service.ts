import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

const SUB_CACHE_TTL_SECONDS = 300;

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getActivePaidPlan(userId: string): Promise<string | null> {
    const cacheKey = `sub:plan:${userId}`;
    const cached = await this.redis.get(cacheKey).catch(() => null);
    if (cached !== null) {
      return cached === 'free' ? null : cached;
    }

    const sub = await this.prisma.subscriptions.findUnique({
      where: { userId },
      select: { plan: true, status: true, currentPeriodEnd: true },
    });

    const isPaid =
      !!sub &&
      sub.plan !== 'free' &&
      sub.status === 'active' &&
      (!sub.currentPeriodEnd || sub.currentPeriodEnd > new Date());

    const activePlan = isPaid ? sub.plan : null;
    this.redis
      .set(cacheKey, activePlan ?? 'free', 'EX', SUB_CACHE_TTL_SECONDS)
      .catch(() => {});

    return activePlan;
  }
}
