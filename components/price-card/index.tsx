'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { PriceComparison } from '@/lib/types';
import { cn } from '@/lib/utils/cn';

interface PriceCardProps {
  comparison: PriceComparison;
}

export function PriceCard({ comparison }: PriceCardProps) {
  const { symbol, currency, prices, lowestPrice, highestPrice, averagePrice, priceSpread } = comparison;

  const formatPrice = (price: number) => {
    if (currency === 'INR') {
      return `₹${price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return `$${price.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  };

  const formatChange = (change?: number) => {
    if (!change) return null;
    const isPositive = change >= 0;
    return (
      <div className={cn('flex items-center gap-1 text-sm', isPositive ? 'text-profit' : 'text-loss')}>
        {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        <span>{isPositive ? '+' : ''}{change.toFixed(2)}%</span>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm border-gray-700/50 hover:border-binance/50 transition-all duration-300">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-binance to-ethereum">
                {symbol}
              </span>
              <span className="text-gray-400 text-lg">/ {currency}</span>
            </CardTitle>
            <Activity className="h-5 w-5 text-binance animate-pulse-glow" />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Average Price */}
          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/30">
            <div className="text-xs text-gray-400 mb-1">Average Price</div>
            <div className="text-3xl font-bold text-white">
              {averagePrice ? formatPrice(averagePrice) : 'N/A'}
            </div>
            {priceSpread && priceSpread > 0 && (
              <div className="text-xs text-gray-400 mt-1">
                Spread: {formatPrice(priceSpread)}
              </div>
            )}
          </div>

          {/* Exchange Prices */}
          <div className="space-y-2">
            {prices.map((price) => {
              const isLowest = lowestPrice && price.exchange === lowestPrice.exchange && price.price === lowestPrice.price;
              const isHighest = highestPrice && price.exchange === highestPrice.exchange && price.price === highestPrice.price;

              return (
                <motion.div
                  key={price.exchange}
                  className={cn(
                    'flex items-center justify-between p-3 rounded-md border transition-all',
                    isLowest && 'bg-profit/10 border-profit/30',
                    isHighest && 'bg-loss/10 border-loss/30',
                    !isLowest && !isHighest && 'bg-gray-800/30 border-gray-700/30'
                  )}
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant={isLowest ? 'success' : isHighest ? 'error' : 'outline'}
                      className="uppercase min-w-[90px] justify-center"
                    >
                      {price.exchange}
                    </Badge>
                    <div>
                      <div className="text-lg font-semibold text-white">
                        {formatPrice(price.price)}
                      </div>
                      {price.volume24h && (
                        <div className="text-xs text-gray-400">
                          Vol: {price.volume24h.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    {formatChange(price.change24h)}
                    {isLowest && <span className="text-xs text-profit mt-1">Best Price</span>}
                    {isHighest && <span className="text-xs text-loss mt-1">Highest</span>}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Last Update */}
          <div className="text-xs text-gray-500 text-center">
            Last updated: {new Date(comparison.lastUpdate).toLocaleTimeString()}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
