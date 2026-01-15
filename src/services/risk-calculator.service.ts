import { Injectable, Logger } from '@nestjs/common';
import { RiskConfigService } from './risk-config.service';

export interface RiskCalculation {
  isValid: boolean;
  rejectionReason?: string;
  positionSize?: number;
  maxLoss?: number;
  rMultiple?: number;
  riskAmount?: number;
  stopWidthPercent?: number;
}

@Injectable()
export class RiskCalculatorService {
  private readonly logger = new Logger(RiskCalculatorService.name);
  private dailyLossTracker = 0;

  constructor(private readonly riskConfigService: RiskConfigService) {}

  calculateRisk(
    entryPrice: number,
    stopPrice: number,
    rrRatio: number,
  ): RiskCalculation {
    const config = this.riskConfigService.getConfig();

    // Validation 1: Check if RR ratio meets minimum requirement
    if (rrRatio < config.minRRRatio) {
      return {
        isValid: false,
        rejectionReason: `RR ratio ${rrRatio.toFixed(2)} is below minimum ${config.minRRRatio}:1`,
      };
    }

    // Calculate stop width percentage
    const stopWidth = Math.abs(entryPrice - stopPrice);
    const stopWidthPercent = (stopWidth / entryPrice) * 100;

    // Validation 2: Check if stop is too wide
    if (stopWidthPercent > config.maxStopWidthPercentOfPrice) {
      return {
        isValid: false,
        rejectionReason: `Stop width ${stopWidthPercent.toFixed(2)}% exceeds maximum ${config.maxStopWidthPercentOfPrice}%`,
      };
    }

    // Calculate risk amount
    const riskAmount = (config.accountEquity * config.riskPercentage) / 100;

    // Calculate position size based on risk
    const positionSize = riskAmount / stopWidth;

    // Calculate max loss
    const maxLoss = positionSize * stopWidth;

    // Validation 3: Check if daily loss limit would be exceeded
    const projectedDailyLoss = this.dailyLossTracker + maxLoss;
    const dailyLossLimitAmount =
      (config.accountEquity * config.dailyLossLimitPercent) / 100;

    if (projectedDailyLoss > dailyLossLimitAmount) {
      return {
        isValid: false,
        rejectionReason: `Daily loss limit exceeded. Current: $${this.dailyLossTracker.toFixed(2)}, Projected: $${projectedDailyLoss.toFixed(2)}, Limit: $${dailyLossLimitAmount.toFixed(2)}`,
      };
    }

    this.logger.log(
      `✅ Risk Calculation Valid | Position: ${positionSize.toFixed(4)} | Max Loss: $${maxLoss.toFixed(2)} | RR: ${rrRatio.toFixed(2)}:1`,
    );

    return {
      isValid: true,
      positionSize: parseFloat(positionSize.toFixed(4)),
      maxLoss: parseFloat(maxLoss.toFixed(2)),
      rMultiple: rrRatio,
      riskAmount: parseFloat(riskAmount.toFixed(2)),
      stopWidthPercent: parseFloat(stopWidthPercent.toFixed(2)),
    };
  }

  recordLoss(lossAmount: number): void {
    this.dailyLossTracker += lossAmount;
    this.logger.log(
      `📉 Loss recorded: $${lossAmount.toFixed(2)} | Daily total: $${this.dailyLossTracker.toFixed(2)}`,
    );
  }

  recordWin(winAmount: number): void {
    this.logger.log(
      `📈 Win recorded: $${winAmount.toFixed(2)} | Daily P&L: $${(winAmount - this.dailyLossTracker).toFixed(2)}`,
    );
  }

  resetDailyTracker(): void {
    this.dailyLossTracker = 0;
    this.logger.log('Daily loss tracker reset');
  }

  getDailyLoss(): number {
    return this.dailyLossTracker;
  }

  getRemainingDailyRisk(): number {
    const config = this.riskConfigService.getConfig();
    const dailyLossLimit = (config.accountEquity * config.dailyLossLimitPercent) / 100;
    return Math.max(0, dailyLossLimit - this.dailyLossTracker);
  }
}
