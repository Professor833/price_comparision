'use client';

import { Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { Currency } from '@/lib/types';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCurrency: Currency | 'ALL';
  onCurrencyChange: (currency: Currency | 'ALL') => void;
}

export function SearchBar({
  searchQuery,
  onSearchChange,
  selectedCurrency,
  onCurrencyChange,
}: SearchBarProps) {
  return (
    <div className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm border border-gray-700/50 rounded-lg p-6">
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search cryptocurrencies..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-binance"
          />
        </div>

        {/* Currency Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <div className="flex gap-2">
            {(['ALL', 'USDT', 'INR'] as const).map((currency) => (
              <Badge
                key={currency}
                variant={selectedCurrency === currency ? 'default' : 'outline'}
                className={`cursor-pointer transition-all ${
                  selectedCurrency === currency
                    ? 'bg-gradient-to-r from-binance to-ethereum text-white'
                    : 'hover:bg-gray-700'
                }`}
                onClick={() => onCurrencyChange(currency)}
              >
                {currency}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
