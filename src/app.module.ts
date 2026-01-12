import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './controllers/app.controller';
import { AppService } from './services/app.service';
import { BinanceService } from './services/binance.service';
import { CandleBuilderService } from './services/candle-builder.service';
import { EmaService } from './services/ema.service';
import { TrendDetectorService } from './services/trend-detector.service';
import { CandleController } from './controllers/candle.controller';
import { TrendController } from './controllers/trend.controller';
import { CandleRepository } from './repositories/candle.repository';
import { Candle } from './entities/candle.entity';
import { databaseConfig } from './config/database.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    TypeOrmModule.forFeature([Candle]),
  ],
  controllers: [AppController, CandleController, TrendController],
  providers: [
    AppService,
    BinanceService,
    CandleBuilderService,
    EmaService,
    TrendDetectorService,
    CandleRepository,
  ],
})
export class AppModule {}
