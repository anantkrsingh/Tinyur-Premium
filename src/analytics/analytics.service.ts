import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

function countBy<T extends string>(
  items: T[],
): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = item || 'unknown';
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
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

  private resolveDateRange(
    days = 30,
    from?: string,
    to?: string,
  ): { since: Date; until: Date; periodDays: number } {
    if (from || to) {
      const since = from ? new Date(`${from}T00:00:00.000Z`) : new Date(0);
      const until = to ? new Date(`${to}T23:59:59.999Z`) : new Date();

      if (Number.isNaN(since.getTime()) || Number.isNaN(until.getTime())) {
        throw new BadRequestException('Invalid date format; expected YYYY-MM-DD');
      }
      if (since > until) {
        throw new BadRequestException('"from" date must be before "to" date');
      }

      const periodDays = Math.max(
        1,
        Math.ceil((until.getTime() - since.getTime()) / (24 * 60 * 60 * 1000)),
      );
      return { since, until, periodDays };
    }

    const clampedDays = Math.min(Math.max(days, 1), 365);
    const until = new Date();
    const since = new Date(until.getTime() - clampedDays * 24 * 60 * 60 * 1000);
    return { since, until, periodDays: clampedDays };
  }

  async getOverview(userId: string, days = 30, from?: string, to?: string) {
    const { since, until, periodDays } = this.resolveDateRange(days, from, to);

    const [urls, events] = await Promise.all([
      this.prisma.urls.findMany({
        where: { userId },
        select: {
          id: true,
          shortCode: true,
          customAlias: true,
          prefix: true,
          originalUrl: true,
          clicks: true,
          createdAt: true,
        },
        orderBy: { clicks: 'desc' },
      }),
      this.prisma.click_events.findMany({
        where: { userId, createdAt: { gte: since, lte: until } },
        select: {
          country: true,
          deviceType: true,
          os: true,
          browser: true,
          referrer: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const totalClicks = urls.reduce((sum, u) => sum + Number(u.clicks), 0);

    return {
      periodDays,
      totalLinks: urls.length,
      smsLinks: urls.filter((u) => !!u.prefix).length,
      totalClicks,
      periodClicks: events.length,
      topLinks: urls.slice(0, 10).map((u) => ({
        id: u.id,
        shortCode: u.shortCode,
        customAlias: u.customAlias,
        prefix: u.prefix,
        originalUrl: u.originalUrl,
        clicks: Number(u.clicks),
        createdAt: u.createdAt,
      })),
      timeline: this.buildDailyTimeline(events),
      countries: countBy(events.map((e) => e.country)),
      devices: countBy(events.map((e) => e.deviceType)),
      os: countBy(events.map((e) => e.os)),
      browsers: countBy(events.map((e) => e.browser)),
      referrers: countBy(events.map((e) => e.referrer ?? 'direct')),
    };
  }

  async getUrlAnalytics(
    userId: string,
    idOrCode: string,
    days = 30,
    from?: string,
    to?: string,
  ) {
    const { since, until, periodDays } = this.resolveDateRange(days, from, to);

    const isObjectId = /^[a-f\d]{24}$/i.test(idOrCode);
    const url = await this.prisma.urls.findFirst({
      where: {
        userId,
        OR: isObjectId
          ? [{ id: idOrCode }, { shortCode: idOrCode }]
          : [{ shortCode: idOrCode }, { customAlias: idOrCode }],
      },
      select: {
        id: true,
        shortCode: true,
        customAlias: true,
        prefix: true,
        originalUrl: true,
        clicks: true,
        createdAt: true,
      },
    });

    if (!url) {
      throw new NotFoundException('Short URL not found');
    }

    const events = await this.prisma.click_events.findMany({
      where: { urlId: url.id, createdAt: { gte: since, lte: until } },
      select: {
        country: true,
        region: true,
        city: true,
        deviceType: true,
        os: true,
        browser: true,
        referrer: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      periodDays,
      url: {
        id: url.id,
        shortCode: url.shortCode,
        customAlias: url.customAlias,
        prefix: url.prefix,
        originalUrl: url.originalUrl,
        totalClicks: Number(url.clicks),
        createdAt: url.createdAt,
      },
      periodClicks: events.length,
      timeline: this.buildDailyTimeline(events),
      countries: countBy(events.map((e) => e.country)),
      devices: countBy(events.map((e) => e.deviceType)),
      os: countBy(events.map((e) => e.os)),
      browsers: countBy(events.map((e) => e.browser)),
      referrers: countBy(events.map((e) => e.referrer ?? 'direct')),
    };
  }

  private buildDailyTimeline(
    events: Array<{ createdAt: Date }>,
  ): Array<{ date: string; clicks: number }> {
    const map = new Map<string, number>();
    for (const e of events) {
      const date = e.createdAt.toISOString().slice(0, 10);
      map.set(date, (map.get(date) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([date, clicks]) => ({
      date,
      clicks,
    }));
  }
}
