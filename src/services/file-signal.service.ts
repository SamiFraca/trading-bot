import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class FileSignalService {
  private readonly logger = new Logger(FileSignalService.name);

  async saveSignal<T>(fileName: string, signal: T): Promise<void> {
    try {
      const filePath = path.join(process.cwd(), fileName);

      // Read existing signals
      let signals: T[] = [];
      try {
        const fileContent = await fs.readFile(filePath, 'utf-8');
        signals = JSON.parse(fileContent);
      } catch {
        signals = [];
      }

      // Add new signal
      signals.push(signal);

      // Write back to file
      await fs.writeFile(filePath, JSON.stringify(signals, null, 2));
    } catch (error) {
      this.logger.error(`Failed to save signal to ${fileName}:`, error);
    }
  }

  async getSignals<T>(fileName: string): Promise<T[]> {
    try {
      const filePath = path.join(process.cwd(), fileName);
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    } catch {
      return [];
    }
  }

  async clearSignals(fileName: string): Promise<void> {
    try {
      const filePath = path.join(process.cwd(), fileName);
      await fs.writeFile(filePath, JSON.stringify([], null, 2));
      this.logger.log(`Cleared all signals in ${fileName}`);
    } catch (error) {
      this.logger.error(`Failed to clear signals in ${fileName}:`, error);
    }
  }
}
