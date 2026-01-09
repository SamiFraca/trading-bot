import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { BinanceService } from './binance.service';
import { CandleBuilderService } from './candle-builder.service';
import { CandleController } from './candle.controller';

@Module({
  imports: [],
  controllers: [AppController, CandleController],
  providers: [AppService, BinanceService, CandleBuilderService],
})
export class AppModule {}
