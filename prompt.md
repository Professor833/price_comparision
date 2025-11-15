Build a real-time crypto price aggregator web application with a modern UI inspired by Binance and Ethereum's design systems. The app should compare cryptocurrency prices across multiple exchanges using WebSocket connections.

## TECH STACK
- **Frontend**: Next.js 14+ (App Router), React 18+, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes with WebSocket support OR Express.js server with Socket.io
- **State Management**: Zustand or React Context
- **UI Components**: shadcn/ui components for modern design
- **WebSocket Client**: ws library for Node.js

## CORE REQUIREMENTS

### 1. SUPPORTED EXCHANGES & ASSETS
Integrate WebSocket APIs from:
- **Binance**: wss://stream.binance.com:9443
- **CoinDCX**: Uses Socket.io v2.4.0
- **CoinSwitch**: Uses Socket.io with namespace '/pro/realtime-rates-socket/spot'

Track these assets in both USDT and INR pairs:
- BTC (Bitcoin)
- ETH (Ethereum)
- LTC (Litecoin)
- SOL (Solana)
- USDT (Tether)
- USDC (USD Coin)
- MATIC (Polygon)

### 2. ARCHITECTURE - ADAPTER PATTERN
Implement the Adapter Pattern for exchange integrations:
```typescript
interface ExchangeAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  onPriceUpdate(callback: (data: PriceData) => void): void;
}

interface PriceData {
  exchange: string;
  symbol: string;
  currency: 'USDT' | 'INR';
  price: number;
  timestamp: number;
  volume24h?: number;
  change24h?: number;
}
```

Create separate adapters:
- `BinanceAdapter` - Connects to Binance WebSocket streams (ticker streams)
- `CoinDCXAdapter` - Connects using Socket.io client
- `CoinSwitchAdapter` - Connects using Socket.io with namespace

### 3. WEBSOCKET INTEGRATION DETAILS

**Binance WebSocket:**
- Endpoint: `wss://stream.binance.com:9443/stream`
- Subscribe to individual symbol ticker: `<symbol>@ticker` (e.g., `btcusdt@ticker`)
- Use combined streams: `/stream?streams=btcusdt@ticker/ethusdt@ticker`
- Response includes: lastPrice, volume24h, priceChange24h

**CoinDCX WebSocket:**
- Uses Socket.io v2.4.0
- Connect with proper namespace and transports
- Subscribe to pair updates for both USDT and INR markets
- Emit subscribe events with pair information

**CoinSwitch WebSocket:**
- Uses Socket.io with path: `/pro/realtime-rates-socket/spot`
- Namespace multiplexing required
- Subscribe with event 'subscribe' and pair data

### 4. FRONTEND FEATURES

**Search & Filter:**
- Search bar with autocomplete for assets
- Quick filters for currency (USDT/INR)
- Sorting options (price, volume, change%)

**Price Comparison Display:**
- Card-based layout showing each asset
- Display prices from all exchanges side-by-side
- Highlight lowest price in green, highest in red
- Real-time updates with smooth animations
- Show 24h price change percentage
- Volume indicators

**Modern UI Elements:**
- Dark theme with gradient accents (Binance-inspired)
- Glassmorphism effects (Ethereum-inspired)
- Responsive design (mobile-first)
- Loading skeletons for data fetching
- WebSocket connection status indicators
- Price change animations with color transitions

### 5. BACKEND STRUCTURE

Create a WebSocket manager service:
```typescript
class WebSocketManager {
  private adapters: Map<string, ExchangeAdapter>;
  private priceCache: Map<string, PriceData[]>;

  async initializeAdapters(): Promise<void>;
  broadcastPriceUpdate(data: PriceData): void;
  getLowestPrice(symbol: string, currency: string): PriceData;
  getHighestPrice(symbol: string, currency: string): PriceData;
}
```

### 6. DATA FLOW
1. Backend connects to all exchange WebSockets on server start
2. Adapters normalize incoming data to common PriceData format
3. Price updates broadcast to connected frontend clients via Socket.io
4. Frontend updates UI in real-time with optimistic updates
5. Implement price caching and fallback mechanisms

### 7. ERROR HANDLING & RECONNECTION
- Automatic reconnection logic with exponential backoff
- Display connection status for each exchange
- Graceful degradation if one exchange is down
- Error logging and monitoring

### 8. PERFORMANCE OPTIMIZATIONS
- Debounce rapid price updates (max 100ms interval)
- Virtual scrolling for large asset lists
- Memoization for price comparisons
- WebSocket connection pooling

### 9. CODE ORGANIZATION
/src
/app (Next.js app directory)
/api
/ws (WebSocket API routes)
/components
/ui (shadcn components)
/price-card
/search-bar
/exchange-status
/lib
/adapters
binance.adapter.ts
coindcx.adapter.ts
coinswitch.adapter.ts
/websocket
manager.ts
/types
index.ts
/hooks
usePriceData.ts
useExchangeStatus.ts

### 10. STYLING GUIDELINES
- Use Tailwind with custom color palette:
  - Primary: Binance yellow (#F0B90B) and Ethereum purple (#627EEA)
  - Background: Dark gradients (#0B0E11 to #161A1E)
  - Text: White/Gray scale
  - Accents: Green for gains, Red for losses
- Animations: Framer Motion for smooth transitions
- Typography: Inter or Space Grotesk font

## DELIVERABLES
1. Fully functional Next.js application
2. WebSocket adapters for all three exchanges
3. Real-time price comparison interface
4. Responsive design working on mobile and desktop
5. README with setup instructions
6. Environment variables template

## CONSTRAINTS
- Clean, minimal code - no unnecessary abstractions
- TypeScript strict mode enabled
- Proper error boundaries
- No external state management if React Context suffices
- Self-documenting code (minimal comments)

Start by setting up the project structure, then implement the Binance adapter first as a proof of concept, followed by the other adapters.