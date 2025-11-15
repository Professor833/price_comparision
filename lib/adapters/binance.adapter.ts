import WebSocket from 'ws';
import type { ExchangeAdapter, PriceData, ConnectionStatus, CryptoSymbol } from '@/lib/types';

interface BinanceTickerData {
  e: string; // Event type
  E: number; // Event time
  s: string; // Symbol
  p: string; // Price change
  P: string; // Price change percent
  w: string; // Weighted average price
  c: string; // Last price
  Q: string; // Last quantity
  o: string; // Open price
  h: string; // High price
  l: string; // Low price
  v: string; // Total traded base asset volume
  q: string; // Total traded quote asset volume
}

interface BinanceStreamMessage {
  stream: string;
  data: BinanceTickerData;
}

export class BinanceAdapter implements ExchangeAdapter {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private subscribedSymbols: Set<string> = new Set();
  private priceCallback: ((data: PriceData) => void) | null = null;
  private status: ConnectionStatus = 'disconnected';
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;

  private readonly BINANCE_WS_URL = 'wss://stream.binance.com:9443/stream';

  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      console.log('[Binance] Already connected');
      return;
    }

    this.status = 'connecting';
    console.log('[Binance] Connecting to WebSocket...');

    return new Promise((resolve, reject) => {
      try {
        const streams = Array.from(this.subscribedSymbols).join('/');
        const url = streams ? `${this.BINANCE_WS_URL}?streams=${streams}` : this.BINANCE_WS_URL;

        this.ws = new WebSocket(url);

        this.ws.on('open', () => {
          console.log('[Binance] WebSocket connected');
          this.status = 'connected';
          this.reconnectAttempts = 0;
          this.startPingInterval();
          resolve();
        });

        this.ws.on('message', (data: WebSocket.Data) => {
          this.handleMessage(data);
        });

        this.ws.on('error', (error) => {
          console.error('[Binance] WebSocket error:', error);
          this.status = 'error';
          reject(error);
        });

        this.ws.on('close', () => {
          console.log('[Binance] WebSocket closed');
          this.status = 'disconnected';
          this.stopPingInterval();
          this.attemptReconnect();
        });

      } catch (error) {
        this.status = 'error';
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    console.log('[Binance] Disconnecting...');
    this.stopPingInterval();

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.status = 'disconnected';
  }

  subscribe(symbols: string[]): void {
    symbols.forEach(symbol => {
      const stream = `${symbol.toLowerCase()}@ticker`;
      this.subscribedSymbols.add(stream);
    });

    if (this.ws?.readyState === WebSocket.OPEN && symbols.length > 0) {
      this.reconnectWithNewSubscriptions();
    }
  }

  unsubscribe(symbols: string[]): void {
    symbols.forEach(symbol => {
      const stream = `${symbol.toLowerCase()}@ticker`;
      this.subscribedSymbols.delete(stream);
    });

    if (this.ws?.readyState === WebSocket.OPEN) {
      this.reconnectWithNewSubscriptions();
    }
  }

  onPriceUpdate(callback: (data: PriceData) => void): void {
    this.priceCallback = callback;
  }

  getConnectionStatus(): ConnectionStatus {
    return this.status;
  }

  private handleMessage(data: WebSocket.Data): void {
    try {
      const message: BinanceStreamMessage = JSON.parse(data.toString());

      if (message.data && message.data.e === '24hrTicker') {
        const ticker = message.data;
        const symbolPair = this.parseSymbol(ticker.s);

        if (symbolPair) {
          const priceData: PriceData = {
            exchange: 'binance',
            symbol: symbolPair.symbol,
            currency: symbolPair.currency,
            price: parseFloat(ticker.c),
            timestamp: ticker.E,
            volume24h: parseFloat(ticker.v),
            change24h: parseFloat(ticker.P),
            high24h: parseFloat(ticker.h),
            low24h: parseFloat(ticker.l),
          };

          if (this.priceCallback) {
            this.priceCallback(priceData);
          }
        }
      }
    } catch (error) {
      console.error('[Binance] Error parsing message:', error);
    }
  }

  private parseSymbol(binanceSymbol: string): { symbol: CryptoSymbol; currency: 'USDT' | 'INR' } | null {
    const upper = binanceSymbol.toUpperCase();

    if (upper.endsWith('USDT')) {
      const symbol = upper.replace('USDT', '') as CryptoSymbol;
      return { symbol, currency: 'USDT' };
    }

    // Binance doesn't have INR pairs, but we keep this for consistency
    if (upper.endsWith('INR')) {
      const symbol = upper.replace('INR', '') as CryptoSymbol;
      return { symbol, currency: 'INR' };
    }

    return null;
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[Binance] Max reconnection attempts reached');
      this.status = 'error';
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;

    console.log(`[Binance] Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    this.reconnectTimeout = setTimeout(() => {
      this.connect().catch(error => {
        console.error('[Binance] Reconnection failed:', error);
      });
    }, delay);
  }

  private reconnectWithNewSubscriptions(): void {
    this.disconnect().then(() => {
      this.connect().catch(error => {
        console.error('[Binance] Failed to reconnect with new subscriptions:', error);
      });
    });
  }

  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.ping();
      }
    }, 30000); // Ping every 30 seconds
  }

  private stopPingInterval(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
}
