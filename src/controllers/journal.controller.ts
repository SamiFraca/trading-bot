import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  TradeJournalService,
  TradeResult,
} from '../services/trade-journal.service';

export interface CreateTradeRequest {
  entry: number;
  stop: number;
  target: number;
  positionSize: number;
  maxLoss: number;
  maxProfit: number;
  rr: number;
}

export interface CloseTradeRequest {
  exitPrice: number;
  result: TradeResult;
}

@ApiTags('journal')
@Controller('journal')
export class JournalController {
  constructor(private readonly tradeJournalService: TradeJournalService) {}

  @Post('create')
  async createTrade(@Body() request: CreateTradeRequest) {
    return this.tradeJournalService.createTradeEntry(
      request.entry,
      request.stop,
      request.target,
      request.positionSize,
      request.maxLoss,
      request.maxProfit,
      request.rr,
    );
  }

  @Post('close/:tradeId')
  async closeTrade(
    @Param('tradeId') tradeId: string,
    @Body() request: CloseTradeRequest,
  ) {
    return this.tradeJournalService.closeTradeEntry(
      tradeId,
      request.exitPrice,
      request.result,
    );
  }

  @Post('cancel/:tradeId')
  async cancelTrade(@Param('tradeId') tradeId: string) {
    return this.tradeJournalService.cancelTradeEntry(tradeId);
  }

  @Get('trade/:tradeId')
  async getTrade(@Param('tradeId') tradeId: string) {
    return this.tradeJournalService.getTradeEntry(tradeId);
  }

  @Get('all')
  async getAllTrades() {
    const trades = await this.tradeJournalService.getAllTrades();
    return { total: trades.length, trades };
  }

  @Get('open')
  async getOpenTrades() {
    const trades = await this.tradeJournalService.getOpenTrades();
    return { total: trades.length, trades };
  }

  @Get('closed')
  async getClosedTrades() {
    const trades = await this.tradeJournalService.getClosedTrades();
    return { total: trades.length, trades };
  }

  @Get('analytics')
  async getAnalytics() {
    return this.tradeJournalService.getAnalytics();
  }

  @Get('state/:state')
  async getTradesByState(@Param('state') state: string) {
    const trades = await this.tradeJournalService.getTradesByState(state);
    return { state, total: trades.length, trades };
  }

  @Post('clear')
  async clearJournal() {
    await this.tradeJournalService.clearJournal();
    return { message: 'Trade journal cleared' };
  }
}
