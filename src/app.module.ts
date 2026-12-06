import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UrlsController } from './urls/urls.controller';
import { RedisService } from './redis/redis.service';
import { AuthModule } from './auth/auth.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SmsModule } from './sms/sms.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    AnalyticsModule,
    SmsModule,
  ],
  // UrlsController last: its catch-all :code/:prefix routes must not shadow /api routes
  controllers: [AppController, UrlsController],
  providers: [AppService, RedisService],
})
export class AppModule {}
