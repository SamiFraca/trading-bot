import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RiskCalculatorService } from '../services/risk-calculator.service';
import type { RiskConfig } from '../services/risk-config.service';
import { RiskConfigService } from '../services/risk-config.service';

export interface RiskCalculationRequest {
  entryPrice: number;
  stopPrice: number;
  rrRatio: number;
}

@ApiTags('risk')
@Controller('risk')
export class RiskController {
  constructor(
    private readonly riskCalculatorService: RiskCalculatorService,
    private readonly riskConfigService: RiskConfigService,
  ) {}

  @Get('config')
  getConfig() {
    return this.riskConfigService.getConfig();
  }

  @Post('config')
  updateConfig(@Body() updates: Partial<RiskConfig>) {
    return this.riskConfigService.updateConfig(updates);
  }

  @Post('calculate')
  calculateRisk(@Body() request: RiskCalculationRequest) {
    return this.riskCalculatorService.calculateRisk(
      request.entryPrice,
      request.stopPrice,
      request.rrRatio,
    );
  }

  @Get('daily-loss')
  getDailyLoss() {
    return {
      dailyLoss: this.riskCalculatorService.getDailyLoss(),
      remainingRisk: this.riskCalculatorService.getRemainingDailyRisk(),
    };
  }

  @Post('record-loss')
  recordLoss(@Body() body: { amount: number }) {
    this.riskCalculatorService.recordLoss(body.amount);
    return {
      message: 'Loss recorded',
      dailyLoss: this.riskCalculatorService.getDailyLoss(),
    };
  }

  @Post('record-win')
  recordWin(@Body() body: { amount: number }) {
    this.riskCalculatorService.recordWin(body.amount);
    return { message: 'Win recorded' };
  }

  @Post('reset-daily')
  resetDaily() {
    this.riskCalculatorService.resetDailyTracker();
    return { message: 'Daily tracker reset' };
  }
}
