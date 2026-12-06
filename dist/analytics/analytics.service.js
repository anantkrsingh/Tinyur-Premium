"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const subscription_service_1 = require("../auth/subscription.service");
const ua_parser_util_1 = require("./ua-parser.util");
function countBy(items) {
    const map = new Map();
    for (const item of items) {
        const key = item || 'unknown';
        map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
}
let AnalyticsService = class AnalyticsService {
    prisma;
    subscriptions;
    constructor(prisma, subscriptions) {
        this.prisma = prisma;
        this.subscriptions = subscriptions;
    }
    recordClick(url, req) {
        if (!url.userId)
            return;
        const ua = (0, ua_parser_util_1.parseUserAgent)(req.headers['user-agent']);
        const geo = (0, ua_parser_util_1.extractGeo)(req);
        const referrer = (0, ua_parser_util_1.extractReferrerHost)(req);
        const ipHash = (0, ua_parser_util_1.hashClientIp)(req);
        void this.subscriptions
            .getActivePaidPlan(url.userId)
            .then((plan) => {
            if (!plan)
                return;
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
            .catch(() => { });
    }
    resolveDateRange(days = 30, from, to) {
        if (from || to) {
            const since = from ? new Date(`${from}T00:00:00.000Z`) : new Date(0);
            const until = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
            if (Number.isNaN(since.getTime()) || Number.isNaN(until.getTime())) {
                throw new common_1.BadRequestException('Invalid date format; expected YYYY-MM-DD');
            }
            if (since > until) {
                throw new common_1.BadRequestException('"from" date must be before "to" date');
            }
            const periodDays = Math.max(1, Math.ceil((until.getTime() - since.getTime()) / (24 * 60 * 60 * 1000)));
            return { since, until, periodDays };
        }
        const clampedDays = Math.min(Math.max(days, 1), 365);
        const until = new Date();
        const since = new Date(until.getTime() - clampedDays * 24 * 60 * 60 * 1000);
        return { since, until, periodDays: clampedDays };
    }
    async getOverview(userId, days = 30, from, to) {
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
    async getUrlAnalytics(userId, idOrCode, days = 30, from, to) {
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
            throw new common_1.NotFoundException('Short URL not found');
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
    buildDailyTimeline(events) {
        const map = new Map();
        for (const e of events) {
            const date = e.createdAt.toISOString().slice(0, 10);
            map.set(date, (map.get(date) ?? 0) + 1);
        }
        return Array.from(map.entries()).map(([date, clicks]) => ({
            date,
            clicks,
        }));
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        subscription_service_1.SubscriptionService])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map