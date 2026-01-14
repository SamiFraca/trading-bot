import { BinanceWebSocketMessage } from '@interfaces/binance.interface';
import { Candle } from '@interfaces/candle.interface';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { BinanceHistoryService } from '@services/binance-history.service';
import { CandleBuilderService } from '@services/candle-builder.service';
import { EmaService } from '@services/ema.service';
import { TrendDetectorService } from '@services/trend-detector.service';
import WebSocket from 'ws';

@Injectable()
export class BinanceService implements OnModuleInit {
  private readonly logger = new Logger(BinanceService.name);
  private ws: WebSocket;
  private readonly BINANCE_FUTURES_TESTNET_WS =
    'wss://stream.binancefuture.com/ws';

  constructor(
    private readonly candleBuilderService: CandleBuilderService,
    readonly _emaService: EmaService,
    private readonly binanceHistoryService: BinanceHistoryService,
    private readonly trendDetectorService: TrendDetectorService,
  ) {}

  async onModuleInit() {
    this.logger.log('Initializing BinanceService...');
    await this.binanceHistoryService.fillGaps();
    this.connect();
  }

  private connect() {
    this.logger.log('Connecting to Binance Futures Testnet WebSocket...');

    this.ws = new WebSocket(this.BINANCE_FUTURES_TESTNET_WS);

    this.ws.on('open', () => {
      this.logger.log('✅ Connected to Binance Futures Testnet');
      this.subscribeToBTCUSDT();
    });

    this.ws.on('message', (data: WebSocket.Data) => {
      try {
        let messageStr: string;

        if (Buffer.isBuffer(data)) {
          messageStr = data.toString('utf8');
        } else if (typeof data === 'string') {
          messageStr = data;
        } else {
          // Handle ArrayBuffer
          const uint8Array = new Uint8Array(data as ArrayBuffer);
          messageStr = Buffer.from(uint8Array).toString('utf8');
        }

        const message = JSON.parse(messageStr) as BinanceWebSocketMessage;
        this.handleMessage(message);
      } catch (error) {
        this.logger.error('Error parsing message:', error);
      }
    });

    this.ws.on('error', (error) => {
      this.logger.error('WebSocket error:', error);
    });

    this.ws.on('close', () => {
      this.logger.warn('WebSocket connection closed. Reconnecting...');
      setTimeout(() => this.connect(), 5000);
    });
  }

  private subscribeToBTCUSDT() {
    const subscribeMessage = {
      method: 'SUBSCRIBE',
      params: ['btcusdt@kline_15m'],
      id: 1,
    };

    this.ws.send(JSON.stringify(subscribeMessage));
    this.logger.log('📡 Subscribed to BTC/USDT 15-minute klines');
  }

  private handleMessage(message: BinanceWebSocketMessage) {
    if (message.e !== 'kline' || !message.k) return;

    const k = message.k;

    // Create candle object
    const candle: Candle = {
      timestamp: k.t,
      open: parseFloat(k.o),
      high: parseFloat(k.h),
      low: parseFloat(k.l),
      close: parseFloat(k.c),
      volume: parseFloat(k.v),
      isClosed: k.x,
      interval: k.i,
      symbol: k.s,
    };

    // Store candle in memory
    this.candleBuilderService.addCandle(candle);

    // Get all candles for EMA calculation
    const allCandles = this.candleBuilderService.getCandles();

    const closedCandles = allCandles.filter((candle) => candle.isClosed);

    // Calculate EMAs (closed candles only)
    const ema20 = this._emaService.calculateEMA(closedCandles, 20);
    const ema50 = this._emaService.calculateEMA(closedCandles, 50);
    const ema200 = this._emaService.calculateEMA(closedCandles, 200);

    //Log core candle data
    // `📊 Candle | Time: ${new Date(k.t).toLocaleString()} | ` +
    // `Open: ${k.o} | High: ${k.h} | Low: ${k.l} | Close: ${k.c}`,

    // Log candle data with EMAs
    this.logger.log(
      `📊 Price: ${k.c} | EMA20: ${ema20?.toFixed(2) || 'N/A'} | ` +
        `EMA50: ${ema50?.toFixed(2) || 'N/A'} | EMA200: ${ema200?.toFixed(2) || 'N/A'}`,
    );

    // Check trend and emit signals
    this.trendDetectorService.logTrend();

    if (k.x) {
      this.logger.log('🎉 CLOSED 15m candle confirmed');
    }
  }
}
