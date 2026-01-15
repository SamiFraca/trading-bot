import { Injectable, Logger } from '@nestjs/common';
import { Candle } from '../interfaces/candle.interface';
import { AtrService } from './atr.service';
import { EmaService } from './ema.service';
import { FileSignalService } from './file-signal.service';
import { RiskConfigService } from './risk-config.service';

export interface EntrySignal {
  event: string;
  date: string;
  side: string;
  entry: number;
  stop: number;
  rr: number;
  price: number;
}

@Injectable()
export class EntrySignalService {
  private readonly logger = new Logger(EntrySignalService.name);
  private readonly fileName = 'entry-signals.json';

  constructor(
    private readonly atrService: AtrService,
    private readonly emaService: EmaService,
    private readonly fileSignalService: FileSignalService,
    private readonly riskConfigService: RiskConfigService,
  ) {}

  calculateEntrySignal(
    candles: Candle[],
  ): EntrySignal | null {
    if (candles.length < 200) {
      return null;
    }

    const latestCandle = candles[candles.length - 1];
    const entry = latestCandle.close;
    const ema200 = this.emaService.getLatestEMA(candles, 200);
    const atr = this.atrService.getLatestATR(candles, 14);

    if (!ema200 || !atr) {
      return null;
    }

    // Stop loss is placed using ATR (configurable multiplier below entry)
    const config = this.riskConfigService.getConfig();
    const stop = entry - (atr * config.atrStopMultiplier);

    // Calculate risk and reward
    const risk = entry - stop;
    
    // Target is calculated as entry + (risk * target multiplier)
    // Using 2R as minimum target for long positions
    const targetMultiplier = 2;
    const target = entry + (risk * targetMultiplier);
    const reward = target - entry;

    // RR ratio: reward / risk
    const rr = reward > 0 ? reward / risk : 0;

    const signal: EntrySignal = {
      event: 'ENTRY_SIGNAL',
      date: new Date().toUTCString(),
      side: 'LONG',
      entry: parseFloat(entry.toFixed(2)),
      stop: parseFloat(stop.toFixed(2)),
      rr: parseFloat(rr.toFixed(2)),
      price: entry,
    };

    this.logger.log(
      `📈 Entry Signal | Entry: ${signal.entry} | Stop: ${signal.stop} | RR: ${signal.rr}`,
    );

    return signal;
  }

  async emitEntrySignal(signal: EntrySignal): Promise<void> {
    await this.fileSignalService.saveSignal(this.fileName, signal);
    this.logger.log(
      `✅ Entry signal saved: ${signal.side} @ ${signal.entry} (RR: ${signal.rr})`,
    );
  }

  async getEntrySignals(): Promise<EntrySignal[]> {
    return this.fileSignalService.getSignals<EntrySignal>(this.fileName);
  }

  async clearEntrySignals(): Promise<void> {
    await this.fileSignalService.clearSignals(this.fileName);
    this.logger.log('Cleared all entry signals');
  }
}
