import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiProperty,
} from '@nestjs/swagger';
import { RiskCalculatorService } from '../services/risk-calculator.service';
import type { RiskConfig } from '../services/risk-config.service';
import { RiskConfigService } from '../services/risk-config.service';

export class RiskCalculationRequestDto {
  @ApiProperty({ example: 92064 })
  entryPrice: number;

  @ApiProperty({ example: 91250 })
  stopPrice: number;

  @ApiProperty({ example: 2.1 })
  rrRatio: number;
}

export class RiskConfigUpdateDto implements Partial<RiskConfig> {
  @ApiProperty({ example: 10000, required: false })
  accountEquity?: number;

  @ApiProperty({ example: 1, required: false })
  riskPercentage?: number;

  @ApiProperty({ example: 2, required: false })
  minRRRatio?: number;

  @ApiProperty({ example: 5, required: false })
  maxStopWidthPercentOfPrice?: number;

  @ApiProperty({ example: 2, required: false })
  dailyLossLimitPercent?: number;

  @ApiProperty({ example: 1.5, required: false })
  atrStopMultiplier?: number;
}

export class RiskAmountRequestDto {
  @ApiProperty({ example: 250 })
  amount: number;
}

@ApiTags('risk')
@Controller('risk')
export class RiskController {
  constructor(
    private readonly riskCalculatorService: RiskCalculatorService,
    private readonly riskConfigService: RiskConfigService,
  ) {}

  @Get('config')
  @ApiOperation({ summary: 'Get current risk configuration' })
  @ApiOkResponse({ description: 'Risk configuration returned.' })
  getConfig() {
    return this.riskConfigService.getConfig();
  }

  @Post('config')
  @ApiOperation({ summary: 'Update risk configuration' })
  @ApiBody({ type: RiskConfigUpdateDto })
  @ApiOkResponse({ description: 'Risk configuration updated.' })
  updateConfig(@Body() updates: RiskConfigUpdateDto) {
    return this.riskConfigService.updateConfig(updates);
  }

  @Post('calculate')
  @ApiOperation({ summary: 'Calculate risk for a potential trade' })
  @ApiBody({ type: RiskCalculationRequestDto })
  @ApiOkResponse({ description: 'Risk calculation result.' })
  calculateRisk(@Body() request: RiskCalculationRequestDto) {
    return this.riskCalculatorService.calculateRisk(
      request.entryPrice,
      request.stopPrice,
      request.rrRatio,
    );
  }

  @Get('daily-loss')
  @ApiOperation({ summary: 'Get daily loss and remaining risk' })
  @ApiOkResponse({ description: 'Daily loss totals returned.' })
  getDailyLoss() {
    return {
      dailyLoss: this.riskCalculatorService.getDailyLoss(),
      remainingRisk: this.riskCalculatorService.getRemainingDailyRisk(),
    };
  }

  @Post('record-loss')
  @ApiOperation({ summary: 'Record a realized loss' })
  @ApiBody({ type: RiskAmountRequestDto })
  @ApiOkResponse({ description: 'Loss recorded.' })
  recordLoss(@Body() body: RiskAmountRequestDto) {
    this.riskCalculatorService.recordLoss(body.amount);
    return {
      message: 'Loss recorded',
      dailyLoss: this.riskCalculatorService.getDailyLoss(),
    };
  }

  @Post('record-win')
  @ApiOperation({ summary: 'Record a realized win' })
  @ApiBody({ type: RiskAmountRequestDto })
  @ApiOkResponse({ description: 'Win recorded.' })
  recordWin(@Body() body: RiskAmountRequestDto) {
    this.riskCalculatorService.recordWin(body.amount);
    return { message: 'Win recorded' };
  }

  @Post('reset-daily')
  @ApiOperation({ summary: 'Reset daily risk tracker' })
  @ApiOkResponse({ description: 'Daily tracker reset.' })
  resetDaily() {
    this.riskCalculatorService.resetDailyTracker();
    return { message: 'Daily tracker reset' };
  }
}
