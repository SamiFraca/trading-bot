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

type EntrySignalStats = {
  evaluations: number;
  bosBreaks: number;
  pullbackValid: number;
  entrySignalCalculated: number;
  entrySignalNull: number;
  riskValid: number;
  signalsEmitted: number;
  lastEvaluationAt: string | null;
  lastSignalAt: string | null;
  lastSignal:
    | {
        entry: number;
        stop: number;
        rr: number;
        target: number;
        state: string;
      }
    | null;
  lastRejection: string | null;
};

@Injectable()
export class TrendDetectorService {
  private readonly logger = new Logger(TrendDetectorService.name);
  private readonly EMA_PERIOD = 200;
  private previousTrend: Trend | null = null;
  private readonly traceEntryLogs = process.env.TRACE_ENTRY_LOGS === 'true';
  private readonly entrySignalStats: EntrySignalStats = {
    evaluations: 0,
    bosBreaks: 0,
    pullbackValid: 0,
    entrySignalCalculated: 0,
    entrySignalNull: 0,
    riskValid: 0,
    signalsEmitted: 0,
    lastEvaluationAt: null,
    lastSignalAt: null,
    lastSignal: null,
    lastRejection: null,
  };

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

  getEntrySignalStats(): EntrySignalStats {
    return { ...this.entrySignalStats };
  }

  async logTrend(): Promise<void> {
    const candles = this.candleBuilderService.getCandles();
    const trend = this.detectTrend();
    const currentPrice =
      candles.length > 0 ? candles[candles.length - 1].close : 0;
    const latestCandle = candles[candles.length - 1];

    this.entrySignalStats.evaluations += 1;
    this.entrySignalStats.lastEvaluationAt = new Date().toISOString();

    if (this.traceEntryLogs && latestCandle) {
      this.logger.log(
        `[EntryTrace] Candle ${new Date(latestCandle.timestamp).toISOString()} | close: ${latestCandle.close} | isClosed: ${latestCandle.isClosed}`,
      );
    }

    this.entrySignalStats.evaluations += 1;
    this.entrySignalStats.lastEvaluationAt = new Date().toISOString();

    if (this.entrySignalStats.evaluations === 1 && candles.length > 1) {
      const firstCandle = candles[0];
      const lastCandle = candles[candles.length - 1];
      const order =
        firstCandle.timestamp >= lastCandle.timestamp
          ? 'DESC (newest-first)'
          : 'ASC (oldest-first)';
      this.logger.log(
        `Candle order check | first: ${new Date(firstCandle.timestamp).toISOString()} | last: ${new Date(lastCandle.timestamp).toISOString()} | order: ${order}`,
      );
    }

    // Update market state
    this.marketStateService.updateState(candles);

    // Validate pullback conditions
    const pullbackValidation =
      this.pullbackValidatorService.validatePullback(candles);

    // Detect break of structure
    const bosDetection =
      this.breakOfStructureService.detectBreakOfStructure(candles);

    if (bosDetection.isBreak && bosDetection.swingHigh) {
      this.entrySignalStats.bosBreaks += 1;
    }

    if (pullbackValidation.isValid) {
      this.entrySignalStats.pullbackValid += 1;
    }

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
        this.entrySignalStats.entrySignalCalculated += 1;
        // Validate risk before emitting signal
        const riskValidation = this.riskCalculatorService.calculateRisk(
          entrySignal.entry,
          entrySignal.stop,
          entrySignal.rr,
        );

        if (riskValidation.isValid) {
          this.entrySignalStats.riskValid += 1;
          this.entrySignalStats.signalsEmitted += 1;
          this.logger.log(
            ` Risk Approved | Position: ${riskValidation.positionSize} | Max Loss: $${riskValidation.maxLoss}`,
          );
          this.entrySignalService.emitEntrySignal(entrySignal);
          const marketState = this.marketStateService.getStateInfo();
          this.entrySignalStats.lastSignalAt = new Date().toISOString();
          this.entrySignalStats.lastSignal = {
            entry: entrySignal.entry,
            stop: entrySignal.stop,
            rr: entrySignal.rr,
            target:
              currentPrice +
              (entrySignal.entry - entrySignal.stop) * entrySignal.rr,
            state: marketState.currentState,
          };
          this.entrySignalStats.lastRejection = null;
          await this.alertService.sendEntrySignalAlert(
            entrySignal.entry,
            entrySignal.stop,
            currentPrice +
              (entrySignal.entry - entrySignal.stop) * entrySignal.rr,
            entrySignal.rr,
            riskValidation.positionSize || 0,
            riskValidation.maxLoss || 0,
            marketState.currentState,
          );
        } else {
          this.entrySignalStats.lastRejection =
            riskValidation.rejectionReason || 'Unknown risk rejection';
          this.logger.warn(` Risk Rejected: ${riskValidation.rejectionReason}`);
          await this.alertService.sendRiskAlert(
            riskValidation.rejectionReason || 'Unknown risk rejection',
          );
        }
      } else {
        this.entrySignalStats.entrySignalNull += 1;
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
