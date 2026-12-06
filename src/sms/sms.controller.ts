import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PremiumGuard } from '../auth/premium.guard';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { CreateSmsUrlDto } from './dto/create-sms-url.dto';
import { UpdateSmsUrlDto } from './dto/update-sms-url.dto';
import { SmsService } from './sms.service';

@Controller('api/sms/urls')
@UseGuards(AuthGuard, PremiumGuard)
export class SmsController {
  constructor(private readonly sms: SmsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateSmsUrlDto) {
    return this.sms.create(req.user.id, dto);
  }

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.sms.list(req.user.id);
  }

  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateSmsUrlDto,
  ) {
    return this.sms.update(req.user.id, id, dto);
  }

  @Delete(':id')
  remove(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.sms.remove(req.user.id, id);
  }
}
