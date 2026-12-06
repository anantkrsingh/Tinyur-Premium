import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.types';
import { SubscriptionService } from './subscription.service';

@Injectable()
export class PremiumGuard implements CanActivate {
  constructor(private readonly subscriptions: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user?.id) {
      throw new UnauthorizedException('Authentication required');
    }

    const plan = await this.subscriptions.getActivePaidPlan(req.user.id);
    if (!plan) {
      throw new ForbiddenException(
        'An active paid subscription is required for this feature',
      );
    }

    req.user.plan = plan;
    return true;
  }
}
