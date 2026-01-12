import { Injectable, Logger } from '@nestjs/common';
import type { Candle } from '@interfaces/candle.interface';

@Injectable()
export class CandleBuilderService {
  private readonly logger = new Logger(CandleBuilderService.name);
  private candles: Candle[] = [];
  private readonly MAX_CANDLES = 200;

  addCandle(candle: Candle): void {
    // Check if this is an update to existing candle (same timestamp)
    const existingIndex = this.candles.findIndex(
      (c) => c.timestamp === candle.timestamp,
    );

    if (existingIndex !== -1) {
      // Update existing candle
      this.candles[existingIndex] = candle;
      this.logger.debug(`Updated candle at timestamp ${candle.timestamp}`);
    } else {
      // Add new candle
      this.candles.push(candle);
      this.logger.debug(`Added new candle at timestamp ${candle.timestamp}`);

      // Maintain only last 200 candles
      if (this.candles.length > this.MAX_CANDLES) {
        const removed = this.candles.shift();
        this.logger.debug(
          `Removed oldest candle at timestamp ${removed?.timestamp}`,
        );
      }
    }
  }

  getCandles(): Candle[] {
    return [...this.candles]; // Return copy to prevent external modification
  }

  getLastCandle(): Candle | null {
    return this.candles.length > 0
      ? this.candles[this.candles.length - 1]
      : null;
  }

  getCandleCount(): number {
    return this.candles.length;
  }

  clearCandles(): void {
    this.candles = [];
    this.logger.log('Cleared all candles from memory');
  }

  // Get candles within a time range
  getCandlesByTimeRange(startTime: number, endTime: number): Candle[] {
    return this.candles.filter(
      (candle) => candle.timestamp >= startTime && candle.timestamp <= endTime,
    );
  }

  // Get last N candles
  getLastNCandles(n: number): Candle[] {
    return this.candles.slice(-n);
  }
}
