import { Injectable, Logger } from '@nestjs/common';
import { FileSignalService } from './file-signal.service';
import { MarketStateService } from './market-state.service';

export type TradeResult = 'WIN' | 'LOSS' | 'BREAKEVEN';
export type TradeStatus = 'PENDING' | 'CLOSED' | 'CANCELLED';

export interface TradeJournalEntry {
  id: string;
  date: string;
  market: string;
  state: string;
  entry: number;
  stop: number;
  target: number;
  positionSize: number;
  maxLoss: number;
  maxProfit: number;
  rr: number;
  result?: TradeResult;
  exitPrice?: number;
  exitDate?: string;
  pnl?: number;
  status: TradeStatus;
}

@Injectable()
export class TradeJournalService {
  private readonly logger = new Logger(TradeJournalService.name);
  private readonly fileName = 'trade-journal.json';
  private tradeCounter = 0;

  constructor(
    private readonly fileSignalService: FileSignalService,
    private readonly marketStateService: MarketStateService,
  ) {}

  async createTradeEntry(
    entry: number,
    stop: number,
    target: number,
    positionSize: number,
    maxLoss: number,
    maxProfit: number,
    rr: number,
  ): Promise<TradeJournalEntry> {
    this.tradeCounter++;
    const tradeId = `trade_${Date.now()}_${this.tradeCounter}`;
    const marketState = this.marketStateService.getStateInfo();

    const tradeEntry: TradeJournalEntry = {
      id: tradeId,
      date: new Date().toLocaleString(),
      market: 'BTCUSDT',
      state: marketState.currentState,
      entry: parseFloat(entry.toFixed(2)),
      stop: parseFloat(stop.toFixed(2)),
      target: parseFloat(target.toFixed(2)),
      positionSize: parseFloat(positionSize.toFixed(4)),
      maxLoss: parseFloat(maxLoss.toFixed(2)),
      maxProfit: parseFloat(maxProfit.toFixed(2)),
      rr: parseFloat(rr.toFixed(2)),
      status: 'PENDING',
    };

    await this.fileSignalService.saveSignal(this.fileName, tradeEntry);
    this.logger.log(
      `📔 Trade journal entry created: ${tradeId} | Entry: ${entry} | Target: ${target}`,
    );

    return tradeEntry;
  }

  async closeTradeEntry(
    tradeId: string,
    exitPrice: number,
    result: TradeResult,
  ): Promise<TradeJournalEntry | null> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    const tradeIndex = entries.findIndex((t) => t.id === tradeId);

    if (tradeIndex === -1) {
      this.logger.warn(`Trade ${tradeId} not found`);
      return null;
    }

    const trade = entries[tradeIndex];
    const pnl = this.calculatePnL(
      trade.positionSize,
      trade.entry,
      exitPrice,
      result,
    );

    const closedTrade: TradeJournalEntry = {
      ...trade,
      exitPrice: parseFloat(exitPrice.toFixed(2)),
      exitDate: new Date().toLocaleString(),
      result,
      pnl: parseFloat(pnl.toFixed(2)),
      status: 'CLOSED',
    };

    entries[tradeIndex] = closedTrade;

    await this.fileSignalService.saveSignal(this.fileName, closedTrade);
    this.logger.log(
      `✅ Trade closed: ${tradeId} | Result: ${result} | P&L: $${pnl.toFixed(2)}`,
    );

    return closedTrade;
  }

  async cancelTradeEntry(tradeId: string): Promise<TradeJournalEntry | null> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    const tradeIndex = entries.findIndex((t) => t.id === tradeId);

    if (tradeIndex === -1) {
      this.logger.warn(`Trade ${tradeId} not found`);
      return null;
    }

    const trade = entries[tradeIndex];
    const cancelledTrade: TradeJournalEntry = {
      ...trade,
      status: 'CANCELLED',
    };

    entries[tradeIndex] = cancelledTrade;

    await this.fileSignalService.saveSignal(this.fileName, cancelledTrade);
    this.logger.log(`❌ Trade cancelled: ${tradeId}`);

    return cancelledTrade;
  }

  async getTradeEntry(tradeId: string): Promise<TradeJournalEntry | null> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    return entries.find((t) => t.id === tradeId) || null;
  }

  async getAllTrades(): Promise<TradeJournalEntry[]> {
    return this.fileSignalService.getSignals<TradeJournalEntry>(this.fileName);
  }

  async getOpenTrades(): Promise<TradeJournalEntry[]> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    return entries.filter((t) => t.status === 'PENDING');
  }

  async getClosedTrades(): Promise<TradeJournalEntry[]> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    return entries.filter((t) => t.status === 'CLOSED');
  }

  async getAnalytics() {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    const closedTrades = entries.filter((t) => t.status === 'CLOSED');

    if (closedTrades.length === 0) {
      return {
        totalTrades: entries.length,
        closedTrades: 0,
        openTrades: entries.filter((t) => t.status === 'PENDING').length,
        wins: 0,
        losses: 0,
        breakevens: 0,
        winRate: 0,
        totalPnL: 0,
        averagePnL: 0,
        largestWin: 0,
        largestLoss: 0,
        profitFactor: 0,
      };
    }

    const wins = closedTrades.filter((t) => t.result === 'WIN');
    const losses = closedTrades.filter((t) => t.result === 'LOSS');
    const breakevens = closedTrades.filter((t) => t.result === 'BREAKEVEN');

    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const winPnL = wins.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const lossPnL = losses.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);

    return {
      totalTrades: entries.length,
      closedTrades: closedTrades.length,
      openTrades: entries.filter((t) => t.status === 'PENDING').length,
      wins: wins.length,
      losses: losses.length,
      breakevens: breakevens.length,
      winRate: parseFloat(
        ((wins.length / closedTrades.length) * 100).toFixed(2),
      ),
      totalPnL: parseFloat(totalPnL.toFixed(2)),
      averagePnL: parseFloat((totalPnL / closedTrades.length).toFixed(2)),
      largestWin: parseFloat(
        (Math.max(...wins.map((t) => t.pnl || 0), 0)).toFixed(2),
      ),
      largestLoss: parseFloat(
        (Math.min(...losses.map((t) => t.pnl || 0), 0)).toFixed(2),
      ),
      profitFactor: lossPnL > 0 ? parseFloat((winPnL / lossPnL).toFixed(2)) : 0,
    };
  }

  async getTradesByState(state: string): Promise<TradeJournalEntry[]> {
    const entries = await this.fileSignalService.getSignals<TradeJournalEntry>(
      this.fileName,
    );
    return entries.filter((t) => t.state === state);
  }

  private calculatePnL(
    positionSize: number,
    entryPrice: number,
    exitPrice: number,
    result: TradeResult,
  ): number {
    const priceDifference = exitPrice - entryPrice;
    const pnl = positionSize * priceDifference;

    if (result === 'WIN') {
      return Math.abs(pnl);
    } else if (result === 'LOSS') {
      return -Math.abs(pnl);
    } else {
      return 0;
    }
  }

  async clearJournal(): Promise<void> {
    await this.fileSignalService.clearSignals(this.fileName);
    this.logger.log('Trade journal cleared');
  }
}
