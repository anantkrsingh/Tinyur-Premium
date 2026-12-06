import type { AuthenticatedRequest } from '../auth/auth.types';
import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private readonly analytics;
    constructor(analytics: AnalyticsService);
    getOverview(req: AuthenticatedRequest, days?: string, from?: string, to?: string): Promise<{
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
    getUrlAnalytics(req: AuthenticatedRequest, id: string, days?: string, from?: string, to?: string): Promise<{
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
}
