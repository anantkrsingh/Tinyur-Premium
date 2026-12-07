import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionService } from '../auth/subscription.service';
import {
  extractGeo,
  extractReferrerHost,
  hashClientIp,
  parseUserAgent,
} from './ua-parser.util';

export interface TrackedUrl {
  id: string;
  userId?: string | null;
  prefix?: string | null;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionService,
  ) {}

  /**
   * Fire-and-forget click event capture for links owned by paying users.
   */
  recordClick(url: TrackedUrl, req: Request): void {
    if (!url.userId) return;

    const ua = parseUserAgent(req.headers['user-agent']);
    const geo = extractGeo(req);
    const referrer = extractReferrerHost(req);
    const ipHash = hashClientIp(req);

    void this.subscriptions
      .getActivePaidPlan(url.userId)
      .then((plan) => {
        if (!plan) return;
        return this.prisma.click_events.create({
          data: {
            urlId: url.id,
            userId: url.userId,
            prefix: url.prefix ?? null,
            country: geo.country,
            region: geo.region,
            city: geo.city,
            deviceType: ua.deviceType,
            os: ua.os,
            browser: ua.browser,
            referrer,
            ipHash,
          },
        });
      })
      .catch(() => {});
  }
}
