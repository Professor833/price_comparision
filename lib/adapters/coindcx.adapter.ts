import { io, Socket } from 'socket.io-client';
import type { ExchangeAdapter, PriceData, ConnectionStatus, CryptoSymbol } from '@/lib/types';

interface CoinDCXPriceData {
  market: string;
  price: number;
  volume: number;
  change_24_hour?: number;
  high?: number;
  low?: number;
  timestamp?: number;
}

export class CoinDCXAdapter implements ExchangeAdapter {
  private socket: Socket | null = null;
  private subscribedSymbols: Set<string> = new Set();
  private priceCallback: ((data: PriceData) => void) | null = null;
  private status: ConnectionStatus = 'disconnected';
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private readonly COINDCX_WS_URL = 'wss://stream.coindcx.com';

  async connect(): Promise<void> {
    if (this.socket?.connected) {
      console.log('[CoinDCX] Already connected');
      return;
    }

    this.status = 'connecting';
    console.log('[CoinDCX] Connecting to Socket.io...');

    return new Promise((resolve, reject) => {
      try {
        this.socket = io(this.COINDCX_WS_URL, {
          transports: ['websocket'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: this.maxReconnectAttempts,
        });

        this.socket.on('connect', () => {
          console.log('[CoinDCX] Socket.io connected');
          this.status = 'connected';
          this.reconnectAttempts = 0;

          // Resubscribe to all symbols on reconnection
          if (this.subscribedSymbols.size > 0) {
            this.subscribedSymbols.forEach(symbol => {
              this.subscribeToMarket(symbol);
            });
          }

          resolve();
        });

        this.socket.on('price_update', (data: CoinDCXPriceData) => {
          this.handlePriceUpdate(data);
        });

        this.socket.on('disconnect', (reason) => {
          console.log('[CoinDCX] Disconnected:', reason);
          this.status = 'disconnected';
        });

        this.socket.on('connect_error', (error) => {
          console.error('[CoinDCX] Connection error:', error);
          this.status = 'error';
          this.reconnectAttempts++;

          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            reject(error);
          }
        });

        this.socket.on('error', (error) => {
          console.error('[CoinDCX] Socket error:', error);
          this.status = 'error';
        });

      } catch (error) {
        this.status = 'error';
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    console.log('[CoinDCX] Disconnecting...');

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
        this.subscribeToMarket(symbol);
      }
    });
  }

  unsubscribe(symbols: string[]): void {
    symbols.forEach(symbol => {
      this.subscribedSymbols.delete(symbol);

      if (this.socket?.connected) {
        this.unsubscribeFromMarket(symbol);
      }
    });
  }

  onPriceUpdate(callback: (data: PriceData) => void): void {
    this.priceCallback = callback;
  }

  getConnectionStatus(): ConnectionStatus {
    return this.status;
  }

  private subscribeToMarket(symbol: string): void {
    if (!this.socket?.connected) return;

    // CoinDCX uses market format like "BTCUSDT", "BTCINR"
    const marketSymbol = symbol.toUpperCase();

    this.socket.emit('subscribe', {
      channel: 'ticker',
      market: marketSymbol,
    });

    console.log(`[CoinDCX] Subscribed to ${marketSymbol}`);
  }

  private unsubscribeFromMarket(symbol: string): void {
    if (!this.socket?.connected) return;

    const marketSymbol = symbol.toUpperCase();

    this.socket.emit('unsubscribe', {
      channel: 'ticker',
      market: marketSymbol,
    });

    console.log(`[CoinDCX] Unsubscribed from ${marketSymbol}`);
  }

  private handlePriceUpdate(data: CoinDCXPriceData): void {
    try {
      const symbolPair = this.parseMarket(data.market);

      if (symbolPair && this.priceCallback) {
        const priceData: PriceData = {
          exchange: 'coindcx',
          symbol: symbolPair.symbol,
          currency: symbolPair.currency,
          price: data.price,
          timestamp: data.timestamp || Date.now(),
          volume24h: data.volume,
          change24h: data.change_24_hour,
          high24h: data.high,
          low24h: data.low,
        };

        this.priceCallback(priceData);
      }
    } catch (error) {
      console.error('[CoinDCX] Error handling price update:', error);
    }
  }

  private parseMarket(market: string): { symbol: CryptoSymbol; currency: 'USDT' | 'INR' } | null {
    const upper = market.toUpperCase();

    if (upper.endsWith('USDT')) {
      const symbol = upper.replace('USDT', '') as CryptoSymbol;
      return { symbol, currency: 'USDT' };
    }

    if (upper.endsWith('INR')) {
      const symbol = upper.replace('INR', '') as CryptoSymbol;
      return { symbol, currency: 'INR' };
    }

    return null;
  }
}
