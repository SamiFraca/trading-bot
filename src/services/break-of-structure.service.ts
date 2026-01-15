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
  private readonly SWING_LOOKBACK = 10;
  private readonly MIN_SWING_DISTANCE_PERCENT = 0.5;

  detectBreakOfStructure(candles: Candle[]): BreakOfStructure {
    if (candles.length < this.SWING_LOOKBACK) {
      return {
        isBreak: false,
        swingHigh: null,
        currentPrice: 0,
        breakAmount: 0,
      };
    }

    const currentCandle = candles[candles.length - 1];

    // Find swing high: look back 10 candles for the highest point
    // that is higher than surrounding candles (local maximum)
    // Collect all valid swings, then pick the strongest (highest price)
    const validSwings: Array<{
      price: number;
      timestamp: number;
      candleIndex: number;
      distance: number;
    }> = [];

    for (
      let i = candles.length - 2;
      i >= candles.length - this.SWING_LOOKBACK && i > 0;
      i--
    ) {
      const candidateCandle = candles[i];
      const isLocalMaximum = this.isLocalMaximum(candles, i);

      if (isLocalMaximum) {
        // Check minimum swing distance (0.5% of price)
        const minSwingDistance =
          candidateCandle.high * (this.MIN_SWING_DISTANCE_PERCENT / 100);
        const swingDistance = this.lastSwingHigh
          ? Math.abs(candidateCandle.high - this.lastSwingHigh.price)
          : minSwingDistance + 1;

        if (swingDistance >= minSwingDistance) {
          validSwings.push({
            price: candidateCandle.high,
            timestamp: candidateCandle.timestamp,
            candleIndex: i,
            distance: swingDistance,
          });
        }
      }
    }

    // Pick the strongest swing (highest price)
    if (validSwings.length > 0) {
      const strongestSwing = validSwings.reduce((max, swing) =>
        swing.price > max.price ? swing : max,
      );

      this.lastSwingHigh = {
        price: strongestSwing.price,
        timestamp: strongestSwing.timestamp,
        candleIndex: strongestSwing.candleIndex,
      };
      this.logger.log(
        `📍 New Swing High detected: ${strongestSwing.price.toFixed(2)} at index ${strongestSwing.candleIndex} (distance: ${strongestSwing.distance.toFixed(2)}, ${validSwings.length} candidates)`,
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

  private isLocalMaximum(candles: Candle[], index: number): boolean {
    if (index <= 0 || index >= candles.length - 1) {
      return false;
    }

    const candidateHigh = candles[index].high;
    const prevHigh = candles[index - 1].high;
    const nextHigh = candles[index + 1].high;

    return candidateHigh > prevHigh && candidateHigh > nextHigh;
  }
}
