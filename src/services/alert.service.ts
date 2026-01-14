import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface AlertConfig {
  consoleEnabled: boolean;
  discordEnabled: boolean;
  discordBotToken?: string;
  discordUserId?: string;
  discordWebhookUrl?: string;
}

export interface AlertMessage {
  title: string;
  type: 'ENTRY_SIGNAL' | 'TREND_CHANGE' | 'RISK_ALERT' | 'TRADE_CLOSED';
  data: Record<string, string | number | boolean>;
  timestamp: string;
}

@Injectable()
export class AlertService {
  private readonly logger = new Logger(AlertService.name);
  private config: AlertConfig = {
    consoleEnabled: true,
    discordEnabled: false,
  };

  constructor(private readonly configService: ConfigService) {
    // Load Discord configuration from environment variables
    this.config = {
      consoleEnabled: true,
      discordEnabled:
        !!this.configService.get<string>('DISCORD_WEBHOOK_URL') ||
        !!this.configService.get<string>('DISCORD_BOT_TOKEN'),
      discordBotToken: this.configService.get<string>('DISCORD_BOT_TOKEN'),
      discordUserId: this.configService.get<string>('DISCORD_USER_ID'),
      discordWebhookUrl: this.configService.get<string>('DISCORD_WEBHOOK_URL'),
    };
  }

  setConfig(updates: Partial<AlertConfig>): AlertConfig {
    this.config = { ...this.config, ...updates };
    this.logger.log(`Alert config updated: ${JSON.stringify(this.config)}`);
    return { ...this.config };
  }

  getConfig(): AlertConfig {
    return { ...this.config };
  }

  async sendAlert(message: AlertMessage): Promise<void> {
    const formattedMessage = this.formatMessage(message);

    // Console alert
    if (this.config.consoleEnabled) {
      this.logConsoleAlert(message, formattedMessage);
    }

    // Discord alert - prioritize webhook over DM
    if (this.config.discordEnabled) {
      if (this.config.discordWebhookUrl) {
        await this.sendDiscordWebhookAlert(message);
      } else if (this.config.discordBotToken && this.config.discordUserId) {
        await this.sendDiscordAlert(message);
      } else {
        this.logger.warn(
          '⚠️ Discord is enabled but missing webhook URL or bot token/user ID',
        );
      }
    }
  }

  private logConsoleAlert(message: AlertMessage, formatted: string): void {
    const emoji = this.getEmoji(message.type);
    this.logger.log(`${emoji} ${formatted}`);
  }

  private async sendDiscordWebhookAlert(message: AlertMessage): Promise<void> {
    try {
      const color = this.getDiscordColor(message.type);
      const embed = {
        title: message.title,
        description: this.formatDiscordDescription(message.data),
        color,
        timestamp: new Date().toISOString(),
        footer: {
          text: 'Trading Bot Alert',
        },
      };

      const payload = {
        embeds: [embed],
      };

      if (this.config.discordWebhookUrl) {
        await axios.post(this.config.discordWebhookUrl, payload, {
          timeout: 5000,
        });
      }

      this.logger.log(`✅ Discord webhook alert sent: ${message.title}`);
    } catch (error) {
      this.logger.error(`❌ Discord webhook alert failed: ${error}`);
      throw error;
    }
  }

