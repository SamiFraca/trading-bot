import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class FileSignalService {
  private readonly logger = new Logger(FileSignalService.name);
  private readonly dataDir = '/home/deploy/trading-bot/data';

  private resolveFilePath(fileName: string): string {
    return path.join(this.dataDir, fileName);
  }

  private async ensureDataDir(): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
  }

  async saveSignal<T>(fileName: string, signal: T): Promise<void> {
    try {
      await this.ensureDataDir();
      const filePath = this.resolveFilePath(fileName);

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

  async saveJson<T>(fileName: string, data: T): Promise<void> {
    try {
      await this.ensureDataDir();
      const filePath = this.resolveFilePath(fileName);
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      this.logger.error(`Failed to save data to ${fileName}:`, error);
    }
  }

  async readJson<T>(fileName: string, defaultValue: T): Promise<T> {
    try {
      const filePath = this.resolveFilePath(fileName);
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent) as T;
    } catch {
      return defaultValue;
    }
  }

  async getSignals<T>(fileName: string): Promise<T[]> {
    try {
      const filePath = this.resolveFilePath(fileName);
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    } catch {
      return [];
    }
  }

  async clearSignals(fileName: string): Promise<void> {
    try {
      await this.ensureDataDir();
      const filePath = this.resolveFilePath(fileName);
      await fs.writeFile(filePath, JSON.stringify([], null, 2));
      this.logger.log(`Cleared all signals in ${fileName}`);
    } catch (error) {
      this.logger.error(`Failed to clear signals in ${fileName}:`, error);
    }
  }
}
