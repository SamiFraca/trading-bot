import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // Import ConfigModule
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './config/database.config';
import { AlertController } from './controllers/alert.controller';
import { AppController } from './controllers/app.controller';
import { CandleController } from './controllers/candle.controller';
import { JournalController } from './controllers/journal.controller';
import { RiskController } from './controllers/risk.controller';
import { SwingController } from './controllers/swing.controller';
import { TrendController } from './controllers/trend.controller';
import { Candle } from './entities/candle.entity';
import { CandleRepository } from './repositories/candle.repository';
import { AlertService } from './services/alert.service';
import { AppService } from './services/app.service';
import { AtrService } from './services/atr.service';
import { BinanceService } from './services/binance.service';
import { BinanceHistoryService } from './services/binance-history.service';
import { BreakOfStructureService } from './services/break-of-structure.service';
import { CandleBuilderService } from './services/candle-builder.service';
import { EmaService } from './services/ema.service';
import { EntrySignalService } from './services/entry-signal.service';
import { FileSignalService } from './services/file-signal.service';
import { MarketDataService } from './services/market-data.service';
import { PullbackValidatorService } from './services/pullback-validator.service';
import { RiskCalculatorService } from './services/risk-calculator.service';
import { RiskConfigService } from './services/risk-config.service';
import { SignalEmitterService } from './services/signal-emitter.service';
import { SwingDetectionService } from './services/swing-detection.service';
import { TimeFilterService } from './services/time-filter.service';
import { TradeJournalService } from './services/trade-journal.service';
import { TrendDetectorService } from './services/trend-detector.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '/home/deploy/trading-bot/.env',
    }),
    TypeOrmModule.forRoot(databaseConfig),
    TypeOrmModule.forFeature([Candle]),
    ConfigModule.forRoot(), // Add ConfigModule to provide ConfigService
  ],
  controllers: [
    AlertController,
    AppController,
    CandleController,
    JournalController,
    RiskController,
    SwingController,
    TrendController,
  ],
  providers: [
    AlertService,
    AppService,
    AtrService,
    BinanceService,
    BinanceHistoryService,
    BreakOfStructureService,
    CandleBuilderService,
    EmaService,
    EntrySignalService,
    FileSignalService,
    MarketDataService,
    PullbackValidatorService,
    RiskCalculatorService,
    RiskConfigService,
    SignalEmitterService,
    SwingDetectionService,
    TimeFilterService,
    TradeJournalService,
    TrendDetectorService,
    CandleRepository,
  ],
})
export class AppModule {}
