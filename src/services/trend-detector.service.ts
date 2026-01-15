import { Injectable, Logger } from '@nestjs/common';
import { AlertService } from './alert.service';
import {
  BreakOfStructureService,
  SwingHigh,
} from './break-of-structure.service';
import { CandleBuilderService } from './candle-builder.service';
import { EmaService } from './ema.service';
import { EntrySignalService } from './entry-signal.service';
import { MarketDataService, Trend } from './market-data.service';
import { PullbackValidatorService } from './pullback-validator.service';
import { RiskCalculatorService } from './risk-calculator.service';
import { SignalEmitterService } from './signal-emitter.service';
import { TimeFilterService } from './time-filter.service';

type EntrySignalStats = {
  evaluations: number;
  bosBreaks: number;
  pullbackValid: number;
  entrySignalCalculated: number;
  entrySignalNull: number;
  riskValid: number;
  signalsEmitted: number;
  timeFilterRejections: number;
  rejectionReasons: {
    noLatch: number;
    latchExpired: number;
    dippedBelowSwing: number;
    pullbackInvalid: number;
    timeWindowOff: number;
  };
  lastEvaluationAt: string | null;
  lastSignalAt: string | null;
  lastSignal: {
    entry: number;
    stop: number;
    rr: number;
    target: number;
    state: string;
  } | null;
  lastRejection: string | null;
};

type BosLatch = {
  swingHigh: SwingHigh;
  activatedAtCandleIndex: number;
  activatedAtTimestamp: number;
};

@Injectable()
export class TrendDetectorService {
  private readonly logger = new Logger(TrendDetectorService.name);
  private readonly EMA_PERIOD = 200;
  private readonly BOS_LATCH_TTL_CANDLES = 8;
  private readonly BOS_LATCH_MIN_CANDLES_BEFORE_ENTRY = 1;
  private previousTrend: Trend | null = null;
  private lastProcessedClosedTimestamp: number | null = null;
  private readonly traceEntryLogs = process.env.TRACE_ENTRY_LOGS === 'true';
  private bosLatch: BosLatch | null = null;
  private readonly entrySignalStats: EntrySignalStats = {
    evaluations: 0,
    bosBreaks: 0,
    pullbackValid: 0,
    entrySignalCalculated: 0,
    entrySignalNull: 0,
    riskValid: 0,
    signalsEmitted: 0,
    timeFilterRejections: 0,
    rejectionReasons: {
      noLatch: 0,
      latchExpired: 0,
      dippedBelowSwing: 0,
      pullbackInvalid: 0,
      timeWindowOff: 0,
    },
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
    private readonly marketDataService: MarketDataService,
    private readonly pullbackValidatorService: PullbackValidatorService,
    private readonly riskCalculatorService: RiskCalculatorService,
    private readonly signalEmitterService: SignalEmitterService,
    private readonly timeFilterService: TimeFilterService,
  ) {}

