import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RedisService } from '../redis/redis.service';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';

@Module({
  imports: [AuthModule],
  controllers: [SmsController],
  providers: [SmsService, RedisService],
})
export class SmsModule {}
