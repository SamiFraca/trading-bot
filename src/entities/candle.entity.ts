import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('candles')
@Index(['timestamp'])
export class Candle {
  @PrimaryColumn({ type: 'bigint' })
  timestamp: number;

  @Column({ type: 'decimal', precision: 18, scale: 8 })
  open: number;

  @Column({ type: 'decimal', precision: 18, scale: 8 })
  high: number;

  @Column({ type: 'decimal', precision: 18, scale: 8 })
  low: number;

  @Column({ type: 'decimal', precision: 18, scale: 8 })
  close: number;

  @Column({ type: 'decimal', precision: 18, scale: 8 })
  volume: number;

  @Column({ default: false })
  isClosed: boolean;

  @Column({ default: '15m' })
  interval: string;

  @Column({ default: 'BTCUSDT' })
  symbol: string;

  @Column({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @Column({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
}
