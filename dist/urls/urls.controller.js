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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UrlsController = void 0;
const common_1 = require("@nestjs/common");
const analytics_service_1 = require("../analytics/analytics.service");
const prisma_service_1 = require("../prisma/prisma.service");
const redis_service_1 = require("../redis/redis.service");
const TTL_SECONDS = 3600;
let UrlsController = class UrlsController {
    prisma;
    redis;
    analytics;
    constructor(prisma, redis, analytics) {
        this.prisma = prisma;
        this.redis = redis;
        this.analytics = analytics;
    }
    async resolveAndRedirect(cacheKey, where, req, res) {
        const cached = await this.redis.get(cacheKey).catch(() => null);
        let url = cached ? JSON.parse(cached) : null;
        if (!url) {
            url = await this.prisma.urls.findFirst({
                where,
                select: { id: true, originalUrl: true, userId: true, prefix: true },
            });
            if (!url)
                throw new common_1.NotFoundException();
            this.redis
                .set(cacheKey, JSON.stringify(url), 'EX', TTL_SECONDS)
                .catch(() => { });
        }
        this.prisma.urls
            .update({ where: { id: url.id }, data: { clicks: { increment: 1 } } })
            .catch(() => { });
        this.analytics.recordClick(url, req);
        res.redirect(302, url.originalUrl);
    }
    async redirectWithPrefix(prefix, code, req, res) {
        const normalizedPrefix = prefix.toLowerCase();
        if (normalizedPrefix === 'api') {
            throw new common_1.NotFoundException();
        }
        return this.resolveAndRedirect(`url:${normalizedPrefix}:${code}`, {
            prefix: normalizedPrefix,
            OR: [{ shortCode: code }, { customAlias: code }],
        }, req, res);
    }
    async redirect(code, req, res) {
        return this.resolveAndRedirect(`url:${code}`, { OR: [{ shortCode: code }, { customAlias: code }] }, req, res);
    }
};
exports.UrlsController = UrlsController;
__decorate([
    (0, common_1.Get)(':prefix/:code'),
    __param(0, (0, common_1.Param)('prefix')),
    __param(1, (0, common_1.Param)('code')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], UrlsController.prototype, "redirectWithPrefix", null);
__decorate([
    (0, common_1.Get)(':code'),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], UrlsController.prototype, "redirect", null);
exports.UrlsController = UrlsController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        redis_service_1.RedisService,
        analytics_service_1.AnalyticsService])
], UrlsController);
//# sourceMappingURL=urls.controller.js.map