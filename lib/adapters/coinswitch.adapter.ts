import { io, Socket } from 'socket.io-client';
import type { ExchangeAdapter, PriceData, ConnectionStatus, CryptoSymbol } from '@/lib/types';

interface CoinSwitchRateData {
  pair: string;
  rate: number;
  volume?: number;
  change?: number;
  high?: number;
  low?: number;
}

export class CoinSwitchAdapter implements ExchangeAdapter {
  private socket: Socket | null = null;
  private subscribedSymbols: Set<string> = new Set();
  private priceCallback: ((data: PriceData) => void) | null = null;
  private status: ConnectionStatus = 'disconnected';
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private readonly COINSWITCH_WS_URL = 'wss://api.coinswitch.co';
  private readonly NAMESPACE = '/pro/realtime-rates-socket/spot';

  async connect(): Promise<void> {
    if (this.socket?.connected) {
      console.log('[CoinSwitch] Already connected');
      return;
    }

    this.status = 'connecting';
    console.log('[CoinSwitch] Connecting to Socket.io...');

    return new Promise((resolve, reject) => {
      try {
        this.socket = io(`${this.COINSWITCH_WS_URL}${this.NAMESPACE}`, {
          transports: ['websocket'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: this.maxReconnectAttempts,
          path: '/pro/realtime-rates-socket/spot',
        });

        this.socket.on('connect', () => {
          console.log('[CoinSwitch] Socket.io connected');
          this.status = 'connected';
          this.reconnectAttempts = 0;

          // Resubscribe to all symbols on reconnection
          if (this.subscribedSymbols.size > 0) {
            this.subscribedSymbols.forEach(symbol => {
              this.subscribeToPair(symbol);
            });
          }

          resolve();
        });

        this.socket.on('rate_update', (data: CoinSwitchRateData) => {
          this.handleRateUpdate(data);
        });

        this.socket.on('disconnect', (reason) => {
          console.log('[CoinSwitch] Disconnected:', reason);
          this.status = 'disconnected';
        });

        this.socket.on('connect_error', (error) => {
          console.error('[CoinSwitch] Connection error:', error);
          this.status = 'error';
          this.reconnectAttempts++;

          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            reject(error);
          }
        });

        this.socket.on('error', (error) => {
          console.error('[CoinSwitch] Socket error:', error);
          this.status = 'error';
        });

      } catch (error) {
        this.status = 'error';
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    console.log('[CoinSwitch] Disconnecting...');

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.status = 'disconnected';
  }

  subscribe(symbols: string[]): void {
    symbols.forEach(symbol => {
      this.subscribedSymbols.add(symbol);

      if (this.socket?.connected) {
        this.subscribeToPair(symbol);
      }
    });
  }

  unsubscribe(symbols: string[]): void {
    symbols.forEach(symbol => {
      this.subscribedSymbols.delete(symbol);

      if (this.socket?.connected) {
        this.unsubscribeFromPair(symbol);
      }
    });
  }

  onPriceUpdate(callback: (data: PriceData) => void): void {
    this.priceCallback = callback;
  }

  getConnectionStatus(): ConnectionStatus {
    return this.status;
  }

  private subscribeToPair(symbol: string): void {
    if (!this.socket?.connected) return;

    // CoinSwitch uses pair format like "BTC/USDT", "BTC/INR"
    const pair = this.formatPair(symbol);

    this.socket.emit('subscribe', {
      event: 'subscribe',
      pair: pair,
    });

    console.log(`[CoinSwitch] Subscribed to ${pair}`);
  }

  private unsubscribeFromPair(symbol: string): void {
    if (!this.socket?.connected) return;

    const pair = this.formatPair(symbol);

    this.socket.emit('unsubscribe', {
      event: 'unsubscribe',
      pair: pair,
    });

    console.log(`[CoinSwitch] Unsubscribed from ${pair}`);
  }

  private formatPair(symbol: string): string {
    const upper = symbol.toUpperCase();

    if (upper.endsWith('USDT')) {
      const base = upper.replace('USDT', '');
      return `${base}/USDT`;
    }

    if (upper.endsWith('INR')) {
      const base = upper.replace('INR', '');
      return `${base}/INR`;
    }

    return symbol;
  }

  private handleRateUpdate(data: CoinSwitchRateData): void {
    try {
      const symbolPair = this.parsePair(data.pair);

      if (symbolPair && this.priceCallback) {
        const priceData: PriceData = {
          exchange: 'coinswitch',
          symbol: symbolPair.symbol,
          currency: symbolPair.currency,
          price: data.rate,
          timestamp: Date.now(),
          volume24h: data.volume,
          change24h: data.change,
          high24h: data.high,
          low24h: data.low,
        };

        this.priceCallback(priceData);
      }
    } catch (error) {
      console.error('[CoinSwitch] Error handling rate update:', error);
    }
  }

  private parsePair(pair: string): { symbol: CryptoSymbol; currency: 'USDT' | 'INR' } | null {
    // CoinSwitch uses format like "BTC/USDT" or "BTC/INR"
    const parts = pair.split('/');

    if (parts.length !== 2) {
      return null;
    }

    const [base, quote] = parts;

    if (quote === 'USDT') {
      return { symbol: base as CryptoSymbol, currency: 'USDT' };
    }

    if (quote === 'INR') {
      return { symbol: base as CryptoSymbol, currency: 'INR' };
    }

    return null;
  }
}
