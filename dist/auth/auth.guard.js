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
exports.AuthGuard = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const jwt_util_1 = require("./jwt.util");
let AuthGuard = class AuthGuard {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async canActivate(context) {
        const req = context.switchToHttp().getRequest();
        const authHeader = req.headers.authorization;
        if (authHeader) {
            const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
            const token = (match ? match[1] : authHeader).trim();
            if (token.startsWith(jwt_util_1.API_KEY_PREFIX)) {
                const keyHash = (0, jwt_util_1.hashApiKey)(token);
                const apiKey = await this.prisma.api_keys.findUnique({
                    where: { keyHash },
                    select: { id: true, userId: true },
                });
                if (!apiKey) {
                    throw new common_1.UnauthorizedException('Invalid API key');
                }
                const user = await this.prisma.users.findUnique({
                    where: { id: apiKey.userId },
                    select: { id: true, email: true, name: true },
                });
                if (!user) {
                    throw new common_1.UnauthorizedException('User not found');
                }
                this.prisma.api_keys
                    .update({
                    where: { id: apiKey.id },
                    data: { lastUsedAt: new Date() },
                })
                    .catch(() => { });
                req.user = user;
                return true;
            }
            const payload = (0, jwt_util_1.verifyHs256Jwt)(token);
            if (!payload) {
                throw new common_1.UnauthorizedException('Invalid or expired token');
            }
            req.user = {
                id: payload.sub,
                email: payload.email,
                name: payload.name,
            };
            return true;
        }
        const sessionToken = (0, jwt_util_1.extractCookie)(req.headers.cookie, jwt_util_1.SESSION_COOKIE);
        if (!sessionToken) {
            throw new common_1.UnauthorizedException('Authentication required');
        }
        const payload = (0, jwt_util_1.verifyHs256Jwt)(sessionToken);
        if (!payload) {
            throw new common_1.UnauthorizedException('Invalid or expired session');
        }
        req.user = {
            id: payload.sub,
            email: payload.email,
            name: payload.name,
        };
        return true;
    }
};
exports.AuthGuard = AuthGuard;
exports.AuthGuard = AuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuthGuard);
//# sourceMappingURL=auth.guard.js.map