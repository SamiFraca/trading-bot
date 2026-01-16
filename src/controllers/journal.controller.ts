import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { TradeJournalService } from '../services/trade-journal.service';
import type { TradeResult } from '../services/trade-journal.service';

export class CreateTradeRequestDto {
  @ApiProperty({ example: 92064 })
  entry: number;

  @ApiProperty({ example: 91250 })
  stop: number;

  @ApiProperty({ example: 93773 })
  target: number;

  @ApiProperty({ example: 0.1234 })
  positionSize: number;

  @ApiProperty({ example: 100 })
  maxLoss: number;

  @ApiProperty({ example: 200 })
  maxProfit: number;

  @ApiProperty({ example: 2.1 })
  rr: number;
}

export class CloseTradeRequestDto {
  @ApiProperty({ example: 93000 })
  exitPrice: number;

  @ApiProperty({ example: 'WIN', enum: ['WIN', 'LOSS', 'BREAKEVEN'] })
  result: TradeResult;
}

@ApiTags('journal')
@Controller('journal')
export class JournalController {
  constructor(private readonly tradeJournalService: TradeJournalService) {}

  @Post('create')
  @ApiOperation({ summary: 'Create a trade journal entry' })
  @ApiBody({ type: CreateTradeRequestDto })
  @ApiOkResponse({ description: 'Trade journal entry created.' })
  async createTrade(@Body() request: CreateTradeRequestDto) {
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
  @ApiOperation({ summary: 'Close a trade journal entry' })
  @ApiParam({ name: 'tradeId', description: 'Trade identifier' })
  @ApiBody({ type: CloseTradeRequestDto })
  @ApiOkResponse({ description: 'Trade journal entry closed.' })
  async closeTrade(
    @Param('tradeId') tradeId: string,
    @Body() request: CloseTradeRequestDto,
  ) {
    return this.tradeJournalService.closeTradeEntry(
      tradeId,
      request.exitPrice,
      request.result,
    );
  }

  @Post('cancel/:tradeId')
  @ApiOperation({ summary: 'Cancel a trade journal entry' })
  @ApiParam({ name: 'tradeId', description: 'Trade identifier' })
  @ApiOkResponse({ description: 'Trade journal entry cancelled.' })
  async cancelTrade(@Param('tradeId') tradeId: string) {
    return this.tradeJournalService.cancelTradeEntry(tradeId);
  }

  @Get('trade/:tradeId')
  @ApiOperation({ summary: 'Get a trade journal entry by ID' })
  @ApiParam({ name: 'tradeId', description: 'Trade identifier' })
  @ApiOkResponse({ description: 'Trade journal entry returned.' })
  async getTrade(@Param('tradeId') tradeId: string) {
    return this.tradeJournalService.getTradeEntry(tradeId);
  }

  @Get('all')
  @ApiOperation({ summary: 'Get all trade journal entries' })
  @ApiOkResponse({ description: 'Trade journal entries returned.' })
  async getAllTrades() {
    const trades = await this.tradeJournalService.getAllTrades();
    return { total: trades.length, trades };
  }

  @Get('open')
  @ApiOperation({ summary: 'Get open trades' })
  @ApiOkResponse({ description: 'Open trades returned.' })
  async getOpenTrades() {
    const trades = await this.tradeJournalService.getOpenTrades();
    return { total: trades.length, trades };
  }

  @Get('closed')
  @ApiOperation({ summary: 'Get closed trades' })
  @ApiOkResponse({ description: 'Closed trades returned.' })
  async getClosedTrades() {
    const trades = await this.tradeJournalService.getClosedTrades();
    return { total: trades.length, trades };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get journal analytics' })
  @ApiOkResponse({ description: 'Journal analytics returned.' })
  async getAnalytics() {
    return this.tradeJournalService.getAnalytics();
  }

  @Get('state/:state')
  @ApiOperation({ summary: 'Get trades by market state' })
  @ApiParam({ name: 'state', description: 'Market state filter' })
  @ApiOkResponse({ description: 'Trades by state returned.' })
  async getTradesByState(@Param('state') state: string) {
    const trades = await this.tradeJournalService.getTradesByState(state);
    return { state, total: trades.length, trades };
  }

  @Post('clear')
  @ApiOperation({ summary: 'Clear the trade journal' })
  @ApiOkResponse({ description: 'Trade journal cleared.' })
  async clearJournal() {
    await this.tradeJournalService.clearJournal();
    return { message: 'Trade journal cleared' };
  }
}
