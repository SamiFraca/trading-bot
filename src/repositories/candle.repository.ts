import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Candle } from '../entities/candle.entity';

@Injectable()
export class CandleRepository {
  constructor(
    @InjectRepository(Candle)
    private readonly candleRepository: Repository<Candle>,
  ) {}

  async saveCandle(candle: Partial<Candle>): Promise<Candle> {
    const existingCandle = await this.candleRepository.findOne({
      where: { timestamp: candle.timestamp },
    });

    if (existingCandle) {
      // Update existing candle
      await this.candleRepository.update(
        { timestamp: candle.timestamp },
        {
          ...candle,
          updatedAt: new Date(),
        },
      );
      return this.candleRepository.findOne({
        where: { timestamp: candle.timestamp },
      }) as Promise<Candle>;
    } else {
      // Create new candle
      const newCandle = this.candleRepository.create({
        ...candle,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return this.candleRepository.save(newCandle);
    }
  }

  async getLatestCandles(limit: number = 500): Promise<Candle[]> {
    return this.candleRepository.find({
      order: { timestamp: 'DESC' }, // Changed from ASC to DESC
      take: limit,
    });
  }

  async getCandlesAfter(timestamp: number): Promise<Candle[]> {
    return this.candleRepository.find({
      where: { timestamp: LessThan(timestamp) },
      order: { timestamp: 'ASC' },
    });
  }

  async getCandleCount(): Promise<number> {
    return this.candleRepository.count();
  }

  async deleteOldCandles(keepLast: number = 10000): Promise<void> {
    const candlesToDelete = await this.candleRepository.find({
      order: { timestamp: 'DESC' },
      skip: keepLast,
    });

    if (candlesToDelete.length > 0) {
      const oldestTimestamp =
        candlesToDelete[candlesToDelete.length - 1].timestamp;
      await this.candleRepository.delete({
        timestamp: LessThan(oldestTimestamp),
      });
    }
  }

  async getLatestCandle(): Promise<Candle | null> {
    return this.candleRepository.findOne({
      order: { timestamp: 'DESC' },
    });
  }
}
