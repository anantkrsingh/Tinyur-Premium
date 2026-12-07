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
exports.SmsService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const redis_service_1 = require("../redis/redis.service");
const RESERVED_PREFIXES = new Set([
    'api',
    'health',
    'admin',
    'static',
    '_next',
    'favicon.ico',
    'robots.txt',
    'sitemap.xml',
]);
const CODE_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function generateShortCode(length = 5) {
    const bytes = (0, node_crypto_1.randomBytes)(length);
    let out = '';
    for (let i = 0; i < length; i++) {
        out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    return out;
}
let SmsService = class SmsService {
    prisma;
    redis;
    constructor(prisma, redis) {
        this.prisma = prisma;
        this.redis = redis;
    }
    normalizePrefix(raw) {
        const normalized = raw.trim().toLowerCase();
        if (RESERVED_PREFIXES.has(normalized)) {
            throw new common_1.BadRequestException(`Prefix "${normalized}" is reserved`);
        }
        return normalized;
    }
    async invalidateCache(prefix, shortCode, customAlias) {
        if (!prefix)
            return;
        const keys = [`url:${prefix}:${shortCode}`];
        if (customAlias) {
            keys.push(`url:${prefix}:${customAlias}`);
        }
        await this.redis.del(...keys).catch(() => { });
    }
    async resolveDomainHostname(userId, domainId) {
        if (!domainId)
            return null;
        if (!/^[a-f\d]{24}$/i.test(domainId)) {
            throw new common_1.BadRequestException("That domain isn't available.");
        }
        const domain = await this.prisma.domains.findFirst({
            where: { id: domainId, userId, verified: true, active: true },
            select: { id: true, hostname: true },
        });
        if (!domain) {
            throw new common_1.BadRequestException("That domain isn't available.");
        }
        return domain;
    }
    formatUrl(u, domainHostname = null) {
        const code = u.customAlias || u.shortCode;
        return {
            id: u.id,
            prefix: u.prefix,
            shortCode: u.shortCode,
            customAlias: u.customAlias,
            domainId: u.domainId,
            domainHostname,
            path: u.prefix ? `/${u.prefix}/${code}` : `/${code}`,
            originalUrl: u.originalUrl,
            clicks: Number(u.clicks),
            createdAt: u.createdAt,
            updatedAt: u.updatedAt,
        };
    }
    async create(userId, dto) {
        const prefix = this.normalizePrefix(dto.prefix);
        const domain = await this.resolveDomainHostname(userId, dto.domainId);
        if (dto.customAlias) {
            const existingAlias = await this.prisma.urls.findFirst({
                where: {
                    prefix,
                    OR: [
                        { customAlias: dto.customAlias },
                        { shortCode: dto.customAlias },
                    ],
                },
                select: { id: true },
            });
            if (existingAlias) {
                throw new common_1.ConflictException(`Alias "${dto.customAlias}" is already in use under prefix "${prefix}"`);
            }
        }
        let shortCode = '';
        for (let attempt = 0; attempt < 5; attempt++) {
            const candidate = generateShortCode(5);
            const exists = await this.prisma.urls.findUnique({
                where: { shortCode: candidate },
                select: { id: true },
            });
            if (!exists) {
                shortCode = candidate;
                break;
            }
        }
        if (!shortCode) {
            throw new common_1.ConflictException('Could not generate unique short code');
        }
        const created = await this.prisma.urls.create({
            data: {
                originalUrl: dto.originalUrl,
                prefix,
                shortCode,
                customAlias: dto.customAlias ?? null,
                domainId: domain?.id ?? null,
                userId,
            },
        });
        return this.formatUrl(created, domain?.hostname ?? null);
    }
    async list(userId) {
        const [urls, domains] = await Promise.all([
            this.prisma.urls.findMany({
                where: {
                    userId,
                    prefix: { not: null },
                },
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.domains.findMany({
                where: { userId },
                select: { id: true, hostname: true },
            }),
        ]);
        const domainMap = new Map(domains.map((d) => [d.id, d.hostname]));
        return urls.map((u) => this.formatUrl(u, u.domainId ? (domainMap.get(u.domainId) ?? null) : null));
    }
    async update(userId, id, dto) {
        if (!/^[a-f\d]{24}$/i.test(id)) {
            throw new common_1.NotFoundException('SMS URL not found');
        }
        const existing = await this.prisma.urls.findFirst({
            where: { id, userId, prefix: { not: null } },
        });
        if (!existing) {
            throw new common_1.NotFoundException('SMS URL not found');
        }
        const nextPrefix = dto.prefix
            ? this.normalizePrefix(dto.prefix)
            : existing.prefix;
        const nextAlias = dto.customAlias !== undefined ? dto.customAlias : existing.customAlias;
        if (nextAlias && (dto.prefix || dto.customAlias !== undefined)) {
            const collision = await this.prisma.urls.findFirst({
                where: {
                    id: { not: existing.id },
                    prefix: nextPrefix,
                    OR: [{ customAlias: nextAlias }, { shortCode: nextAlias }],
                },
                select: { id: true },
            });
            if (collision) {
                throw new common_1.ConflictException(`Alias "${nextAlias}" is already in use under prefix "${nextPrefix}"`);
            }
        }
        const nextDomainId = dto.domainId !== undefined ? dto.domainId || null : existing.domainId;
        const domain = await this.resolveDomainHostname(userId, nextDomainId);
        const updated = await this.prisma.urls.update({
            where: { id: existing.id },
            data: {
                originalUrl: dto.originalUrl ?? existing.originalUrl,
                prefix: nextPrefix,
                customAlias: nextAlias,
                domainId: domain?.id ?? null,
            },
        });
        await this.invalidateCache(existing.prefix, existing.shortCode, existing.customAlias);
        await this.invalidateCache(updated.prefix, updated.shortCode, updated.customAlias);
        return this.formatUrl(updated, domain?.hostname ?? null);
    }
    async remove(userId, id) {
        if (!/^[a-f\d]{24}$/i.test(id)) {
            throw new common_1.NotFoundException('SMS URL not found');
        }
        const existing = await this.prisma.urls.findFirst({
            where: { id, userId, prefix: { not: null } },
        });
        if (!existing) {
            throw new common_1.NotFoundException('SMS URL not found');
        }
        await this.prisma.urls.delete({ where: { id: existing.id } });
        await this.invalidateCache(existing.prefix, existing.shortCode, existing.customAlias);
        return { deleted: true, id: existing.id };
    }
};
exports.SmsService = SmsService;
exports.SmsService = SmsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        redis_service_1.RedisService])
], SmsService);
//# sourceMappingURL=sms.service.js.map