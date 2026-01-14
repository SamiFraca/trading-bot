import { Injectable, Logger } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';

export interface SwingHigh {
  price: number;
  timestamp: number;
  candleIndex: number;
}

export interface BreakOfStructure {
  isBreak: boolean;
  swingHigh: SwingHigh | null;
  currentPrice: number;
  breakAmount: number;
}

@Injectable()
export class BreakOfStructureService {
  private readonly logger = new Logger(BreakOfStructureService.name);
  private lastSwingHigh: SwingHigh | null = null;

  detectBreakOfStructure(candles: Candle[]): BreakOfStructure {
    if (candles.length < 3) {
      return {
        isBreak: false,
        swingHigh: null,
        currentPrice: 0,
        breakAmount: 0,
      };
    }

    const currentCandle = candles[candles.length - 1];
    const previousCandle = candles[candles.length - 2];
    const twoBackCandle = candles[candles.length - 3];

    // Find swing high: previous candle high is higher than current and two-back
    const isPreviousSwingHigh =
      previousCandle.high > currentCandle.high &&
      previousCandle.high > twoBackCandle.high;

    if (isPreviousSwingHigh) {
      this.lastSwingHigh = {
        price: previousCandle.high,
        timestamp: previousCandle.timestamp,
        candleIndex: candles.length - 2,
      };
      this.logger.log(
        `📍 New Swing High detected: ${previousCandle.high.toFixed(2)} at index ${candles.length - 2}`,
      );
    }

    // Check if current candle closes above the last swing high
    const isBreak =
      this.lastSwingHigh !== null &&
      currentCandle.close > (this.lastSwingHigh?.price || 0) &&
      currentCandle.isClosed;

    const breakAmount =
      isBreak && this.lastSwingHigh
        ? currentCandle.close - this.lastSwingHigh.price
        : 0;

    if (isBreak && this.lastSwingHigh) {
      this.logger.log(
        `🚀 Break of Structure detected! Price: ${currentCandle.close.toFixed(2)} > Swing High: ${this.lastSwingHigh.price.toFixed(2)}`,
      );
    }

    return {
      isBreak,
      swingHigh: this.lastSwingHigh,
      currentPrice: currentCandle.close,
      breakAmount,
    };
  }

  getLastSwingHigh(): SwingHigh | null {
    return this.lastSwingHigh;
  }

  resetSwingHigh(): void {
    this.lastSwingHigh = null;
    this.logger.log('Swing high reset');
  }
}
