import { Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AlertService } from '../services/alert.service';
import { EntrySignalService } from '../services/entry-signal.service';
import { MarketDataService } from '../services/market-data.service';
import { SignalEmitterService } from '../services/signal-emitter.service';
import { TrendDetectorService } from '../services/trend-detector.service';

export class EntrySignalTestRequestDto {
  @ApiProperty({ example: 92064, required: false })
  entry?: number;

  @ApiProperty({ example: 91250, required: false })
  stop?: number;

  @ApiProperty({ example: 2.1, required: false })
  rr?: number;

  @ApiProperty({ example: 92064, required: false })
  price?: number;

  @ApiProperty({ example: 'LONG', required: false })
  side?: string;
}

export class EntrySignalTestAlertRequestDto {
  @ApiProperty({ example: 92064, required: false })
  entry?: number;

  @ApiProperty({ example: 91250, required: false })
  stop?: number;

  @ApiProperty({ example: 2.1, required: false })
  rr?: number;

  @ApiProperty({ example: 92064, required: false })
  price?: number;
}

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
  @ApiOperation({ summary: 'Get current trend info' })
  @ApiOkResponse({ description: 'Trend info returned.' })
  getTrend() {
    return this.trendDetectorService.getTrendInfo();
  }

  @Get('detect')
  @ApiOperation({ summary: 'Detect current market trend' })
  @ApiOkResponse({ description: 'Trend detected.' })
  detectTrend() {
    const trend = this.trendDetectorService.detectTrend();
    return { trend };
  }

  @Get('ema')
  @ApiOperation({ summary: 'Get trend with custom EMA period' })
  @ApiQuery({ name: 'period', required: true, example: 50 })
  @ApiOkResponse({ description: 'Trend info with custom EMA returned.' })
  getTrendWithEMA(@Query('period') period: string) {
    const periodNum = parseInt(period, 10);
    if (!period || Number.isNaN(periodNum) || periodNum <= 0) {
      return { error: 'Valid EMA period required (e.g., ?period=50)' };
    }

    return this.trendDetectorService.getTrendWithCustomEMA(periodNum);
  }

  @Get('market-overview')
  @ApiOperation({ summary: 'Get market overview' })
  @ApiOkResponse({ description: 'Market overview returned.' })
  getMarketOverview() {
    return this.trendDetectorService.getMarketOverview();
  }

  @Get('ema-debug')
  @ApiOperation({ summary: 'Get EMA debug info' })
  @ApiQuery({ name: 'periods', required: false, example: '20,50,200' })
  @ApiQuery({ name: 'closedOnly', required: false, example: true })
  @ApiOkResponse({ description: 'EMA debug info returned.' })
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
  @ApiOperation({ summary: 'Get trend signals' })
  @ApiOkResponse({ description: 'Trend signals returned.' })
  async getSignals() {
    const signals = await this.signalEmitterService.getSignals();
    return { total: signals.length, signals };
  }

  @Get('state')
  @ApiOperation({ summary: 'Get market state' })
  @ApiOkResponse({ description: 'Market state returned.' })
  getMarketState() {
    return this.marketDataService.getStateInfo();
  }

  @Get('entry-signals')
  @ApiOperation({ summary: 'Get entry signals' })
  @ApiOkResponse({ description: 'Entry signals returned.' })
  async getEntrySignals() {
    const signals = await this.entrySignalService.getEntrySignals();
    return { total: signals.length, signals };
  }

  @Get('entry-signals/stats')
  @ApiOperation({ summary: 'Get entry signal stats' })
  @ApiOkResponse({ description: 'Entry signal stats returned.' })
  getEntrySignalStats() {
    return this.trendDetectorService.getEntrySignalStats();
  }

  @Get('entry-signals/reasons')
  @ApiOperation({ summary: 'Get entry signal rejection reasons' })
  @ApiOkResponse({ description: 'Entry signal rejection reasons returned.' })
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
  @ApiOperation({ summary: 'Create a test entry signal' })
  @ApiBody({ type: EntrySignalTestRequestDto })
  @ApiOkResponse({ description: 'Test entry signal created.' })
  async createTestEntrySignal(
    @Body() body?: EntrySignalTestRequestDto,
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
  @ApiOperation({ summary: 'Send a test entry signal alert' })
  @ApiBody({ type: EntrySignalTestAlertRequestDto })
  @ApiOkResponse({ description: 'Test entry signal alert sent.' })
  async sendTestEntrySignalAlert(
    @Body() body?: EntrySignalTestAlertRequestDto,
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
  @ApiOperation({ summary: 'Clear trend signals' })
  @ApiOkResponse({ description: 'Trend signals cleared.' })
  async clearSignals() {
    await this.signalEmitterService.clearSignals();
    return { message: 'Trend signals cleared' };
  }

  @Delete('entry-signals')
  @ApiOperation({ summary: 'Clear entry signals' })
  @ApiOkResponse({ description: 'Entry signals cleared.' })
  async clearEntrySignals() {
    await this.entrySignalService.clearEntrySignals();
    return { message: 'Entry signals cleared' };
  }
}
