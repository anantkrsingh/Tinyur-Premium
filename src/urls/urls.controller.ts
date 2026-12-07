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

type CachedUrl = {
  id: string;
  originalUrl: string;
  userId?: string | null;
  prefix?: string | null;
};

// TTL-only invalidation for standard links; prefixed links invalidate on update/delete.
const TTL_SECONDS = 3600;

@Controller()
export class UrlsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly analytics: AnalyticsService,
  ) {}

  private async resolveAndRedirect(
    cacheKey: string,
    where: Record<string, unknown>,
    req: Request,
    res: Response,
  ) {
    const cached = await this.redis.get(cacheKey).catch(() => null);
    let url: CachedUrl | null = cached ? (JSON.parse(cached) as CachedUrl) : null;

    if (!url) {
      url = await this.prisma.urls.findFirst({
        where,
        select: { id: true, originalUrl: true, userId: true, prefix: true },
      });
      if (!url) throw new NotFoundException();
      this.redis
        .set(cacheKey, JSON.stringify(url), 'EX', TTL_SECONDS)
        .catch(() => {});
    }

    // fire-and-forget: don't make the visitor wait on counters or analytics
    this.prisma.urls
      .update({ where: { id: url.id }, data: { clicks: { increment: 1 } } })
      .catch(() => {});

    this.analytics.recordClick(url, req);

    res.redirect(302, url.originalUrl);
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
      `url:${normalizedPrefix}:${code}`,
      {
        prefix: normalizedPrefix,
        OR: [{ shortCode: code }, { customAlias: code }],
      },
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
    return this.resolveAndRedirect(
      `url:${code}`,
      { OR: [{ shortCode: code }, { customAlias: code }] },
      req,
      res,
    );
  }
}
