import { CanActivate, ExecutionContext } from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
export declare class PremiumGuard implements CanActivate {
    private readonly subscriptions;
    constructor(subscriptions: SubscriptionService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
