import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AlertConfig } from '../services/alert.service';
import { AlertService } from '../services/alert.service';

@ApiTags('alert')
@Controller('alert')
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get('config')
  getConfig(): AlertConfig {
    return this.alertService.getConfig();
  }

  @Post('config')
  updateConfig(@Body() updates: Partial<AlertConfig>): AlertConfig {
    return this.alertService.setConfig(updates);
  }

  @Post('test')
  async sendTestAlert() {
    await this.alertService.sendEntrySignalAlert(
      92064,
      91250,
      93773,
      2.1,
      1.23,
      1000,
      'READY',
    );
    return { message: 'Test alert sent' };
  }
}
