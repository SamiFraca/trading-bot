import { Injectable } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';
import { EmaService } from './ema.service';

export interface PullbackValidation {
  isTouchingEMA20or50: boolean;
  isAboveEMA50: boolean;
  isAboveEMA200: boolean;
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  isValid: boolean;
}

@Injectable()
export class PullbackValidatorService {
  constructor(private readonly emaService: EmaService) {}

  validatePullback(candles: Candle[]): PullbackValidation {
    const closedCandles = candles.filter((candle) => candle.isClosed);
    if (closedCandles.length < 200) {
      return {
        isTouchingEMA20or50: false,
        isAboveEMA50: false,
        isAboveEMA200: false,
        ema20: null,
        ema50: null,
        ema200: null,
        isValid: false,
      };
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const price = latestCandle.close;

    const ema20 = this.emaService.calculateEMA(closedCandles, 20);
    const ema50 = this.emaService.calculateEMA(closedCandles, 50);
    const ema200 = this.emaService.calculateEMA(closedCandles, 200);

    if (!ema20 || !ema50 || !ema200) {
      return {
        isTouchingEMA20or50: false,
        isAboveEMA50: false,
        isAboveEMA200: false,
        ema20,
        ema50,
        ema200,
        isValid: false,
      };
    }

    // Rule 1: Price touches EMA20-EMA50 zone
    const lowerEma = Math.min(ema20, ema50);
    const upperEma = Math.max(ema20, ema50);
    const isTouchingEMA20or50 = price >= lowerEma && price <= upperEma;

    // Rule 2: No close below EMA50
    const isAboveEMA50 = price > ema50;

    // Rule 3: No close below EMA200
    const isAboveEMA200 = price > ema200;

    // Pullback is valid when:
    // - Price touches EMA20-50 zone AND
    // - Price is above EMA50 AND
    // - Price is above EMA200
    const isValid = isTouchingEMA20or50 && isAboveEMA50 && isAboveEMA200;

    // this.logger.log(
    //   `Pullback Check | Touch: ${isTouchingEMA20or50} | Above50: ${isAboveEMA50} | Above200: ${isAboveEMA200} | Valid: ${isValid}`,
    // );

    return {
      isTouchingEMA20or50,
      isAboveEMA50,
      isAboveEMA200,
      ema20,
      ema50,
      ema200,
      isValid,
    };
  }
}
