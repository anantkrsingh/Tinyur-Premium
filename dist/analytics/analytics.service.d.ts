import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionService } from '../auth/subscription.service';
export interface TrackedUrl {
    id: string;
    userId?: string | null;
    prefix?: string | null;
}
export declare class AnalyticsService {
    private readonly prisma;
    private readonly subscriptions;
    constructor(prisma: PrismaService, subscriptions: SubscriptionService);
    recordClick(url: TrackedUrl, req: Request): void;
}
