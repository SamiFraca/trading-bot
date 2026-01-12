import { Module } from '@nestjs/common';
import { AppController } from './controllers/app.controller';
import { CandleController } from './controllers/candle.controller';
import { AppService } from './services/app.service';
import { BinanceService } from './services/binance.service';
import { CandleBuilderService } from './services/candle-builder.servicessdddsddd';

@Module({
  imports: [],
  controllers: [AppController, CandleController],
  providers: [AppService, BinanceService, CandleBuilderService],
})
export class AppModule {}
