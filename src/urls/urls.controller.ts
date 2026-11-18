import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

type CachedUrl = { id: string; originalUrl: string };

// ponytail: TTL-only invalidation; an edited/deleted link can serve stale for up to 1h.
// Add `redis.del('url:'+code)` wherever links are updated if that matters.
const TTL_SECONDS = 3600;

@Controller()
export class UrlsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get(':code')
  async redirect(@Param('code') code: string, @Res() res: Response) {
    const key = `url:${code}`;
    const cached = await this.redis.get(key).catch(() => null);
    let url: CachedUrl | null = cached ? JSON.parse(cached) : null;

    if (!url) {
      url = await this.prisma.urls.findFirst({
        where: { OR: [{ shortCode: code }, { customAlias: code }] },
        select: { id: true, originalUrl: true },
      });
      if (!url) throw new NotFoundException();
      this.redis.set(key, JSON.stringify(url), 'EX', TTL_SECONDS).catch(() => {});
    }

    // fire-and-forget: don't make the visitor wait on the counter
    this.prisma.urls
      .update({ where: { id: url.id }, data: { clicks: { increment: 1 } } })
      .catch(() => {});

    res.redirect(302, url.originalUrl);
  }
}