  private async sendDiscordAlert(message: AlertMessage): Promise<void> {
    try {
      const color = this.getDiscordColor(message.type);

      // Create a simple message content instead of embed for better compatibility
      const messageContent = `**${message.title}**\n\n${this.formatDiscordDescription(message.data)}\n\n*${message.timestamp}*`;

      // Create a direct message channel with the user
      const dmUrl = `https://discord.com/api/v10/users/@me/channels`;
      const dmResponse = await axios.post(
        dmUrl,
        { recipient_id: this.config.discordUserId },
        {
          headers: {
            Authorization: `Bot ${this.config.discordBotToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 5000,
        },
      );

      const channelId = dmResponse.data.id;

      // Send the message to the DM channel (using content instead of embeds)
      const messageUrl = `https://discord.com/api/v10/channels/${channelId}/messages`;
      await axios.post(
        messageUrl,
        {
          content: messageContent,
          // Try embeds as fallback
          embeds: [
            {
              title: message.title,
              description: this.formatDiscordDescription(message.data),
              color,
              timestamp: new Date().toISOString(),
              footer: {
                text: 'Trading Bot Alert',
              },
            },
          ],
        },
        {
          headers: {
            Authorization: `Bot ${this.config.discordBotToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 5000,
        },
      );

      this.logger.log(
        `✅ Discord DM sent to user ${this.config.discordUserId}: ${message.title}`,
      );
    } catch (error) {
      this.logger.error(`❌ Discord DM failed: ${error}`);
      throw error; // Re-throw to properly indicate failure
    }
  }

  private formatMessage(message: AlertMessage): string {
    const emoji = this.getEmoji(message.type);
    const dataStr = Object.entries(message.data)
      .map(([key, value]) => `${key}: ${value}`)
      .join(' | ');

    return `${emoji} ${message.title} | ${dataStr} | ${message.timestamp}`;
  }

  private formatDiscordDescription(
    data: Record<string, string | number | boolean>,
  ): string {
    return Object.entries(data)
      .map(([key, value]) => `**${key}**: ${value}`)
      .join('\n');
  }

  private getEmoji(type: string): string {
    const emojis: Record<string, string> = {
      ENTRY_SIGNAL: '🚀',
      TREND_CHANGE: '📈',
      RISK_ALERT: '⚠️',
      TRADE_CLOSED: '✅',
    };
    return emojis[type] || '📢';
  }

  private getDiscordColor(type: string): number {
    const colors: Record<string, number> = {
      ENTRY_SIGNAL: 0x00ff00, // Green
      TREND_CHANGE: 0x0099ff, // Blue
      RISK_ALERT: 0xff6600, // Orange
      TRADE_CLOSED: 0x00cc00, // Dark Green
    };
    return colors[type] || 0x808080; // Gray default
  }

  async sendEntrySignalAlert(
    entry: number,
    stop: number,
    target: number,
    rr: number,
    positionSize: number,
    maxLoss: number,
    state: string,
  ): Promise<void> {
    const alert: AlertMessage = {
      title: '🚀 ENTRY SIGNAL DETECTED',
      type: 'ENTRY_SIGNAL',
      data: {
        'Market State': state,
        'Entry Price': `$${entry.toFixed(2)}`,
        'Stop Loss': `$${stop.toFixed(2)}`,
        Target: `$${target.toFixed(2)}`,
        'RR Ratio': `${rr.toFixed(2)}:1`,
        'Position Size': `${positionSize.toFixed(4)} BTC`,
        'Max Loss': `$${maxLoss.toFixed(2)}`,
      },
      timestamp: new Date().toLocaleString(),
    };

    await this.sendAlert(alert);
  }

  async sendTrendChangeAlert(
    trend: string,
    price: number,
    ema200: number,
  ): Promise<void> {
    const alert: AlertMessage = {
      title: `📈 TREND CHANGE: ${trend}`,
      type: 'TREND_CHANGE',
      data: {
        Trend: trend,
        Price: `$${price.toFixed(2)}`,
        EMA200: `$${ema200.toFixed(2)}`,
      },
      timestamp: new Date().toLocaleString(),
    };

    await this.sendAlert(alert);
  }

  async sendRiskAlert(reason: string): Promise<void> {
    const alert: AlertMessage = {
      title: '⚠️ RISK ALERT',
      type: 'RISK_ALERT',
      data: {
        Reason: reason,
      },
      timestamp: new Date().toLocaleString(),
    };

    await this.sendAlert(alert);
  }

  async sendTradeClosedAlert(
    result: string,
    pnl: number,
    winRate: number,
  ): Promise<void> {
    const alert: AlertMessage = {
      title: `✅ TRADE CLOSED: ${result}`,
      type: 'TRADE_CLOSED',
      data: {
        Result: result,
        'P&L': `$${pnl.toFixed(2)}`,
        'Win Rate': `${winRate.toFixed(2)}%`,
      },
      timestamp: new Date().toLocaleString(),
    };

    await this.sendAlert(alert);
  }
}
