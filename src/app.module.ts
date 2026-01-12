import { Module } from '@nestjs/common';
import { AppController } from './controllers/app.controller';
import { CandleController } from './controllers/candle.controller';
import { AppService } from './services/app.service';
import { BinanceService } from './services/binance.service';
import { CandleBuilderService } from './services/candle-builder.service';
import { EmaService } from './services/ema.service';

@Module({
  imports: [],
  controllers: [AppController, CandleController],
  providers: [AppService, BinanceService, CandleBuilderService, EmaService],
})
export class AppModule {}
