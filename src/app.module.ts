import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UrlsController } from './urls/urls.controller';
import { RedisService } from './redis/redis.service';
import { AnalyticsModule } from './analytics/analytics.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AnalyticsModule],
  // UrlsController last: its catch-all :code/:prefix routes must not shadow /api
  controllers: [AppController, UrlsController],
  providers: [AppService, RedisService],
})
export class AppModule {}
