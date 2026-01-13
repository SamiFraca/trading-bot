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

  // Calculate EMA values array for trend analysis
  calculateEMAArray(candles: Candle[], period: number): number[] {
    if (candles.length < period) {
      return [];
    }

    const emaValues: number[] = [];
    const multiplier = 2 / (period + 1);
    const closePrices = candles.map((c) => c.close);

    // Calculate SMA for the first EMA value
    let ema = 0;
    for (let i = 0; i < period; i++) {
      ema += closePrices[i];
    }
    ema /= period;
    emaValues.push(ema);

    // Calculate EMA for remaining candles
    for (let i = period; i < closePrices.length; i++) {
      ema = closePrices[i] * multiplier + ema * (1 - multiplier);
      emaValues.push(ema);
    }

    return emaValues;
  }

  // Check if EMA is rising (current > previous)
  isEMARising(emaValues: number[]): boolean {
    if (emaValues.length < 2) return false;

    const current = emaValues[emaValues.length - 1];
    const previous = emaValues[emaValues.length - 2];

    return current > previous;
  }

  // Get latest EMA value
  getLatestEMA(candles: Candle[], period: number): number | null {
    const emaValues = this.calculateEMAArray(candles, period);
    return emaValues.length > 0 ? emaValues[emaValues.length - 1] : null;
  }
}
