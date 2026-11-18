import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UrlsController } from './urls/urls.controller';
import { RedisService } from './redis/redis.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  // UrlsController last: its catch-all :code must not shadow other routes
  controllers: [AppController, UrlsController],
  providers: [AppService, RedisService],
})
export class AppModule { }
