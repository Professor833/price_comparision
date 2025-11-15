import type { PriceData, ExchangeStatus } from '@/lib/types';

interface WebSocketClientConfig {
  pollingInterval?: number;
  onPriceUpdate?: (data: PriceData) => void;
  onStatusUpdate?: (statuses: ExchangeStatus[]) => void;
  onError?: (error: Error) => void;
}

export class WebSocketClient {
  private pollingInterval: number;
  private intervalId: NodeJS.Timeout | null = null;
  private onPriceUpdate?: (data: PriceData) => void;
  private onStatusUpdate?: (statuses: ExchangeStatus[]) => void;
  private onError?: (error: Error) => void;
  private lastPrices: Map<string, PriceData> = new Map();

  constructor(config: WebSocketClientConfig = {}) {
    this.pollingInterval = config.pollingInterval || 1000;
    this.onPriceUpdate = config.onPriceUpdate;
    this.onStatusUpdate = config.onStatusUpdate;
    this.onError = config.onError;
  }

  async connect(): Promise<void> {
    console.log('[Client] Connecting to WebSocket API...');

    try {
      // Initialize the WebSocket manager on the server
      const response = await fetch('/api/ws');
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to connect');
      }

      // Start polling for updates
      this.startPolling();

      console.log('[Client] Connected successfully');
    } catch (error) {
      console.error('[Client] Connection error:', error);
      if (this.onError) {
        this.onError(error instanceof Error ? error : new Error('Connection failed'));
      }
      throw error;
    }
  }

  disconnect(): void {
    console.log('[Client] Disconnecting...');
    this.stopPolling();
    this.lastPrices.clear();
  }

  private startPolling(): void {
    if (this.intervalId) {
      return;
    }

    this.intervalId = setInterval(async () => {
      try {
        const response = await fetch('/api/ws');
        const result = await response.json();

        if (result.success && result.data) {
          const { prices, statuses } = result.data;

          // Process price updates
          if (prices && Array.isArray(prices)) {
            prices.forEach((price: PriceData) => {
              const key = `${price.exchange}_${price.symbol}_${price.currency}`;
              const lastPrice = this.lastPrices.get(key);

              // Only notify if price has changed
              if (!lastPrice || lastPrice.price !== price.price || lastPrice.timestamp !== price.timestamp) {
                this.lastPrices.set(key, price);
                if (this.onPriceUpdate) {
                  this.onPriceUpdate(price);
                }
              }
            });
          }

          // Process status updates
          if (statuses && Array.isArray(statuses) && this.onStatusUpdate) {
            this.onStatusUpdate(statuses);
          }
        }
      } catch (error) {
        console.error('[Client] Polling error:', error);
        if (this.onError) {
          this.onError(error instanceof Error ? error : new Error('Polling failed'));
        }
      }
    }, this.pollingInterval);
  }

  private stopPolling(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  async subscribe(symbols: string[], currencies: string[]): Promise<void> {
    try {
      const response = await fetch('/api/ws', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'subscribe',
          symbols,
          currencies,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Subscription failed');
      }
    } catch (error) {
      console.error('[Client] Subscribe error:', error);
      if (this.onError) {
        this.onError(error instanceof Error ? error : new Error('Subscription failed'));
      }
      throw error;
    }
  }

  async unsubscribe(symbols: string[], currencies: string[]): Promise<void> {
    try {
      const response = await fetch('/api/ws', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'unsubscribe',
          symbols,
          currencies,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Unsubscribe failed');
      }
    } catch (error) {
      console.error('[Client] Unsubscribe error:', error);
      if (this.onError) {
        this.onError(error instanceof Error ? error : new Error('Unsubscribe failed'));
      }
      throw error;
    }
  }
}
