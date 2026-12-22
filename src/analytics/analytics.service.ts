import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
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
  channel?: string | null;
  partner?: string | null;
  placement?: string | null;
}

export interface TrackedCampaign {
  id: string;
  registrations: boolean;
  enquiries: boolean;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionService,
  ) {}

  private baseEvent(url: TrackedUrl, req: Request) {
    const ua = parseUserAgent(req.headers['user-agent']);
    const geo = extractGeo(req);
    return {
      urlId: url.id,
      userId: url.userId,
      prefix: url.prefix ?? null,
      country: geo.country,
      region: geo.region,
      city: geo.city,
      deviceType: ua.deviceType,
      os: ua.os,
      browser: ua.browser,
      referrer: extractReferrerHost(req),
      ipHash: hashClientIp(req),
    };
  }

  /**
   * Fire-and-forget click event capture for links owned by paying users.
   */
  recordClick(url: TrackedUrl, req: Request): void {
    if (!url.userId) return;
    const data = this.baseEvent(url, req);

    void this.subscriptions
      .getActivePaidPlan(url.userId)
      .then((plan) => {
        if (!plan) return;
        return this.prisma.click_events.create({ data });
      })
      .catch(() => {});
  }

  /**
   * Records a campaign click and returns its attribution ID when conversion tracking is on.
   * Awaited before redirecting, so the ID is never sent before the receiver can look it up.
   * Mirrors redirectTarget() in the Next.js app. Never throws: a tracking failure must not
   * break a valid link.
   */
  async recordCampaignClick(
    url: TrackedUrl,
    campaign: TrackedCampaign,
    req: Request,
  ): Promise<string | null> {
    if (!url.userId) return null;
    try {
      if (!(await this.subscriptions.getActivePaidPlan(url.userId))) return null;
      const tracking =
        (campaign.registrations || campaign.enquiries) &&
        !!(await this.prisma.api_keys.findUnique({
          where: { userId: url.userId },
          select: { id: true },
        }));
      const attributionId = tracking ? randomBytes(24).toString('hex') : null;
      await this.prisma.click_events.create({
        data: {
          ...this.baseEvent(url, req),
          campaignId: campaign.id,
          channel: url.channel ?? null,
          partner: url.partner ?? null,
          placement: url.placement ?? null,
          attributionId,
          registrations: tracking && campaign.registrations,
          enquiries: tracking && campaign.enquiries,
        },
      });
      return attributionId;
    } catch {
      return null;
    }
  }
}
