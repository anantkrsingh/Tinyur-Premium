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
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        subscription_service_1.SubscriptionService])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map