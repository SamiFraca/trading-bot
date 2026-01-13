import { Injectable } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';

export interface SwingPoint {
  price: number;
  timestamp: string; // Changed from Date to string for locale format
  type: 'HIGH' | 'LOW';
  candleIndex: number;
}

@Injectable()
export class SwingDetectionService {
  /**
   * Detect swing highs and lows using fractal logic
   * Swing High = high > highs of last 2 candles AND next 2 candles
   * Swing Low = low < lows of last 2 candles AND next 2 candles
   */
  detectSwingPoints(candles: Candle[]): SwingPoint[] {
    const swingPoints: SwingPoint[] = [];

    if (candles.length < 5) {
      return swingPoints; // Need at least 5 candles for fractal detection (2 before, current, 2 after)
    }

    // Sort candles by timestamp descending (newest first) for swing detection
    const sortedCandles = [...candles].sort(
      (a, b) => b.timestamp - a.timestamp,
    );

    for (let i = 2; i < sortedCandles.length - 2; i++) {
      const currentCandle = sortedCandles[i];
      //   console.log('Full candle object:', currentCandle); // Debug: See the entire candle object
      const prev1 = sortedCandles[i - 1];
      const prev2 = sortedCandles[i - 2];
      const next1 = sortedCandles[i + 1];
      const next2 = sortedCandles[i + 2];
      const ts = new Date(Number(currentCandle.timestamp)).toLocaleString();
      // Check for Swing High
      if (this.isSwingHigh(currentCandle, prev1, prev2, next1, next2)) {
        swingPoints.push({
          price: currentCandle.high,
          timestamp: ts,
          type: 'HIGH',
          candleIndex: i, // Use the actual index in the sorted array
        });
      }

      // Check for Swing Low
      if (this.isSwingLow(currentCandle, prev1, prev2, next1, next2)) {
        swingPoints.push({
          price: currentCandle.low,
          timestamp: ts,
          type: 'LOW',
          candleIndex: i, // Use the actual index in the sorted array
        });
      }
    }

    return swingPoints;
  }

  /**
   * Check if current candle is a swing high
   */
  private isSwingHigh(
    current: Candle,
    prev1: Candle,
    prev2: Candle,
    next1: Candle,
    next2: Candle,
  ): boolean {
    return (
      current.high > prev1.high &&
      current.high > prev2.high &&
      current.high > next1.high &&
      current.high > next2.high
    );
  }

  /**
   * Check if current candle is a swing low
   */
  private isSwingLow(
    current: Candle,
    prev1: Candle,
    prev2: Candle,
    next1: Candle,
    next2: Candle,
  ): boolean {
    return (
      current.low < prev1.low &&
      current.low < prev2.low &&
      current.low < next1.low &&
      current.low < next2.low
    );
  }

  /**
   * Get the most recent swing points (last N points)
   */
  getRecentSwingPoints(
    swingPoints: SwingPoint[],
    count: number = 10,
  ): SwingPoint[] {
    return swingPoints.slice(-count);
  }

  /**
   * Get the most recent swing high
   */
  getLastSwingHigh(swingPoints: SwingPoint[]): SwingPoint | null {
    const highs = swingPoints.filter((point) => point.type === 'HIGH');
    return highs.length > 0 ? highs[highs.length - 1] : null;
  }

  /**
   * Get the most recent swing low
   */
  getLastSwingLow(swingPoints: SwingPoint[]): SwingPoint | null {
    const lows = swingPoints.filter((point) => point.type === 'LOW');
    return lows.length > 0 ? lows[lows.length - 1] : null;
  }

  /**
   * Check if price is above the most recent swing high
   */
  isPriceAboveLastSwingHigh(price: number, swingPoints: SwingPoint[]): boolean {
    const lastHigh = this.getLastSwingHigh(swingPoints);
    return lastHigh ? price > lastHigh.price : false;
  }

  /**
   * Check if price is below the most recent swing low
   */
  isPriceBelowLastSwingLow(price: number, swingPoints: SwingPoint[]): boolean {
    const lastLow = this.getLastSwingLow(swingPoints);
    return lastLow ? price < lastLow.price : false;
  }

  /**
   * Get swing points within a price range
   */
  getSwingPointsInPriceRange(
    swingPoints: SwingPoint[],
    minPrice: number,
    maxPrice: number,
  ): SwingPoint[] {
    return swingPoints.filter(
      (point) => point.price >= minPrice && point.price <= maxPrice,
    );
  }

  /**
   * Calculate the distance between price and nearest swing point
   */
  getDistanceToNearestSwingPoint(
    price: number,
    swingPoints: SwingPoint[],
  ): { distance: number; point: SwingPoint | null } {
    if (swingPoints.length === 0) {
      return { distance: 0, point: null };
    }

    let nearestPoint = swingPoints[0];
    let minDistance = Math.abs(price - nearestPoint.price);

    for (const point of swingPoints) {
      const distance = Math.abs(price - point.price);
      if (distance < minDistance) {
        minDistance = distance;
        nearestPoint = point;
      }
    }

    return { distance: minDistance, point: nearestPoint };
  }
}
