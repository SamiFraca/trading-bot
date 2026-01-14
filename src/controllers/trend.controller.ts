import { Controller, Delete, Get, Query } from '@nestjs/common';
import { EntrySignalService } from '../services/entry-signal.service';
import { MarketStateService } from '../services/market-state.service';
import { SignalEmitterService } from '../services/signal-emitter.service';
import { TrendDetectorService } from '../services/trend-detector.service';

@Controller('trend')
export class TrendController {
  constructor(
    private readonly trendDetectorService: TrendDetectorService,
    private readonly marketStateService: MarketStateService,
    private readonly entrySignalService: EntrySignalService,
    private readonly signalEmitterService: SignalEmitterService,
  ) {}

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

  @Get('ema-debug')
  getEmaDebugInfo(
    @Query('periods') periods?: string,
    @Query('closedOnly') closedOnly?: string,
  ) {
    const parsedPeriods = periods
      ? periods
          .split(',')
          .map((value) => Number.parseInt(value.trim(), 10))
          .filter((value) => !Number.isNaN(value) && value > 0)
      : undefined;
    const useClosedOnly = closedOnly
      ? closedOnly.toLowerCase() !== 'false'
      : true;

    return this.trendDetectorService.getEmaDebugInfo(
      parsedPeriods,
      useClosedOnly,
    );
  }

  @Get('signals')
  async getSignals() {
    const signals = await this.signalEmitterService.getSignals();
    return { total: signals.length, signals };
  }

  @Get('state')
  getMarketState() {
    return this.marketStateService.getStateInfo();
  }

  @Get('entry-signals')
  async getEntrySignals() {
    const signals = await this.entrySignalService.getEntrySignals();
    return { total: signals.length, signals };
  }

  @Delete('signals')
  async clearSignals() {
    await this.signalEmitterService.clearSignals();
    return { message: 'Trend signals cleared' };
  }

  @Delete('entry-signals')
  async clearEntrySignals() {
    await this.entrySignalService.clearEntrySignals();
    return { message: 'Entry signals cleared' };
  }
}