  detectTrend(): Trend {
    const candles = this.candleBuilderService.getCandles();
    const closedCandles = candles.filter((candle) => candle.isClosed);

    if (closedCandles.length < this.EMA_PERIOD) {
      this.logger.warn(
        `Not enough closed candles for EMA${this.EMA_PERIOD} calculation. Need ${this.EMA_PERIOD}, have ${closedCandles.length}`,
      );
      return 'NEUTRAL';
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const ema200 = this.emaService.getLatestEMA(closedCandles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      closedCandles,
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

  getMarketOverview() {
    // Delegate to MarketDataService
    const candles = this.candleBuilderService.getCandles();
    const closedCandles = candles.filter((candle) => candle.isClosed);

    const activeBosLatch = this.bosLatch;
    const candlesSinceBos = activeBosLatch
      ? closedCandles.length - 1 - activeBosLatch.activatedAtCandleIndex
      : null;
    const isBosLatchReadyForEntry =
      activeBosLatch !== null &&
      candlesSinceBos !== null &&
      candlesSinceBos >= this.BOS_LATCH_MIN_CANDLES_BEFORE_ENTRY;

    return this.marketDataService.getMarketOverview(() => this.detectTrend(), {
      isActive: activeBosLatch !== null,
      candlesSinceBos,
      isReadyForEntry: isBosLatchReadyForEntry,
    });
  }

  getEmaDebugInfo(
    periods: number[] = [20, 50, 200],
    closedOnly = true,
  ): {
    periods: number[];
    closedOnly: boolean;
    candleCount: number;
    usedCandleCount: number;
    order: 'ASC' | 'DESC' | 'UNKNOWN';
    latestCandle: {
      timestamp: number;
      close: number;
      isClosed: boolean;
    } | null;
    emas: Record<string, number | null>;
  } {
    const candles = this.candleBuilderService.getCandles();
    const usedCandles = closedOnly
      ? candles.filter((candle) => candle.isClosed)
      : candles;
    const order =
      candles.length < 2
        ? 'UNKNOWN'
        : candles[0].timestamp <= candles[candles.length - 1].timestamp
          ? 'ASC'
          : 'DESC';
    const latestCandle =
      usedCandles.length > 0 ? usedCandles[usedCandles.length - 1] : null;

    return {
      periods,
      closedOnly,
      candleCount: candles.length,
      usedCandleCount: usedCandles.length,
      order,
      latestCandle: latestCandle
        ? {
            timestamp: latestCandle.timestamp,
            close: latestCandle.close,
            isClosed: latestCandle.isClosed,
          }
        : null,
      emas: this.emaService.calculateMultipleEMAs(usedCandles, periods),
    };
  }

  async logTrend(): Promise<void> {
    const candles = this.candleBuilderService.getCandles();
    const closedCandles = candles.filter((candle) => candle.isClosed);
    if (closedCandles.length === 0) {
      return;
    }
    const latestCandle = closedCandles[closedCandles.length - 1];
    if (this.lastProcessedClosedTimestamp === latestCandle.timestamp) {
      return;
    }
    this.lastProcessedClosedTimestamp = latestCandle.timestamp;
    const trend = this.detectTrend();
    const currentPrice =
      closedCandles.length > 0
        ? closedCandles[closedCandles.length - 1].close
        : 0;

    if (this.traceEntryLogs && latestCandle) {
      this.logger.log(
        `[EntryTrace] Candle ${new Date(latestCandle.timestamp).toUTCString()} | close: ${latestCandle.close} | isClosed: ${latestCandle.isClosed}`,
      );
    }

    this.entrySignalStats.evaluations += 1;
    this.entrySignalStats.lastEvaluationAt = new Date().toUTCString();

    if (this.entrySignalStats.evaluations === 1 && candles.length > 1) {
      const firstCandle = candles[0];
      const lastCandle = candles[candles.length - 1];
      const order =
        firstCandle.timestamp >= lastCandle.timestamp
          ? 'DESC (newest-first)'
          : 'ASC (oldest-first)';
      this.logger.log(
        `Candle order check | first: ${new Date(firstCandle.timestamp).toUTCString()} | last: ${new Date(lastCandle.timestamp).toUTCString()} | order: ${order}`,
      );
    }

    // Update market state
    this.marketDataService.updateState(closedCandles);

    // Validate pullback conditions
    const pullbackValidation =
      this.pullbackValidatorService.validatePullback(closedCandles);

    // Detect break of structure
    const bosDetection =
      this.breakOfStructureService.detectBreakOfStructure(closedCandles);

    if (this.traceEntryLogs) {
      this.logger.log(
        `[EntryTrace] BOS break: ${bosDetection.isBreak} | swingHigh: ${bosDetection.swingHigh?.price ?? 'none'} | breakAmount: ${bosDetection.breakAmount.toFixed(2)}`,
      );
      this.logger.log(
        `[EntryTrace] Pullback valid: ${pullbackValidation.isValid} | touch20/50: ${pullbackValidation.isTouchingEMA20or50} | above50: ${pullbackValidation.isAboveEMA50} | above200: ${pullbackValidation.isAboveEMA200}`,
      );
    }

    if (bosDetection.isBreak && bosDetection.swingHigh) {
      this.entrySignalStats.bosBreaks += 1;
      this.bosLatch = {
        swingHigh: bosDetection.swingHigh,
        activatedAtCandleIndex: closedCandles.length - 1,
        activatedAtTimestamp: latestCandle.timestamp,
      };
      if (this.traceEntryLogs) {
        this.logger.log(
          `[EntryTrace] BOS latch set | swingHigh: ${bosDetection.swingHigh.price} | candleIndex: ${closedCandles.length - 1}`,
        );
      }
    }

    if (pullbackValidation.isValid) {
      this.entrySignalStats.pullbackValid += 1;
    }

    if (this.bosLatch) {
      const candlesSinceBos =
        closedCandles.length - 1 - this.bosLatch.activatedAtCandleIndex;
      if (candlesSinceBos > this.BOS_LATCH_TTL_CANDLES) {
        this.entrySignalStats.rejectionReasons.latchExpired += 1;
        this.clearBosLatch(`expired after ${candlesSinceBos} candles`);
      } else if (latestCandle.close <= this.bosLatch.swingHigh.price) {
        this.entrySignalStats.rejectionReasons.dippedBelowSwing += 1;
        this.clearBosLatch('price closed back below swing high');
      }
    }

    const activeBosLatch = this.bosLatch;
    const candlesSinceBos = activeBosLatch
      ? closedCandles.length - 1 - activeBosLatch.activatedAtCandleIndex
      : null;
    const isBosLatchReadyForEntry =
      activeBosLatch !== null &&
      candlesSinceBos !== null &&
      candlesSinceBos >= this.BOS_LATCH_MIN_CANDLES_BEFORE_ENTRY;

    // Check time-of-day filter
    const isWithinTradingHours = this.timeFilterService.isWithinTradingHours(
      latestCandle.timestamp,
    );
    const sessionInfo = this.timeFilterService.getSessionInfo(
      latestCandle.timestamp,
    );

    if (!isWithinTradingHours) {
      if (this.traceEntryLogs) {
        this.logger.log(
          `[EntryTrace] Outside trading hours: ${sessionInfo.currentSession || 'None'} (UTC Hour: ${sessionInfo.utcHour})`,
        );
      }
      // Track time filter rejections only when other conditions are met
      if (isBosLatchReadyForEntry && pullbackValidation.isValid) {
        this.entrySignalStats.timeFilterRejections += 1;
        this.entrySignalStats.rejectionReasons.timeWindowOff += 1;
      }
    }

    // Check for entry signal: break of structure + valid pullback + within trading hours
    if (
      isBosLatchReadyForEntry &&
      pullbackValidation.isValid &&
      activeBosLatch &&
      isWithinTradingHours
    ) {
      const entrySignal =
        this.entrySignalService.calculateEntrySignal(closedCandles);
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
          const marketState = this.marketDataService.getStateInfo();
          this.entrySignalStats.lastSignalAt = new Date().toUTCString();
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
        if (this.traceEntryLogs) {
          this.logger.log(
            '[EntryTrace] Entry signal not calculated (insufficient data or EMA)',
          );
        }
        this.entrySignalStats.entrySignalNull += 1;
      }
      this.clearBosLatch('entry evaluation complete');
    } else {
      // Track rejection reasons when entry signal is not generated
      if (!isBosLatchReadyForEntry && pullbackValidation.isValid && isWithinTradingHours) {
        this.entrySignalStats.rejectionReasons.noLatch += 1;
      } else if (isBosLatchReadyForEntry && !pullbackValidation.isValid && isWithinTradingHours) {
        this.entrySignalStats.rejectionReasons.pullbackInvalid += 1;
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

  private clearBosLatch(reason: string): void {
    if (this.bosLatch && this.traceEntryLogs) {
      this.logger.log(`[EntryTrace] BOS latch cleared: ${reason}`);
    }
    this.bosLatch = null;
  }

  getTrendInfo(): {
    trend: Trend;
    ema200: number | null;
    currentPrice: number | null;
    isCloseAboveEMA: boolean;
    isEMARising: boolean;
  } {
    const candles = this.candleBuilderService.getCandles();
    const closedCandles = candles.filter((candle) => candle.isClosed);

    if (closedCandles.length === 0) {
      return {
        trend: 'NEUTRAL',
        ema200: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
      };
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const ema200 = this.emaService.getLatestEMA(closedCandles, this.EMA_PERIOD);
    const ema200Values = this.emaService.calculateEMAArray(
      closedCandles,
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
    const closedCandles = candles.filter((candle) => candle.isClosed);

    if (closedCandles.length < emaPeriod) {
      return {
        trend: 'NEUTRAL',
        ema: null,
        currentPrice: null,
        isCloseAboveEMA: false,
        isEMARising: false,
        emaPeriod,
      };
    }

    const latestCandle = closedCandles[closedCandles.length - 1];
    const ema = this.emaService.getLatestEMA(closedCandles, emaPeriod);
    const emaValues = this.emaService.calculateEMAArray(
      closedCandles,
      emaPeriod,
    );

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
