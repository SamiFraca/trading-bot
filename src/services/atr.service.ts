import { Injectable } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';

@Injectable()
export class AtrService {

  calculateATR(candles: Candle[], period = 14): number | null {
    if (candles.length < period) {
      return null;
    }

    const trueRanges: number[] = [];

    for (let i = 1; i < candles.length; i++) {
      const currentHigh = candles[i].high;
      const currentLow = candles[i].low;
      const previousClose = candles[i - 1].close;

      const tr = Math.max(
        currentHigh - currentLow,
        Math.abs(currentHigh - previousClose),
        Math.abs(currentLow - previousClose),
      );

      trueRanges.push(tr);
    }

    if (trueRanges.length < period) {
      return null;
    }

    const recentTR = trueRanges.slice(-period);
    const atr = recentTR.reduce((sum, tr) => sum + tr, 0) / period;

    return atr;
  }

  calculateATRArray(candles: Candle[], period = 14): number[] {
    if (candles.length < period + 1) {
      return [];
    }

    const atrValues: number[] = [];
    const trueRanges: number[] = [];

    for (let i = 1; i < candles.length; i++) {
      const currentHigh = candles[i].high;
      const currentLow = candles[i].low;
      const previousClose = candles[i - 1].close;

      const tr = Math.max(
        currentHigh - currentLow,
        Math.abs(currentHigh - previousClose),
        Math.abs(currentLow - previousClose),
      );

      trueRanges.push(tr);

      if (trueRanges.length >= period) {
        const recentTR = trueRanges.slice(-period);
        const atr = recentTR.reduce((sum, tr) => sum + tr, 0) / period;
        atrValues.push(atr);
      }
    }

    return atrValues;
  }

  getLatestATR(candles: Candle[], period = 14): number | null {
    return this.calculateATR(candles, period);
  }
}
