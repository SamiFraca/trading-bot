import { Injectable, Logger } from '@nestjs/common';
import WebSocket from 'ws';

@Injectable()
export class BinanceService {
    private readonly logger = new Logger(BinanceService.name);
    private ws: WebSocket;
    private readonly BINANCE_FUTURES_TESTNET_WS = 'wss://stream.binancefuture.com/ws';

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
        if (message.e !== 'kline' || !message.k) return;

        const k = message.k;

        this.logger.log(
            `📊 Candle | Time: ${new Date(k.t).toLocaleString()} | ` +
            `Open: ${k.o} | High: ${k.h} | Low: ${k.l} | Close: ${k.c}`
        );

        if (k.x) {
            this.logger.log('🎉 CLOSED 15m candle confirmed');
        }
    }

}
