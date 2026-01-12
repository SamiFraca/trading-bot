import { Module } from '@nestjs/common';
import { AppController } from '@controllers/app.controller';
import { AppService } from '@services/app.service';
import { CandleController } from '@controllers/candle.controller';
import { BinanceService } from '@services/binance.service';
import { CandleBuilderService } from '@services/candle-builder.service';
import { EmaService } from '@services/ema.service';
import { TrendModule } from '@modules/trend.module';

@Module({
  imports: [TrendModule],
  controllers: [AppController, CandleController],
  providers: [AppService, BinanceService, CandleBuilderService, EmaService],
})
export class AppModule {}
