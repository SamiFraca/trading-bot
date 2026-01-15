import { Injectable, Logger } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';
import { CandleRepository } from '../repositories/candle.repository';

@Injectable()
export class BinanceHistoryService {
  private readonly logger = new Logger(BinanceHistoryService.name);
  private readonly BINANCE_API =  'https://testnet.binancefuture.com/fapi/v1/klines';
  private readonly SYMBOL = 'BTCUSDT';
  private readonly INTERVAL = '15m';

  constructor(private readonly candleRepository: CandleRepository) {}

  async fetchHistoricalCandles(limit: number = 1500): Promise<Candle[]> {
    try {
      this.logger.log(
        `Fetching last ${limit} historical candles from Binance...`,
      );

      const response = await fetch(
        `${this.BINANCE_API}?symbol=${this.SYMBOL}&interval=${this.INTERVAL}&limit=${limit}`,
      );

      if (!response.ok) {
        throw new Error(`Binance API error: ${response.statusText}`);
      }

      const data = await response.json();

      const candles: Candle[] = data.map((kline: unknown[]) => ({
        timestamp: kline[0] as number,
        open: parseFloat(kline[1] as unknown as string),
        high: parseFloat(kline[2] as unknown as string),
        low: parseFloat(kline[3] as unknown as string),
        close: parseFloat(kline[4] as unknown as string),
        // change to kline[7] when using real data (prod 'https://fapi.binance.com/fapi/v1/klines' )
        volume: parseFloat(kline[5] as unknown as string),
        isClosed: true,
        interval: this.INTERVAL,
        symbol: this.SYMBOL,
      }));

      this.logger.log(`Fetched ${candles.length} historical candles`);
      return candles;
    } catch (error) {
      this.logger.error('Failed to fetch historical candles:', error);
      return [];
    }
  }

  async fillGaps(): Promise<void> {
    try {
      // Fetch historical candles
      const historicalCandles = await this.fetchHistoricalCandles(1500);

      if (historicalCandles.length === 0) {
        this.logger.warn('No historical candles fetched, skipping gap fill');
        return;
      }

      // Get existing candles from database
      const existingCandles =
        await this.candleRepository.getLatestCandles(1500);
      const existingTimestamps = new Set(
        existingCandles.map((c) => c.timestamp),
      );

      // Find candles that are missing
      const missingCandles = historicalCandles.filter(
        (c) => !existingTimestamps.has(c.timestamp),
      );

      if (missingCandles.length === 0) {
        this.logger.log('No gaps detected, database is up to date');
        return;
      }

      // Save missing candles
      this.logger.log(`Filling ${missingCandles.length} missing candles...`);
      for (const candle of missingCandles) {
        await this.candleRepository.saveCandle(candle);
      }

      this.logger.log(
        `✅ Successfully filled ${missingCandles.length} missing candles`,
      );
    } catch (error) {
      this.logger.error('Error filling gaps:', error);
    }
  }
}
