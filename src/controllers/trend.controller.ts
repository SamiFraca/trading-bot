import { Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AlertService } from '../services/alert.service';
import { EntrySignalService } from '../services/entry-signal.service';
import { MarketDataService } from '../services/market-data.service';
import { SignalEmitterService } from '../services/signal-emitter.service';
import { TrendDetectorService } from '../services/trend-detector.service';

@ApiTags('trend')
@Controller('trend')
export class TrendController {
  constructor(
    private readonly trendDetectorService: TrendDetectorService,
    private readonly marketDataService: MarketDataService,
    private readonly entrySignalService: EntrySignalService,
    private readonly signalEmitterService: SignalEmitterService,
    private readonly alertService: AlertService,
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

  @Get('market-overview')
  getMarketOverview() {
    return this.trendDetectorService.getMarketOverview();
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
    return this.marketDataService.getStateInfo();
  }

  @Get('entry-signals')
  async getEntrySignals() {
    const signals = await this.entrySignalService.getEntrySignals();
    return { total: signals.length, signals };
  }

  @Get('entry-signals/stats')
  getEntrySignalStats() {
    return this.trendDetectorService.getEntrySignalStats();
  }

  @Get('entry-signals/reasons')
  getEntrySignalRejectionReasons() {
    const stats = this.trendDetectorService.getEntrySignalStats();
    return {
      totalEvaluations: stats.evaluations,
      totalSignalsEmitted: stats.signalsEmitted,
      rejectionSummary: {
        noLatch: {
          count: stats.rejectionReasons.noLatch.count,
          description: 'BOS latch not active or not ready for entry',
          lastOccurrences: stats.rejectionReasons.noLatch.lastOccurrences,
        },
        latchExpired: {
          count: stats.rejectionReasons.latchExpired.count,
          description: 'BOS latch expired (TTL exceeded)',
          lastOccurrences: stats.rejectionReasons.latchExpired.lastOccurrences,
        },
        dippedBelowSwing: {
          count: stats.rejectionReasons.dippedBelowSwing.count,
          description: 'Price closed back below swing high',
          lastOccurrences:
            stats.rejectionReasons.dippedBelowSwing.lastOccurrences,
        },
        pullbackInvalid: {
          count: stats.rejectionReasons.pullbackInvalid.count,
          description: 'Pullback validation failed',
          lastOccurrences:
            stats.rejectionReasons.pullbackInvalid.lastOccurrences,
        },
        timeWindowOff: {
          count: stats.rejectionReasons.timeWindowOff.count,
          description: 'Outside trading hours',
          lastOccurrences: stats.rejectionReasons.timeWindowOff.lastOccurrences,
        },
      },
    };
  }

  @Post('entry-signals/test')
  async createTestEntrySignal(
    @Body()
    body?: {
      entry?: number;
      stop?: number;
      rr?: number;
      price?: number;
      side?: string;
    },
  ) {
    const entry = body?.entry ?? 92064;
    const stop = body?.stop ?? 91250;
    const rr = body?.rr ?? 2.1;
    const price = body?.price ?? entry;
    const side = body?.side ?? 'LONG';

    const signal = {
      event: 'ENTRY_SIGNAL',
      date: new Date().toUTCString(),
      side,
      entry,
      stop,
      rr,
      price,
    };

    await this.entrySignalService.emitEntrySignal(signal);
    return { message: 'Test entry signal saved', signal };
  }

  @Post('entry-signals/test-alert')
  async sendTestEntrySignalAlert(
    @Body()
    body?: { entry?: number; stop?: number; rr?: number; price?: number },
  ) {
    const entry = body?.entry ?? 92064;
    const stop = body?.stop ?? 91250;
    const rr = body?.rr ?? 2.1;
    const price = body?.price ?? entry;
    const target = price + (entry - stop) * rr;

    await this.alertService.sendEntrySignalAlert(
      entry,
      stop,
      target,
      rr,
      1.23,
      1000,
      'READY',
    );

    return { message: 'Test entry signal alert sent' };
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
