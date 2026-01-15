import { Injectable, Logger } from '@nestjs/common';

export interface RiskConfig {
  accountEquity: number;
  riskPercentage: number;
  minRRRatio: number;
  maxStopWidthPercentOfPrice: number;
  dailyLossLimitPercent: number;
  atrStopMultiplier: number;
}

@Injectable()
export class RiskConfigService {
  private readonly logger = new Logger(RiskConfigService.name);
  private config: RiskConfig = {
    accountEquity: 10000,
    riskPercentage: 1,
    minRRRatio: 2,
    maxStopWidthPercentOfPrice: 5,
    dailyLossLimitPercent: 2,
    atrStopMultiplier: 1.5,
  };

  getConfig(): RiskConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<RiskConfig>): RiskConfig {
    this.config = { ...this.config, ...updates };
    this.logger.log(`Risk config updated: ${JSON.stringify(this.config)}`);
    return { ...this.config };
  }

  setAccountEquity(equity: number): void {
    if (equity <= 0) {
      this.logger.warn('Account equity must be positive');
      return;
    }
    this.config.accountEquity = equity;
    this.logger.log(`Account equity set to: $${equity}`);
  }

  setRiskPercentage(percent: number): void {
    if (percent <= 0 || percent > 10) {
      this.logger.warn('Risk percentage must be between 0 and 10%');
      return;
    }
    this.config.riskPercentage = percent;
    this.logger.log(`Risk percentage set to: ${percent}%`);
  }

  setMinRRRatio(ratio: number): void {
    if (ratio < 1) {
      this.logger.warn('Min RR ratio must be >= 1');
      return;
    }
    this.config.minRRRatio = ratio;
    this.logger.log(`Min RR ratio set to: ${ratio}`);
  }

  setMaxStopWidthPercentOfPrice(percent: number): void {
    if (percent <= 0 || percent > 20) {
      this.logger.warn('Max stop width must be between 0 and 20%');
      return;
    }
    this.config.maxStopWidthPercentOfPrice = percent;
    this.logger.log(`Max stop width set to: ${percent}%`);
  }

  setDailyLossLimitPercent(percent: number): void {
    if (percent <= 0 || percent > 10) {
      this.logger.warn('Daily loss limit must be between 0 and 10%');
      return;
    }
    this.config.dailyLossLimitPercent = percent;
    this.logger.log(`Daily loss limit set to: ${percent}%`);
  }

  setAtrStopMultiplier(multiplier: number): void {
    if (multiplier <= 0 || multiplier > 5) {
      this.logger.warn('ATR stop multiplier must be between 0 and 5');
      return;
    }
    this.config.atrStopMultiplier = multiplier;
    this.logger.log(`ATR stop multiplier set to: ${multiplier}x`);
  }
}
