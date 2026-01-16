import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import type { AlertConfig } from '../services/alert.service';
import { AlertService } from '../services/alert.service';

class AlertConfigUpdateDto implements Partial<AlertConfig> {
  @ApiProperty({ example: true, required: false })
  consoleEnabled?: boolean;

  @ApiProperty({ example: false, required: false })
  discordEnabled?: boolean;

  @ApiProperty({ example: 'your_bot_token', required: false })
  discordBotToken?: string;

  @ApiProperty({ example: '1234567890', required: false })
  discordUserId?: string;

  @ApiProperty({
    example: 'https://discord.com/api/webhooks/...',
    required: false,
  })
  discordWebhookUrl?: string;
}

@ApiTags('alert')
@Controller('alert')
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get('config')
  @ApiOperation({ summary: 'Get alert configuration' })
  @ApiOkResponse({ description: 'Alert configuration returned.' })
  getConfig(): AlertConfig {
    return this.alertService.getConfig();
  }

  @Post('config')
  @ApiOperation({ summary: 'Update alert configuration' })
  @ApiBody({ type: AlertConfigUpdateDto })
  @ApiOkResponse({ description: 'Alert configuration updated.' })
  updateConfig(@Body() updates: AlertConfigUpdateDto): AlertConfig {
    return this.alertService.setConfig(updates);
  }

  @Post('test')
  @ApiOperation({ summary: 'Send a test alert' })
  @ApiOkResponse({ description: 'Test alert triggered.' })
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
