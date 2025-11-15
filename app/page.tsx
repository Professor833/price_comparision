'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle } from 'lucide-react';
import { usePriceData } from '@/hooks/usePriceData';
import { useExchangeStatus } from '@/hooks/useExchangeStatus';
import { PriceCard } from '@/components/price-card';
import { SearchBar } from '@/components/search-bar';
import { ExchangeStatus } from '@/components/exchange-status';
import { SUPPORTED_SYMBOLS, SUPPORTED_CURRENCIES, type Currency } from '@/lib/types';

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | 'ALL'>('ALL');

  const { comparisons, isConnected, error } = usePriceData(SUPPORTED_SYMBOLS, SUPPORTED_CURRENCIES);
  const { statuses } = useExchangeStatus();

  const filteredComparisons = useMemo(() => {
    return Array.from(comparisons.values()).filter((comparison) => {
      const matchesSearch = comparison.symbol.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCurrency = selectedCurrency === 'ALL' || comparison.currency === selectedCurrency;
      return matchesSearch && matchesCurrency;
    });
  }, [comparisons, searchQuery, selectedCurrency]);

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-4"
        >
          <h1 className="text-4xl md:text-6xl font-bold">
            <span className="gradient-text">Crypto Price</span>
            <br />
            <span className="text-white">Aggregator</span>
          </h1>
          <p className="text-gray-400 text-lg">
            Real-time cryptocurrency price comparison across multiple exchanges
          </p>
        </motion.header>

        {/* Exchange Status */}
        <ExchangeStatus statuses={statuses} />

        {/* Search Bar */}
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCurrency={selectedCurrency}
          onCurrencyChange={setSelectedCurrency}
        />

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-loss/10 border border-loss/30 rounded-lg p-4 flex items-center gap-3"
          >
            <AlertCircle className="h-5 w-5 text-loss" />
            <div>
              <p className="text-loss font-semibold">Connection Error</p>
              <p className="text-gray-400 text-sm">{error.message}</p>
            </div>
          </motion.div>
        )}

        {/* Loading State */}
        {!isConnected && !error && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="h-12 w-12 text-binance animate-spin" />
            <p className="text-gray-400">Connecting to exchanges...</p>
          </div>
        )}

        {/* Price Cards Grid */}
        {isConnected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredComparisons.length > 0 ? (
              filteredComparisons.map((comparison) => (
                <PriceCard
                  key={`${comparison.symbol}_${comparison.currency}`}
                  comparison={comparison}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-20">
                <p className="text-gray-400 text-lg">
                  {searchQuery || selectedCurrency !== 'ALL'
                    ? 'No cryptocurrencies match your filters'
                    : 'Waiting for price data...'}
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* Footer */}
        <footer className="text-center text-gray-500 text-sm py-8">
          <p>
            Real-time data from Binance, CoinDCX, and CoinSwitch
          </p>
          <p className="mt-2">
            Prices update automatically via WebSocket connections
          </p>
        </footer>
      </div>
    </main>
  );
}
