import { Controller, Get, Query } from '@nestjs/common';
import { TrendDetectorService } from '../services/trend-detector.service';

@Controller('trend')
export class TrendController {
  constructor(private readonly trendDetectorService: TrendDetectorService) {}

  @Get()
  getTrend() {
    return this.trendDetectorService.getTrendInfo();
  }

  @Get('detect')
  detectTrend() {
    const trend = this.trendDetectorService.detectTrend();
    return { trend };
  }

  @Get('ema')
  getTrendWithEMA(@Query('period') period: string) {
    const periodNum = parseInt(period, 10);
    if (!period || Number.isNaN(periodNum) || periodNum <= 0) {
      return { error: 'Valid EMA period required (e.g., ?period=50)' };
    }

    return this.trendDetectorService.getTrendWithCustomEMA(periodNum);
  }
}
