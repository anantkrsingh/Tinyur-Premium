import type { Request, Response } from 'express';
import { AnalyticsService } from '../analytics/analytics.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
export declare class UrlsController {
    private readonly prisma;
    private readonly redis;
    private readonly analytics;
    constructor(prisma: PrismaService, redis: RedisService, analytics: AnalyticsService);
    private resolveAndRedirect;
    redirectWithPrefix(prefix: string, code: string, req: Request, res: Response): Promise<void>;
    redirect(code: string, req: Request, res: Response): Promise<void>;
}
