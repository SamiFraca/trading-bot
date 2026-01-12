import { Injectable } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';

@Injectable()
export class EmaService {
  calculateEMA(candles: Candle[], period: number): number | null {
    if (candles.length < period) {
      return null;
    }

    const closePrices = candles.map((c) => c.close);

    // Calculate SMA for the first period
    let sma = 0;
    for (let i = 0; i < period; i++) {
      sma += closePrices[i];
    }
    sma /= period;

    // Calculate multiplier
    const multiplier = 2 / (period + 1);

    // Calculate EMA starting from the second period
    let ema = sma;
    for (let i = period; i < closePrices.length; i++) {
      ema = closePrices[i] * multiplier + ema * (1 - multiplier);
    }

    return ema;
  }

  calculateMultipleEMAs(
    candles: Candle[],
    periods: number[],
  ): Record<string, number | null> {
    const result: Record<string, number | null> = {};

    for (const period of periods) {
      result[`ema${period}`] = this.calculateEMA(candles, period);
    }

    return result;
  }
}
