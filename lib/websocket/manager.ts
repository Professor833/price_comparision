import { BinanceAdapter } from '@/lib/adapters/binance.adapter';
import { CoinDCXAdapter } from '@/lib/adapters/coindcx.adapter';
import { CoinSwitchAdapter } from '@/lib/adapters/coinswitch.adapter';
import type {
  ExchangeAdapter,
  PriceData,
  ExchangeName,
  CryptoSymbol,
  Currency,
  PriceComparison,
  ExchangeStatus,
} from '@/lib/types';

interface PriceCacheKey {
  symbol: CryptoSymbol;
  currency: Currency;
}

export class WebSocketManager {
  private adapters: Map<ExchangeName, ExchangeAdapter>;
  private priceCache: Map<string, Map<ExchangeName, PriceData>>;
  private updateCallbacks: Set<(data: PriceData) => void>;
  private statusCallbacks: Set<(status: ExchangeStatus) => void>;
  private initialized: boolean = false;

  constructor() {
    this.adapters = new Map();
    this.priceCache = new Map();
    this.updateCallbacks = new Set();
    this.statusCallbacks = new Set();
  }

  async initializeAdapters(): Promise<void> {
    if (this.initialized) {
      console.log('[Manager] Already initialized');
      return;
    }

    console.log('[Manager] Initializing adapters...');

    // Create adapter instances
    const binance = new BinanceAdapter();
    const coindcx = new CoinDCXAdapter();
    const coinswitch = new CoinSwitchAdapter();

    this.adapters.set('binance', binance);
    this.adapters.set('coindcx', coindcx);
    this.adapters.set('coinswitch', coinswitch);

    // Set up price update callbacks
    binance.onPriceUpdate((data) => this.handlePriceUpdate(data));
    coindcx.onPriceUpdate((data) => this.handlePriceUpdate(data));
    coinswitch.onPriceUpdate((data) => this.handlePriceUpdate(data));

    // Connect to all adapters
    const connectionPromises = Array.from(this.adapters.entries()).map(
      async ([name, adapter]) => {
        try {
          await adapter.connect();
          this.notifyStatusChange({
            exchange: name,
            status: 'connected',
            lastUpdate: Date.now(),
          });
          console.log(`[Manager] ${name} connected successfully`);
        } catch (error) {
          console.error(`[Manager] Failed to connect to ${name}:`, error);
          this.notifyStatusChange({
            exchange: name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Connection failed',
          });
        }
      }
    );

    await Promise.allSettled(connectionPromises);
    this.initialized = true;
    console.log('[Manager] All adapters initialized');
  }

  subscribeToSymbols(symbols: CryptoSymbol[], currencies: Currency[]): void {
    const pairs: string[] = [];

    symbols.forEach(symbol => {
      currencies.forEach(currency => {
        pairs.push(`${symbol}${currency}`);
      });
    });

    console.log(`[Manager] Subscribing to pairs:`, pairs);

    this.adapters.forEach((adapter, name) => {
      try {
        // Binance only has USDT pairs
        if (name === 'binance') {
          const usdtPairs = symbols.map(s => `${s}USDT`);
          adapter.subscribe(usdtPairs);
        } else {
          // CoinDCX and CoinSwitch support both USDT and INR
          adapter.subscribe(pairs);
        }
      } catch (error) {
        console.error(`[Manager] Error subscribing to ${name}:`, error);
      }
    });
  }

  unsubscribeFromSymbols(symbols: CryptoSymbol[], currencies: Currency[]): void {
    const pairs: string[] = [];

    symbols.forEach(symbol => {
      currencies.forEach(currency => {
        pairs.push(`${symbol}${currency}`);
      });
    });

    this.adapters.forEach((adapter) => {
      try {
        adapter.unsubscribe(pairs);
      } catch (error) {
        console.error('[Manager] Error unsubscribing:', error);
      }
    });
  }

  onPriceUpdate(callback: (data: PriceData) => void): void {
    this.updateCallbacks.add(callback);
  }

  offPriceUpdate(callback: (data: PriceData) => void): void {
    this.updateCallbacks.delete(callback);
  }

  onStatusChange(callback: (status: ExchangeStatus) => void): void {
    this.statusCallbacks.add(callback);
  }

  offStatusChange(callback: (status: ExchangeStatus) => void): void {
    this.statusCallbacks.delete(callback);
  }

  getPriceComparison(symbol: CryptoSymbol, currency: Currency): PriceComparison | null {
    const key = this.getCacheKey(symbol, currency);
    const prices = this.priceCache.get(key);

    if (!prices || prices.size === 0) {
      return null;
    }

    const priceArray = Array.from(prices.values());
    const validPrices = priceArray.filter(p => p.price > 0);

    if (validPrices.length === 0) {
      return null;
    }

    const lowestPrice = validPrices.reduce((min, p) =>
      p.price < min.price ? p : min
    );

    const highestPrice = validPrices.reduce((max, p) =>
      p.price > max.price ? p : max
    );

    const averagePrice =
      validPrices.reduce((sum, p) => sum + p.price, 0) / validPrices.length;

    const priceSpread = highestPrice.price - lowestPrice.price;

    const lastUpdate = Math.max(...validPrices.map(p => p.timestamp));

    return {
      symbol,
      currency,
      prices: priceArray,
      lowestPrice,
      highestPrice,
      averagePrice,
      priceSpread,
      lastUpdate,
    };
  }

  getAllPrices(): PriceData[] {
    const allPrices: PriceData[] = [];

    this.priceCache.forEach((exchangePrices) => {
      exchangePrices.forEach((price) => {
        allPrices.push(price);
      });
    });

    return allPrices;
  }

  getExchangeStatuses(): ExchangeStatus[] {
    return Array.from(this.adapters.entries()).map(([name, adapter]) => ({
      exchange: name,
      status: adapter.getConnectionStatus(),
      lastUpdate: Date.now(),
    }));
  }

  async disconnect(): Promise<void> {
    console.log('[Manager] Disconnecting all adapters...');

    const disconnectPromises = Array.from(this.adapters.values()).map(
      (adapter) => adapter.disconnect()
    );

    await Promise.allSettled(disconnectPromises);

    this.adapters.clear();
    this.priceCache.clear();
    this.updateCallbacks.clear();
    this.statusCallbacks.clear();
    this.initialized = false;

    console.log('[Manager] All adapters disconnected');
  }

  private handlePriceUpdate(data: PriceData): void {
    // Update cache
    const key = this.getCacheKey(data.symbol, data.currency);

    if (!this.priceCache.has(key)) {
      this.priceCache.set(key, new Map());
    }

    this.priceCache.get(key)!.set(data.exchange, data);

    // Notify all callbacks
    this.updateCallbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('[Manager] Error in update callback:', error);
      }
    });
  }

  private notifyStatusChange(status: ExchangeStatus): void {
    this.statusCallbacks.forEach(callback => {
      try {
        callback(status);
      } catch (error) {
        console.error('[Manager] Error in status callback:', error);
      }
    });
  }

  private getCacheKey(symbol: CryptoSymbol, currency: Currency): string {
    return `${symbol}_${currency}`;
  }
}

// Singleton instance for server-side usage
let managerInstance: WebSocketManager | null = null;

export function getWebSocketManager(): WebSocketManager {
  if (!managerInstance) {
    managerInstance = new WebSocketManager();
  }
  return managerInstance;
}
