import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AnalyticsService } from '../analytics/analytics.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { destination } from './campaign.util';

type CachedCampaign = {
  id: string;
  userId: string;
  name: string;
  registrations: boolean;
  enquiries: boolean;
  disabledAt: Date | string | null;
};

type CachedUrl = {
  id: string;
  originalUrl: string;
  userId: string | null;
  prefix: string | null;
  channel: string | null;
  partner: string | null;
  placement: string | null;
  disabledAt: Date | string | null;
  campaign: CachedCampaign | null;
};

// Keys are versioned (link:v2) so entries cached before campaign support are ignored.
// The Next.js app edits destinations, disables links and moves them between campaigns without
// touching this cache, so keep entries short-lived: changes reach visitors within a minute.
const TTL_SECONDS = 60;

// URL rows created before prefix support can have either a null or a missing field.
const ON_SHARED_ROOT = { OR: [{ prefix: null }, { prefix: { isSet: false } }] };

const URL_SELECT = {
  id: true,
  originalUrl: true,
  userId: true,
  prefix: true,
  campaignId: true,
  channel: true,
  partner: true,
  placement: true,
  disabledAt: true,
} as const;

const DISABLED_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Link disabled | TinyUR</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0b0b0f;color:#fff;padding:16px}
main{max-width:28rem;text-align:center}p{color:#ffffffb3;line-height:1.5}a{color:#8fb0ff}</style></head>
<body><main><h1>This link is disabled</h1><p>The owner has paused this short link. Check back later or contact whoever shared it.</p>
<p><a href="https://tinyur.in/">Create a short link on TinyUR</a></p></main></body></html>`;

/** A link stops redirecting when it, or the campaign that owns it, is disabled. */
function isDisabled(url: CachedUrl, campaign: CachedCampaign | null) {
  return !!url.disabledAt || !!campaign?.disabledAt;
}

@Controller()
export class UrlsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly analytics: AnalyticsService,
  ) {}

  private async load(
    scope: Record<string, unknown>,
    code: string,
  ): Promise<CachedUrl | null> {
    const row =
      (await this.prisma.urls.findFirst({
        where: { ...scope, shortCode: code },
        select: URL_SELECT,
      })) ??
      (await this.prisma.urls.findFirst({
        where: { ...scope, customAlias: code },
        select: URL_SELECT,
      }));
    if (!row) return null;
    const { campaignId, ...url } = row;
    const campaign = campaignId
      ? await this.prisma.campaigns.findUnique({
          where: { id: campaignId },
          select: {
            id: true,
            userId: true,
            name: true,
            registrations: true,
            enquiries: true,
            disabledAt: true,
          },
        })
      : null;
    return { ...url, campaign };
  }

  private async resolveAndRedirect(
    cacheKey: string,
    scope: Record<string, unknown>,
    code: string,
    req: Request,
    res: Response,
  ) {
    const cached = await this.redis.get(cacheKey).catch(() => null);
    let url: CachedUrl | null = cached
      ? (JSON.parse(cached) as CachedUrl)
      : null;
    if (!url) {
      url = await this.load(scope, code);
      if (!url) throw new NotFoundException();
      this.redis
        .set(cacheKey, JSON.stringify(url), 'EX', TTL_SECONDS)
        .catch(() => {});
    }

    // Only the link owner's own campaign applies.
    const campaign =
      url.campaign && url.campaign.userId === url.userId ? url.campaign : null;
    if (isDisabled(url, campaign)) {
      res.status(410).set('Cache-Control', 'no-store').type('html').send(DISABLED_PAGE);
      return;
    }

    // fire-and-forget: don't make the visitor wait on counters or analytics
    this.prisma.urls
      .update({ where: { id: url.id }, data: { clicks: { increment: 1 } } })
      .catch(() => {});

    if (!campaign) {
      this.analytics.recordClick(url, req);
      res.redirect(302, url.originalUrl);
      return;
    }

    let target = url.originalUrl;
    try {
      target = destination(url.originalUrl, campaign.name, url);
      const attributionId = await this.analytics.recordCampaignClick(url, campaign, req);
      if (attributionId) {
        target = destination(url.originalUrl, campaign.name, url, attributionId);
      }
    } catch {
      // An unexpected destination format must not break a valid link.
    }
    res.set('Cache-Control', 'private, no-store');
    res.redirect(302, target);
  }

  @Get(':prefix/:code')
  async redirectWithPrefix(
    @Param('prefix') prefix: string,
    @Param('code') code: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const normalizedPrefix = prefix.toLowerCase();
    if (normalizedPrefix === 'api') {
      throw new NotFoundException();
    }
    return this.resolveAndRedirect(
      `link:v2:${normalizedPrefix}:${code}`,
      { prefix: normalizedPrefix },
      code,
      req,
      res,
    );
  }

  @Get(':code')
  async redirect(
    @Param('code') code: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // Prefixed links are only reachable under their prefix.
    return this.resolveAndRedirect(`link:v2:${code}`, ON_SHARED_ROOT, code, req, res);
  }
}
