import { Module } from '@nestjs/common';
import { AppController } from './controllers/app.controller';
import { AppService } from './services/app.service';
import { BinanceService } from './services/binance.service';
import { CandleBuilderService } from './services/candle-builder.service';
import { EmaService } from './services/ema.service';
import { TrendDetectorService } from './services/trend-detector.service';
import { CandleController } from './controllers/candle.controller';
import { TrendController } from './controllers/trend.controller';

@Module({
  imports: [],
  controllers: [AppController, CandleController, TrendController],
  providers: [
    AppService,
    BinanceService,
    CandleBuilderService,
    EmaService,
    TrendDetectorService,
  ],
})
export class AppModule {}
