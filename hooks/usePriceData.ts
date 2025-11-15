'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { WebSocketClient } from '@/lib/websocket/client';
import type { PriceData, CryptoSymbol, Currency, PriceComparison } from '@/lib/types';

interface UsePriceDataReturn {
  prices: Map<string, Map<string, PriceData>>;
  comparisons: Map<string, PriceComparison>;
  isConnected: boolean;
  error: Error | null;
  getComparison: (symbol: CryptoSymbol, currency: Currency) => PriceComparison | null;
}

export function usePriceData(symbols: CryptoSymbol[], currencies: Currency[]): UsePriceDataReturn {
  const [prices, setPrices] = useState<Map<string, Map<string, PriceData>>>(new Map());
  const [comparisons, setComparisons] = useState<Map<string, PriceComparison>>(new Map());
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const clientRef = useRef<WebSocketClient | null>(null);

  useEffect(() => {
    const client = new WebSocketClient({
      pollingInterval: 100, // Poll every 100ms for real-time feel
      onPriceUpdate: (data: PriceData) => {
        setPrices(prev => {
          const newPrices = new Map(prev);
          const key = `${data.symbol}_${data.currency}`;

          if (!newPrices.has(key)) {
            newPrices.set(key, new Map());
          }

          newPrices.get(key)!.set(data.exchange, data);
          return newPrices;
        });
      },
      onError: (err: Error) => {
        console.error('[usePriceData] Error:', err);
        setError(err);
        setIsConnected(false);
      },
    });

    clientRef.current = client;

    client.connect()
      .then(() => {
        setIsConnected(true);
        setError(null);
      })
      .catch(err => {
        console.error('[usePriceData] Connection failed:', err);
        setError(err);
        setIsConnected(false);
      });

    return () => {
      client.disconnect();
      clientRef.current = null;
    };
  }, []);

  // Update comparisons when prices change
  useEffect(() => {
    const newComparisons = new Map<string, PriceComparison>();

    prices.forEach((exchangePrices, key) => {
      const priceArray = Array.from(exchangePrices.values());

      if (priceArray.length > 0) {
        const firstPrice = priceArray[0];
        const validPrices = priceArray.filter(p => p.price > 0);

        if (validPrices.length > 0) {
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

          newComparisons.set(key, {
            symbol: firstPrice.symbol,
            currency: firstPrice.currency,
            prices: priceArray,
            lowestPrice,
            highestPrice,
            averagePrice,
            priceSpread,
            lastUpdate,
          });
        }
      }
    });

    setComparisons(newComparisons);
  }, [prices]);

  const getComparison = useCallback((symbol: CryptoSymbol, currency: Currency): PriceComparison | null => {
    const key = `${symbol}_${currency}`;
    return comparisons.get(key) || null;
  }, [comparisons]);

  return {
    prices,
    comparisons,
    isConnected,
    error,
    getComparison,
  };
}
