import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export interface TrendSignal {
  event: string;
  date: string;
  trend: string;
  price: number;
}

@Injectable()
export class SignalEmitterService {
  private readonly logger = new Logger(SignalEmitterService.name);
  private readonly signalsFilePath = path.join(
    process.cwd(),
    'signals.json',
  );
  private previousTrend: string | null = null;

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

    try {
      // Read existing signals
      let signals: TrendSignal[] = [];
      try {
        const fileContent = await fs.readFile(this.signalsFilePath, 'utf-8');
        signals = JSON.parse(fileContent);
      } catch {
        // File doesn't exist yet, start with empty array
        signals = [];
      }

      // Add new signal
      signals.push(signal);

      // Write back to file
      await fs.writeFile(
        this.signalsFilePath,
        JSON.stringify(signals, null, 2),
      );

      this.logger.log(
        `📡 Signal emitted: ${trend} at price ${price} on ${signal.date}`,
      );
    } catch (error) {
      this.logger.error('Failed to emit signal:', error);
    }
  }

  async getSignals(): Promise<TrendSignal[]> {
    try {
      const fileContent = await fs.readFile(this.signalsFilePath, 'utf-8');
      return JSON.parse(fileContent);
    } catch {
      return [];
    }
  }

  async clearSignals(): Promise<void> {
    try {
      await fs.writeFile(this.signalsFilePath, JSON.stringify([], null, 2));
      this.logger.log('Cleared all signals');
    } catch (error) {
      this.logger.error('Failed to clear signals:', error);
    }
  }
}
