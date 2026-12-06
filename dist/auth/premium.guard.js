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
exports.PremiumGuard = void 0;
const common_1 = require("@nestjs/common");
const subscription_service_1 = require("./subscription.service");
let PremiumGuard = class PremiumGuard {
    subscriptions;
    constructor(subscriptions) {
        this.subscriptions = subscriptions;
    }
    async canActivate(context) {
        const req = context.switchToHttp().getRequest();
        if (!req.user?.id) {
            throw new common_1.UnauthorizedException('Authentication required');
        }
        const plan = await this.subscriptions.getActivePaidPlan(req.user.id);
        if (!plan) {
            throw new common_1.ForbiddenException('An active paid subscription is required for this feature');
        }
        req.user.plan = plan;
        return true;
    }
};
exports.PremiumGuard = PremiumGuard;
exports.PremiumGuard = PremiumGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [subscription_service_1.SubscriptionService])
], PremiumGuard);
//# sourceMappingURL=premium.guard.js.map