import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { CandleBuilderService } from '@services/candle-builder.service';

class CandleResponse {
  @ApiProperty({ example: 'Fri, 16 Jan 2026 10:00:00 GMT' })
  time: string;

  @ApiProperty({ example: 92064 })
  open: number;

  @ApiProperty({ example: 92120 })
  high: number;

  @ApiProperty({ example: 91800 })
  low: number;

  @ApiProperty({ example: 91950 })
  close: number;

  @ApiProperty({ example: 123.45 })
  volume: number;

  @ApiProperty({ example: true })
  isClosed: boolean;
}

@ApiTags('candles')
@Controller('candles')
export class CandleController {
  constructor(private readonly candleBuilderService: CandleBuilderService) {}

  @Get()
  @ApiOperation({ summary: 'Get recent candles' })
  @ApiOkResponse({ description: 'Candle list returned.' })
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
  @ApiOperation({ summary: 'Get latest candle' })
  @ApiOkResponse({ description: 'Latest candle returned.' })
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
  @ApiOperation({ summary: 'Get candle count' })
  @ApiOkResponse({ description: 'Candle count returned.' })
  getCandleCount() {
    return { count: this.candleBuilderService.getCandleCount() };
  }
}
