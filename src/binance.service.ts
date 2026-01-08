import { Injectable, Logger } from '@nestjs/common';
import WebSocket from 'ws';

@Injectable()
export class BinanceService {
  private readonly logger = new Logger(BinanceService.name);
  private ws: WebSocket;
  private readonly BINANCE_FUTURES_TESTNET_WS = 'wss://testnet.binancefuture.com/ws/btcusdt@kline_15m';

  constructor() {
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
        const message = JSON.parse(data.toString());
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
      id: 1
    };

    this.ws.send(JSON.stringify(subscribeMessage));
    this.logger.log('📡 Subscribed to BTC/USDT 15-minute klines');
  }

  private handleMessage(message: any) {
    if (message.stream === 'btcusdt@kline_15m' && message.data && message.data.k) {
      const kline = message.data.k;
      
      // Log: time | open | high | low | close
      this.logger.log(
        `📊 Candle | Time: ${new Date(kline.t).toLocaleString()} | ` +
        `Open: ${kline.o} | High: ${kline.h} | Low: ${kline.l} | Close: ${kline.c}`
      );
      
      // Success indicator when we receive candles
      if (kline.x) { // kline.x = true when candle is closed
        this.logger.log('🎉 Success! Received closed candle data');
      }
    }
  }
}
