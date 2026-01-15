import { Injectable, Logger } from '@nestjs/common';

export interface TradingSession {
  name: string;
  startHour: number;
  endHour: number;
}

@Injectable()
export class TimeFilterService {
  private readonly logger = new Logger(TimeFilterService.name);

  private readonly LONDON_SESSION: TradingSession = {
    name: 'London',
    startHour: 8,
    endHour: 16,
  };

  private readonly NY_SESSION: TradingSession = {
    name: 'New York',
    startHour: 13,
    endHour: 21,
  };

  isWithinTradingHours(timestamp: number): boolean {
    const date = new Date(timestamp);
    const utcHour = date.getUTCHours();

    const isLondonSession =
      utcHour >= this.LONDON_SESSION.startHour &&
      utcHour < this.LONDON_SESSION.endHour;
    const isNYSession =
      utcHour >= this.NY_SESSION.startHour && utcHour < this.NY_SESSION.endHour;

    const isValid = isLondonSession || isNYSession;

    if (!isValid) {
      this.logger.debug(
        `Outside trading hours: ${date.toUTCString()} (UTC Hour: ${utcHour})`,
      );
    }

    return isValid;
  }

  getCurrentSession(timestamp: number): string | null {
    const date = new Date(timestamp);
    const utcHour = date.getUTCHours();

    if (
      utcHour >= this.LONDON_SESSION.startHour &&
      utcHour < this.LONDON_SESSION.endHour
    ) {
      return this.LONDON_SESSION.name;
    }

    if (
      utcHour >= this.NY_SESSION.startHour &&
      utcHour < this.NY_SESSION.endHour
    ) {
      return this.NY_SESSION.name;
    }

    return null;
  }

  getSessionInfo(timestamp: number): {
    isWithinTradingHours: boolean;
    currentSession: string | null;
    utcHour: number;
    timestamp: string;
  } {
    const date = new Date(timestamp);
    const utcHour = date.getUTCHours();

    return {
      isWithinTradingHours: this.isWithinTradingHours(timestamp),
      currentSession: this.getCurrentSession(timestamp),
      utcHour,
      timestamp: date.toUTCString(),
    };
  }
}
