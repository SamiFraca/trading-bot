import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CandleBuilderService } from '@services/candle-builder.service';

type CandleResponse = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isClosed: boolean;
};

@ApiTags('candles')
@Controller('candles')
export class CandleController {
  constructor(private readonly candleBuilderService: CandleBuilderService) {}

  @Get()
  getCandles(): { total: number; candles: CandleResponse[] } {
    const candles = this.candleBuilderService.getCandles();
    const candleResponses: CandleResponse[] = [...candles]
      .reverse()
      .map((c) => ({
        time: new Date(c.timestamp).toUTCString(),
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
      time: new Date(candle.timestamp).toUTCString(),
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
