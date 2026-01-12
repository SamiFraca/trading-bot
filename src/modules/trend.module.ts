import { Module } from '@nestjs/common';
import { TrendController } from '@controllers/trend.controller';
import { TrendDetectorService } from '@services/trend-detector.service';
import { CandleBuilderService } from '@services/candle-builder.service';
import { EmaService } from '@services/ema.service';

@Module({
  controllers: [TrendController],
  providers: [
    TrendDetectorService,
    CandleBuilderService,
    EmaService
  ],
  exports: [TrendDetectorService], // optional if other modules need it
})
export class TrendModule {}
