import { Injectable, Logger } from '@nestjs/common';
import { CandleBuilderService } from './candle-builder.service';
import { EmaService } from './ema.service';

export type Trend = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

@Injectable()
export class TrendDetectorService {
  private readonly logger = new Logger(TrendDetectorService.name);
  private readonly EMA_PERIOD = 200;

  constructor(
    private readonly candleBuilderService: CandleBuilderService,
    private readonly emaService: EmaService,
  ) {}

  detectTrend(): Trend {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length < this.EMA_PERIOD) {
      this.logger.warn(
        `Not enough candles for EMA${this.EMA_PERIOD} calculation. Need ${this.EMA_PERIOD}, have ${candles.length}`,
      );
      return 'NEUTRAL';
    }

    const latestCandle = candles[candles.length - 1];
    const ema200 = this.emaService.getLatestEMA(candles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      candles,
      this.EMA_PERIOD,
    );

    if (!ema200 || ema200Values.length < 2) {
      this.logger.warn('Unable to calculate EMA200');
      return 'NEUTRAL';
    }

    const isEMARising = this.emaService.isEMARising(ema200Values);
    const isCloseAboveEMA = latestCandle.close > ema200;

    // Trend detection logic
    if (isCloseAboveEMA && isEMARising) {
      return 'BULLISH';
    } else if (latestCandle.close < ema200 && !isEMARising) {
      return 'BEARISH';
    } else {
      return 'NEUTRAL';
    }
  }

  logTrend(): void {
    const trend = this.detectTrend();

    if (trend !== 'NEUTRAL') {
      this.logger.log(`[BTCUSDT][15m] Trend: ${trend}`);
    }
  }

  getTrendInfo(): {
    trend: Trend;
    ema200: number | null;
    currentPrice: number | null;
    isCloseAboveEMA: boolean;
    isEMARising: boolean;
  } {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length === 0) {
      return {
        trend: 'NEUTRAL',
        ema200: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
      };
    }

    const latestCandle = candles[candles.length - 1];
    const ema200 = this.emaService.getLatestEMA(candles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      candles,
      this.EMA_PERIOD,
    );

    const trend = this.detectTrend();

    return {
      trend,
      ema200,
      currentPrice: latestCandle.close,
      isCloseAboveEMA: ema200 ? latestCandle.close > ema200 : false,
      isEMARising:
        ema200Values.length >= 2
          ? this.emaService.isEMARising(ema200Values)
          : false,
    };
  }
  getTrendWithCustomEMA(emaPeriod: number): {
    trend: Trend;
    ema: number | null;
    currentPrice: number | null;
    isCloseAboveEMA: boolean;
    isEMARising: boolean;
    emaPeriod: number;
  } {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length < emaPeriod) {
      return {
        trend: 'NEUTRAL',
        ema: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    }

    const latestCandle = candles[candles.length - 1];
    const ema = this.emaService.getLatestEMA(candles, emaPeriod);
    const emaValues = this.emaService.calculateEMAArray(candles, emaPeriod);

    if (!ema || emaValues.length < 2) {
      return {
        trend: 'NEUTRAL',
        ema: null,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    }

    const isEMARising = this.emaService.isEMARising(emaValues);
    const isCloseAboveEMA = latestCandle.close > ema;

    // Trend detection logic with custom EMA
    if (isCloseAboveEMA && isEMARising) {
      return {
        trend: 'BULLISH',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: true,
        isEMARising: true,
        emaPeriod,
      };
    } else if (latestCandle.close < ema && !isEMARising) {
      return {
        trend: 'BEARISH',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    } else {
      return {
        trend: 'NEUTRAL',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA,
        isEMARising,
        emaPeriod,
      };
    }
  }
}
