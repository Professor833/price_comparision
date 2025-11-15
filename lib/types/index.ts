export type Currency = 'USDT' | 'INR';

export type CryptoSymbol = 'BTC' | 'ETH' | 'LTC' | 'SOL' | 'USDT' | 'USDC' | 'MATIC';

export type ExchangeName = 'binance' | 'coindcx' | 'coinswitch';

export interface PriceData {
  exchange: ExchangeName;
  symbol: CryptoSymbol;
  currency: Currency;
  price: number;
  timestamp: number;
  volume24h?: number;
  change24h?: number;
  high24h?: number;
  low24h?: number;
}

export interface ExchangeAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  onPriceUpdate(callback: (data: PriceData) => void): void;
  getConnectionStatus(): ConnectionStatus;
}

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

export interface ExchangeStatus {
  exchange: ExchangeName;
  status: ConnectionStatus;
  lastUpdate?: number;
  error?: string;
}

export interface PriceComparison {
  symbol: CryptoSymbol;
  currency: Currency;
  prices: PriceData[];
  lowestPrice?: PriceData;
  highestPrice?: PriceData;
  averagePrice?: number;
  priceSpread?: number;
  lastUpdate: number;
}

export interface SymbolPair {
  symbol: CryptoSymbol;
  currency: Currency;
}

export const SUPPORTED_SYMBOLS: CryptoSymbol[] = ['BTC', 'ETH', 'LTC', 'SOL', 'USDT', 'USDC', 'MATIC'];

export const SUPPORTED_CURRENCIES: Currency[] = ['USDT', 'INR'];

export const EXCHANGES: ExchangeName[] = ['binance', 'coindcx', 'coinswitch'];
