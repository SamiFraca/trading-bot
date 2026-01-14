import { Injectable, Logger } from '@nestjs/common';
import { FileSignalService } from './file-signal.service';

export interface TrendSignal {
  event: string;
  date: string;
  trend: string;
  price: number;
}

@Injectable()
export class SignalEmitterService {
  private readonly logger = new Logger(SignalEmitterService.name);
  private readonly fileName = 'signals.json';
  private previousTrend: string | null = null;

  constructor(private readonly fileSignalService: FileSignalService) {}

  async emitSignal(trend: string, price: number): Promise<void> {
    // Only emit signal if trend has changed
    if (trend === this.previousTrend) {
      return;
    }

    this.previousTrend = trend;

    const signal: TrendSignal = {
      event: 'TREND_CHANGE',
      date: new Date().toLocaleString(),
      trend,
      price,
    };

    await this.fileSignalService.saveSignal(this.fileName, signal);
    this.logger.log(
      `📡 Signal emitted: ${trend} at price ${price} on ${signal.date}`,
    );
  }

  async getSignals(): Promise<TrendSignal[]> {
    return this.fileSignalService.getSignals<TrendSignal>(this.fileName);
  }

  async clearSignals(): Promise<void> {
    await this.fileSignalService.clearSignals(this.fileName);
    this.logger.log('Cleared all signals');
  }
}
