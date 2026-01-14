import { Candle } from '@interfaces/candle.interface';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CandleRepository } from '../repositories/candle.repository';

@Injectable()
export class CandleBuilderService implements OnModuleInit {
  private readonly logger = new Logger(CandleBuilderService.name);
  private candles: Candle[] = [];
  private readonly MAX_CANDLES = 1500;

  constructor(private readonly candleRepository: CandleRepository) {}

  async onModuleInit() {
    // Wait a moment for BinanceHistoryService to fill gaps first
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await this.loadCandlesFromDatabase();
  }

  private async loadCandlesFromDatabase(): Promise<void> {
    try {
      this.logger.log('Loading candles from database...');
      const dbCandles = await this.candleRepository.getLatestCandles(
        this.MAX_CANDLES,
      );

      // Convert database candles to interface format (store oldest-first)
      this.candles = dbCandles
        .map((dbCandle) => ({
          timestamp: Number(dbCandle.timestamp),
          open: Number(dbCandle.open),
          high: Number(dbCandle.high),
          low: Number(dbCandle.low),
          close: Number(dbCandle.close),
          volume: Number(dbCandle.volume),
          isClosed: dbCandle.isClosed,
          interval: dbCandle.interval || '15m',
          symbol: dbCandle.symbol || 'BTCUSDT',
        }))
        .sort((a, b) => a.timestamp - b.timestamp);

      this.logger.log(`Loaded ${this.candles.length} candles from database`);
    } catch (error) {
      this.logger.error('Failed to load candles from database', error);
    }
  }

  async addCandle(candle: Candle): Promise<void> {
    // Save to database first
    try {
      await this.candleRepository.saveCandle(candle);
    } catch (error) {
      this.logger.error('Failed to save candle to database', error);
    }

    // Update in-memory cache
    const existingIndex = this.candles.findIndex(
      (c) => c.timestamp === candle.timestamp,
    );

    if (existingIndex !== -1) {
      // Update existing candle
      this.candles[existingIndex] = candle;
      // this.logger.debug(`Updated candle at timestamp ${candle.timestamp}`);
    } else {
      // Insert new candle in timestamp order (oldest-first)
      const insertIndex = this.candles.findIndex(
        (c) => c.timestamp > candle.timestamp,
      );

      if (insertIndex === -1) {
        this.candles.push(candle);
      } else {
        this.candles.splice(insertIndex, 0, candle);
      }

      this.logger.debug(`Added new candle at timestamp ${candle.timestamp}`);

      // Maintain only last 200 candles in memory
      if (this.candles.length > this.MAX_CANDLES) {
        const removed = this.candles.shift();
        this.logger.debug(
          `Removed oldest candle from memory at timestamp ${removed?.timestamp}`,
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

  // New method to get total candle count from database
  async getTotalCandleCount(): Promise<number> {
    return this.candleRepository.getCandleCount();
  }

  // New method to clean up old candles from database
  async cleanupOldCandles(): Promise<void> {
    try {
      await this.candleRepository.deleteOldCandles(10000);
      this.logger.log('Cleaned up old candles from database');
    } catch (error) {
      this.logger.error('Failed to cleanup old candles', error);
    }
  }
}
