import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PremiumGuard } from '../auth/premium.guard';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { AnalyticsService } from './analytics.service';

@Controller('api/analytics')
@UseGuards(AuthGuard, PremiumGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  getOverview(
    @Req() req: AuthenticatedRequest,
    @Query('days') days?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const parsedDays = days ? Number.parseInt(days, 10) : 30;
    return this.analytics.getOverview(
      req.user.id,
      Number.isFinite(parsedDays) ? parsedDays : 30,
      from,
      to,
    );
  }

  @Get('urls/:id')
  getUrlAnalytics(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Query('days') days?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const parsedDays = days ? Number.parseInt(days, 10) : 30;
    return this.analytics.getUrlAnalytics(
      req.user.id,
      id,
      Number.isFinite(parsedDays) ? parsedDays : 30,
      from,
      to,
    );
  }
}
