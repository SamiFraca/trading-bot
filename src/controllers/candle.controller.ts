import { Controller, Get } from '@nestjs/common';
import type { CandleBuilderService } from '@services/candle-builder.service';
import type { Candle } from '@interfaces/candle.interface';

type CandleResponse = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isClosed: boolean;
};

@Controller('candles')
export class CandleController {
  constructor(private readonly candleBuilderService: CandleBuilderService) {}

  @Get()
  getCandles(): { total: number; candles: CandleResponse[] } {
    const candles: Candle[] = this.candleBuilderService.getCandles();
    const candleResponses: CandleResponse[] = candles.map((c) => ({
      time: new Date(c.timestamp).toLocaleString(),
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume,
      isClosed: c.isClosed,
    }));
    return {
      total: candles.length,
      candles: candleResponses,
    };
  }

  @Get('last')
  getLastCandle(): CandleResponse | { message: string } {
    const candle = this.candleBuilderService.getLastCandle();
    if (!candle) {
      return { message: 'No candles available' };
    }

    return {
      time: new Date(candle.timestamp).toISOString(),
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
      volume: candle.volume,
      isClosed: candle.isClosed,
    };
  }

  @Get('count')
  getCandleCount() {
    return { count: this.candleBuilderService.getCandleCount() };
  }
}
