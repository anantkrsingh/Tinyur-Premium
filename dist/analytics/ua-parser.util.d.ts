import type { Request } from 'express';
export interface ParsedUserAgent {
    deviceType: 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown';
    os: string;
    browser: string;
}
export interface ExtractedGeo {
    country: string;
    region: string | null;
    city: string | null;
}
export declare function parseUserAgent(ua: string | undefined): ParsedUserAgent;
export declare function extractGeo(req: Request): ExtractedGeo;
export declare function extractReferrerHost(req: Request): string | null;
export declare function hashClientIp(req: Request): string | null;
