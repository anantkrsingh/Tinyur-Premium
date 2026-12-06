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
exports.SubscriptionService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const redis_service_1 = require("../redis/redis.service");
const SUB_CACHE_TTL_SECONDS = 300;
let SubscriptionService = class SubscriptionService {
    prisma;
    redis;
    constructor(prisma, redis) {
        this.prisma = prisma;
        this.redis = redis;
    }
    async getActivePaidPlan(userId) {
        const cacheKey = `sub:plan:${userId}`;
        const cached = await this.redis.get(cacheKey).catch(() => null);
        if (cached !== null) {
            return cached === 'free' ? null : cached;
        }
        const sub = await this.prisma.subscriptions.findUnique({
            where: { userId },
            select: { plan: true, status: true, currentPeriodEnd: true },
        });
        const isPaid = !!sub &&
            sub.plan !== 'free' &&
            sub.status === 'active' &&
            (!sub.currentPeriodEnd || sub.currentPeriodEnd > new Date());
        const activePlan = isPaid ? sub.plan : null;
        this.redis
            .set(cacheKey, activePlan ?? 'free', 'EX', SUB_CACHE_TTL_SECONDS)
            .catch(() => { });
        return activePlan;
    }
};
exports.SubscriptionService = SubscriptionService;
exports.SubscriptionService = SubscriptionService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        redis_service_1.RedisService])
], SubscriptionService);
//# sourceMappingURL=subscription.service.js.map