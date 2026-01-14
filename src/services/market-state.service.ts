import { Injectable, Logger } from '@nestjs/common';
import { MarketState } from '../enums/market-state.enum';
import { Candle } from '../interfaces/candle.interface';
import { EmaService } from './ema.service';

@Injectable()
export class MarketStateService {
  private readonly logger = new Logger(MarketStateService.name);
  private currentState: MarketState = MarketState.NO_TREND;
  private previousState: MarketState = MarketState.NO_TREND;

  constructor(private readonly emaService: EmaService) {}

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
}
