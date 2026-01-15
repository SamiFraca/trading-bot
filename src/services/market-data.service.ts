import { Injectable, Logger } from '@nestjs/common';
import { MarketState } from '../enums/market-state.enum';
import { Candle } from '../interfaces/candle.interface';
import { BreakOfStructureService } from './break-of-structure.service';
import { CandleBuilderService } from './candle-builder.service';
import { EmaService } from './ema.service';
import { PullbackValidatorService } from './pullback-validator.service';

export type Trend = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

@Injectable()
export class MarketDataService {
  private readonly logger = new Logger(MarketDataService.name);
  private currentState: MarketState = MarketState.NO_TREND;
  private previousState: MarketState = MarketState.NO_TREND;

  constructor(
    private readonly emaService: EmaService,
    private readonly breakOfStructureService: BreakOfStructureService,
    private readonly pullbackValidatorService: PullbackValidatorService,
    private readonly candleBuilderService: CandleBuilderService,
  ) {}

  updateState(candles: Candle[]): MarketState {
    const closedCandles = candles.filter((candle) => candle.isClosed);
    if (closedCandles.length < 200) {
      this.currentState = MarketState.NO_TREND;
      return this.currentState;
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const ema200 = this.emaService.getLatestEMA(closedCandles, 200);
    const ema50 = this.emaService.calculateEMA(closedCandles, 50);
    const ema20 = this.emaService.calculateEMA(closedCandles, 20);

    if (!ema200 || !ema50 || !ema20) {
      this.currentState = MarketState.NO_TREND;
      return this.currentState;
    }

    const price = latestCandle.close;
    const isAboveEMA200 = price > ema200;
    const isTouchingEMA20_50 = price >= ema20 && price <= ema50;

    // State machine logic
    switch (this.currentState) {
      case MarketState.NO_TREND:
        // Transition to TREND_UP when price breaks above EMA200
        if (isAboveEMA200) {
          this.currentState = MarketState.TREND_UP;
          this.logStateChange();
        }
        break;

      case MarketState.TREND_UP:
        // Stay in TREND_UP as long as price is above EMA200
        if (!isAboveEMA200) {
          // Price dropped below EMA200, enter PULLBACK
          this.currentState = MarketState.PULLBACK;
          this.logStateChange();
        }
        break;

      case MarketState.PULLBACK:
        // In pullback, waiting for price to touch EMA20-50 zone
        if (isTouchingEMA20_50) {
          // Price touched pullback zone, ready for breakout
          this.currentState = MarketState.READY;
          this.logStateChange();
        } else if (isAboveEMA200) {
          // Price recovered above EMA200 without touching pullback zone
          this.currentState = MarketState.TREND_UP;
          this.logStateChange();
        }
        break;

      case MarketState.READY:
        // Waiting for breakout confirmation
        if (isAboveEMA200) {
          // Breakout confirmed, back to TREND_UP
          this.currentState = MarketState.TREND_UP;
          this.logStateChange();
        } else if (!isTouchingEMA20_50) {
          // Price moved away from pullback zone without breakout
          this.currentState = MarketState.PULLBACK;
          this.logStateChange();
        }
        break;
    }

    return this.currentState;
  }

  getCurrentState(): MarketState {
    return this.currentState;
  }

  getPreviousState(): MarketState {
    return this.previousState;
  }

  hasStateChanged(): boolean {
    return this.currentState !== this.previousState;
  }

  private logStateChange(): void {
    this.logger.log(
      `📊 Market State: ${this.previousState} → ${this.currentState}`,
    );
    this.previousState = this.currentState;
  }

  getStateInfo(): {
    currentState: MarketState;
    previousState: MarketState;
    hasChanged: boolean;
  } {
    return {
      currentState: this.currentState,
      previousState: this.previousState,
      hasChanged: this.hasStateChanged(),
    };
  }

  getMarketOverview(
    detectTrendFn: () => Trend,
    bosLatchInfo?: {
      isActive: boolean;
      candlesSinceBos: number | null;
      isReadyForEntry: boolean;
    },
  ): {
    timestamp: string;
    lastClosedCandle: {
      close: number;
      high: number;
      low: number;
      timestamp: number;
      date: string;
    } | null;
    emas: {
      ema20: number | null;
      ema50: number | null;
      ema200: number | null;
    };
    lastSwingHigh: {
      price: number;
      timestamp: number;
      date: string;
      candleIndex: number;
    } | null;
    trend: Trend;
    validations: {
      pullback: {
        isValid: boolean;
        isTouchingEMA20or50: boolean;
        isAboveEMA50: boolean;
        isAboveEMA200: boolean;
      };
      bos: {
        isBreak: boolean;
        breakAmount: number;
      };
      bosLatch: {
        isActive: boolean;
        candlesSinceBos: number | null;
        isReadyForEntry: boolean;
      };
      entryReady: boolean;
    };
  } {
    const candles = this.candleBuilderService.getCandles();
    const closedCandles = candles.filter((candle) => candle.isClosed);

    if (closedCandles.length === 0) {
      return {
        timestamp: new Date().toUTCString(),
        lastClosedCandle: null,
        emas: {
          ema20: null,
          ema50: null,
          ema200: null,
        },
        lastSwingHigh: null,
        trend: 'NEUTRAL',
        validations: {
          pullback: {
            isValid: false,
            isTouchingEMA20or50: false,
            isAboveEMA50: false,
            isAboveEMA200: false,
          },
          bos: {
            isBreak: false,
            breakAmount: 0,
          },
          bosLatch: {
            isActive: false,
            candlesSinceBos: null,
            isReadyForEntry: false,
          },
          entryReady: false,
        },
      };
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const ema20 = this.emaService.calculateEMA(closedCandles, 20);
    const ema50 = this.emaService.calculateEMA(closedCandles, 50);
    const ema200 = this.emaService.calculateEMA(closedCandles, 200);
    const swingHigh = this.breakOfStructureService.getLastSwingHigh();
    const trend = detectTrendFn();

    // Get validations
    const pullbackValidation =
      this.pullbackValidatorService.validatePullback(closedCandles);
    const bosDetection =
      this.breakOfStructureService.detectBreakOfStructure(closedCandles);

    const latchInfo = bosLatchInfo || {
      isActive: false,
      candlesSinceBos: null,
      isReadyForEntry: false,
    };

    const entryReady = latchInfo.isReadyForEntry && pullbackValidation.isValid;

    return {
      timestamp: new Date().toUTCString(),
      lastClosedCandle: {
        close: latestCandle.close,
        high: latestCandle.high,
        low: latestCandle.low,
        timestamp: latestCandle.timestamp,
        date: new Date(latestCandle.timestamp).toUTCString(),
      },
      emas: {
        ema20: ema20 ? parseFloat(ema20.toFixed(2)) : null,
        ema50: ema50 ? parseFloat(ema50.toFixed(2)) : null,
        ema200: ema200 ? parseFloat(ema200.toFixed(2)) : null,
      },
      lastSwingHigh: swingHigh
        ? {
            price: parseFloat(swingHigh.price.toFixed(2)),
            timestamp: swingHigh.timestamp,
            date: new Date(swingHigh.timestamp).toUTCString(),
            candleIndex: swingHigh.candleIndex,
          }
        : null,
      trend,
      validations: {
        pullback: {
          isValid: pullbackValidation.isValid,
          isTouchingEMA20or50: pullbackValidation.isTouchingEMA20or50,
          isAboveEMA50: pullbackValidation.isAboveEMA50,
          isAboveEMA200: pullbackValidation.isAboveEMA200,
        },
        bos: {
          isBreak: bosDetection.isBreak,
          breakAmount: parseFloat(bosDetection.breakAmount.toFixed(2)),
        },
        bosLatch: latchInfo,
        entryReady,
      },
    };
  }
}
