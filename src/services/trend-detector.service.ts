import { Injectable, Logger } from '@nestjs/common';
import { AlertService } from './alert.service';
import { BreakOfStructureService } from './break-of-structure.service';
import { CandleBuilderService } from './candle-builder.service';
import { EmaService } from './ema.service';
import { EntrySignalService } from './entry-signal.service';
import { MarketStateService } from './market-state.service';
import { PullbackValidatorService } from './pullback-validator.service';
import { RiskCalculatorService } from './risk-calculator.service';
import { SignalEmitterService } from './signal-emitter.service';

export type Trend = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

@Injectable()
export class TrendDetectorService {
  private readonly logger = new Logger(TrendDetectorService.name);
  private readonly EMA_PERIOD = 200;
  private previousTrend: Trend | null = null;

  constructor(
    private readonly alertService: AlertService,
    private readonly breakOfStructureService: BreakOfStructureService,
    private readonly candleBuilderService: CandleBuilderService,
    private readonly emaService: EmaService,
    private readonly entrySignalService: EntrySignalService,
    private readonly marketStateService: MarketStateService,
    private readonly pullbackValidatorService: PullbackValidatorService,
    private readonly riskCalculatorService: RiskCalculatorService,
    private readonly signalEmitterService: SignalEmitterService,
  ) {}

  detectTrend(): Trend {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length < this.EMA_PERIOD) {
      this.logger.warn(
        `Not enough candles for EMA${this.EMA_PERIOD} calculation. Need ${this.EMA_PERIOD}, have ${candles.length}`,
      );
      return 'NEUTRAL';
    }

    const latestCandle = candles[candles.length - 1];
    const ema200 = this.emaService.getLatestEMA(candles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      candles,
      this.EMA_PERIOD,
    );

    if (!ema200) {
      return 'NEUTRAL';
    }

    // For trend detection, we can work with just 1 EMA value (the SMA)
    // But we need at least 2 to check if it's rising
    const isEMARising =
      ema200Values.length >= 2
        ? this.emaService.isEMARising(ema200Values)
        : false; // Can't determine if rising with only 1 value
    const isCloseAboveEMA = latestCandle.close > ema200;

    // Log detailed trend information
    // this.logger.log(
    //   `Price: ${latestCandle.close.toFixed(2)} | EMA200: ${ema200.toFixed(2)} | ` +
    //     `Above EMA: ${isCloseAboveEMA} | EMA Rising: ${isEMARising} | ` +
    //     `EMA Values: ${ema200Values.length}`,
    // );

    // Trend detection logic
    if (isCloseAboveEMA && isEMARising) {
      return 'BULLISH';
    } else if (latestCandle.close < ema200 && !isEMARising) {
      return 'BEARISH';
    } else {
      return 'NEUTRAL';
    }
  }

  async logTrend(): Promise<void> {
    const candles = this.candleBuilderService.getCandles();
    const trend = this.detectTrend();
    const currentPrice =
      candles.length > 0 ? candles[candles.length - 1].close : 0;

    // Update market state
    this.marketStateService.updateState(candles);

    // Validate pullback conditions
    const pullbackValidation =
      this.pullbackValidatorService.validatePullback(candles);

    // Detect break of structure
    const bosDetection =
      this.breakOfStructureService.detectBreakOfStructure(candles);

    // Check for entry signal: break of structure + valid pullback
    if (
      bosDetection.isBreak &&
      pullbackValidation.isValid &&
      bosDetection.swingHigh
    ) {
      const entrySignal = this.entrySignalService.calculateEntrySignal(
        candles,
        bosDetection.swingHigh.price,
      );
      if (entrySignal) {
        // Validate risk before emitting signal
        const riskValidation = this.riskCalculatorService.calculateRisk(
          entrySignal.entry,
          entrySignal.stop,
          entrySignal.rr,
        );

        if (riskValidation.isValid) {
          this.logger.log(
            ` Risk Approved | Position: ${riskValidation.positionSize} | Max Loss: $${riskValidation.maxLoss}`,
          );
          this.entrySignalService.emitEntrySignal(entrySignal);
          const marketState = this.marketStateService.getStateInfo();
          await this.alertService.sendEntrySignalAlert(
            entrySignal.entry,
            entrySignal.stop,
            currentPrice + (entrySignal.entry - entrySignal.stop) * entrySignal.rr,
            entrySignal.rr,
            riskValidation.positionSize || 0,
            riskValidation.maxLoss || 0,
            marketState.currentState,
          );
        } else {
          this.logger.warn(
            ` Risk Rejected: ${riskValidation.rejectionReason}`,
          );
          await this.alertService.sendRiskAlert(
            riskValidation.rejectionReason || 'Unknown risk rejection',
          );
        }
      }
    }

    if (trend !== 'NEUTRAL') {
      this.logger.log(`[BTCUSDT][15m] Trend: ${trend}`);
    }

    // Emit signal if trend has changed
    if (trend !== this.previousTrend) {
      this.previousTrend = trend;
      this.signalEmitterService.emitSignal(trend, currentPrice);
    }
  }

  getTrendInfo(): {
    trend: Trend;
    ema200: number | null;
    currentPrice: number | null;
    isCloseAboveEMA: boolean;
    isEMARising: boolean;
  } {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length === 0) {
      return {
        trend: 'NEUTRAL',
        ema200: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
      };
    }

    const latestCandle = candles[candles.length - 1];
    const ema200 = this.emaService.getLatestEMA(candles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      candles,
      this.EMA_PERIOD,
    );

    const trend = this.detectTrend();

    return {
      trend,
      ema200,
      currentPrice: latestCandle.close,
      isCloseAboveEMA: ema200 ? latestCandle.close > ema200 : false,
      isEMARising:
        ema200Values.length >= 2
          ? this.emaService.isEMARising(ema200Values)
          : false,
    };
  }
  getTrendWithCustomEMA(emaPeriod: number): {
    trend: Trend;
    ema: number | null;
    currentPrice: number | null;
    isCloseAboveEMA: boolean;
    isEMARising: boolean;
    emaPeriod: number;
  } {
    const candles = this.candleBuilderService.getCandles();

    if (candles.length < emaPeriod) {
      return {
        trend: 'NEUTRAL',
        ema: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    }

    const latestCandle = candles[candles.length - 1];
    const ema = this.emaService.getLatestEMA(candles, emaPeriod);
    const emaValues = this.emaService.calculateEMAArray(candles, emaPeriod);

    if (!ema || emaValues.length < 2) {
      return {
        trend: 'NEUTRAL',
        ema: null,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    }

    const isEMARising = this.emaService.isEMARising(emaValues);
    const isCloseAboveEMA = latestCandle.close > ema;

    // Trend detection logic with custom EMA
    if (isCloseAboveEMA && isEMARising) {
      return {
        trend: 'BULLISH',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: true,
        isEMARising: true,
        emaPeriod,
      };
    } else if (latestCandle.close < ema && !isEMARising) {
      return {
        trend: 'BEARISH',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    } else {
      return {
        trend: 'NEUTRAL',
        ema,
        currentPrice: latestCandle.close,
        isCloseAboveEMA,
        isEMARising,
        emaPeriod,
      };
    }
  }
}
