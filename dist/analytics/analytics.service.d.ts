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
    private resolveDateRange;
    getOverview(userId: string, days?: number, from?: string, to?: string): Promise<{
        periodDays: number;
        totalLinks: number;
        smsLinks: number;
        totalClicks: number;
        periodClicks: number;
        topLinks: {
            id: string;
            shortCode: string;
            customAlias: string | null;
            prefix: string | null;
            originalUrl: string;
            clicks: number;
            createdAt: Date;
        }[];
        timeline: {
            date: string;
            clicks: number;
        }[];
        countries: {
            name: string;
            count: number;
        }[];
        devices: {
            name: string;
            count: number;
        }[];
        os: {
            name: string;
            count: number;
        }[];
        browsers: {
            name: string;
            count: number;
        }[];
        referrers: {
            name: string;
            count: number;
        }[];
    }>;
    getUrlAnalytics(userId: string, idOrCode: string, days?: number, from?: string, to?: string): Promise<{
        periodDays: number;
        url: {
            id: string;
            shortCode: string;
            customAlias: string | null;
            prefix: string | null;
            originalUrl: string;
            totalClicks: number;
            createdAt: Date;
        };
        periodClicks: number;
        timeline: {
            date: string;
            clicks: number;
        }[];
        countries: {
            name: string;
            count: number;
        }[];
        devices: {
            name: string;
            count: number;
        }[];
        os: {
            name: string;
            count: number;
        }[];
        browsers: {
            name: string;
            count: number;
        }[];
        referrers: {
            name: string;
            count: number;
        }[];
    }>;
    private buildDailyTimeline;
}
