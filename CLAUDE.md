# CLAUDE.md - AI Assistant Guide

This document provides comprehensive guidance for AI assistants (like Claude) working on this cryptocurrency price aggregator project. It explains the codebase structure, architectural patterns, development workflows, and conventions to follow.

## Project Overview

**Name**: Crypto Price Aggregator
**Type**: Real-time cryptocurrency price comparison web application
**Framework**: Next.js 14 (App Router) with TypeScript
**Architecture**: Adapter Pattern for exchange integrations

### Purpose

This application aggregates real-time cryptocurrency prices from multiple exchanges (Binance, CoinDCX, CoinSwitch) using WebSocket connections and displays them in a unified, user-friendly interface for price comparison.

## Technology Stack

### Core Technologies

- **Next.js 14+**: React framework with App Router
- **React 18+**: UI library
- **TypeScript 5+**: Type-safe JavaScript
- **Tailwind CSS 4+**: Utility-first CSS framework
- **Zustand 5+**: Lightweight state management

### Key Dependencies

- **ws**: WebSocket client for Node.js (Binance integration)
- **socket.io-client**: Socket.io client (CoinDCX, CoinSwitch)
- **framer-motion**: Animation library
- **lucide-react**: Icon library
- **class-variance-authority**: CVA for component variants
- **clsx + tailwind-merge**: Utility for class names

## Codebase Structure

```
/
├── app/                          # Next.js App Router directory
│   ├── api/                      # API routes
│   │   └── ws/                   # WebSocket API endpoint
│   │       └── route.ts          # GET/POST handlers for price data
│   ├── globals.css               # Global styles and Tailwind directives
│   ├── layout.tsx                # Root layout with fonts and metadata
│   └── page.tsx                  # Main homepage component
│
├── components/                   # React components
│   ├── ui/                       # Base reusable UI components
│   │   ├── card.tsx              # Card component variants
│   │   ├── input.tsx             # Input component
│   │   └── badge.tsx             # Badge component with variants
│   ├── price-card/               # Price comparison card
│   │   └── index.tsx             # Displays price data from exchanges
│   ├── search-bar/               # Search and filter component
│   │   └── index.tsx             # Search input and currency filters
│   └── exchange-status/          # Exchange connection status
│       └── index.tsx             # Real-time status indicators
│
├── lib/                          # Core business logic
│   ├── adapters/                 # Exchange adapter implementations
│   │   ├── binance.adapter.ts    # Binance WebSocket adapter
│   │   ├── coindcx.adapter.ts    # CoinDCX Socket.io adapter
│   │   └── coinswitch.adapter.ts # CoinSwitch Socket.io adapter
│   ├── websocket/                # WebSocket management
│   │   ├── manager.ts            # Server-side WebSocket manager
│   │   └── client.ts             # Client-side WebSocket client
│   ├── types/                    # TypeScript type definitions
│   │   └── index.ts              # All shared types and interfaces
│   └── utils/                    # Utility functions
│       └── cn.ts                 # Class name utility (clsx + twMerge)
│
├── hooks/                        # Custom React hooks
│   ├── usePriceData.ts           # Hook for price data management
│   └── useExchangeStatus.ts      # Hook for exchange status
│
├── public/                       # Static assets
│
├── node_modules/                 # Dependencies (gitignored)
│
├── package.json                  # Project dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── tailwind.config.ts            # Tailwind CSS configuration
├── postcss.config.mjs            # PostCSS configuration
├── next.config.ts                # Next.js configuration
├── .gitignore                    # Git ignore rules
├── .env.example                  # Environment variables template
├── README.md                     # User-facing documentation
├── CLAUDE.md                     # This file - AI assistant guide
└── prompt.md                     # Original project specification
```

## Architectural Patterns

### 1. Adapter Pattern

**Purpose**: Standardize communication with different exchange WebSocket APIs

**Implementation**:

All exchange adapters implement the `ExchangeAdapter` interface:

```typescript
interface ExchangeAdapter {
  connect(): Promise<void>;           // Establish WebSocket connection
  disconnect(): Promise<void>;        // Close connection gracefully
  subscribe(symbols: string[]): void; // Subscribe to price updates
  unsubscribe(symbols: string[]): void; // Unsubscribe from updates
  onPriceUpdate(callback: (data: PriceData) => void): void; // Register callback
  getConnectionStatus(): ConnectionStatus; // Get current status
}
```

**Adapters**:

1. **BinanceAdapter** (`lib/adapters/binance.adapter.ts`)
   - Uses native WebSocket (`ws` library)
   - Combined streams endpoint: `wss://stream.binance.com:9443/stream`
   - Ticker format: `<symbol>@ticker`
   - Only supports USDT pairs (Binance doesn't have INR)

2. **CoinDCXAdapter** (`lib/adapters/coindcx.adapter.ts`)
   - Uses Socket.io client v2.4.0
   - Endpoint: `wss://stream.coindcx.com`
   - Supports both USDT and INR pairs
   - Event-based: subscribes via `subscribe` event

3. **CoinSwitchAdapter** (`lib/adapters/coinswitch.adapter.ts`)
   - Uses Socket.io with namespace
   - Path: `/pro/realtime-rates-socket/spot`
   - Supports both USDT and INR pairs
   - Pair format: `BTC/USDT`, `BTC/INR`

### 2. Manager Pattern

**WebSocketManager** (`lib/websocket/manager.ts`)

Centralized service that:
- Manages all exchange adapters
- Maintains price cache (Map of Maps)
- Broadcasts updates to subscribers
- Provides price comparison logic
- Handles reconnection and error recovery

**Key Methods**:
- `initializeAdapters()`: Connect to all exchanges
- `subscribeToSymbols()`: Subscribe to trading pairs
- `getPriceComparison()`: Get aggregated price data
- `onPriceUpdate()`: Register update callbacks

### 3. Custom Hooks Pattern

**usePriceData** (`hooks/usePriceData.ts`)
- Manages WebSocket client lifecycle
- Stores prices in nested Map structure
- Computes price comparisons (lowest, highest, average, spread)
- Provides memoized `getComparison()` function

**useExchangeStatus** (`hooks/useExchangeStatus.ts`)
- Polls exchange status every 5 seconds
- Displays connection health (connected, connecting, disconnected, error)

## Data Flow

### Server-Side (Backend)

1. **API Route Initialization** (`app/api/ws/route.ts`):
   - GET request triggers WebSocket manager initialization
   - Manager creates adapter instances
   - Adapters connect to exchanges
   - Subscriptions to all supported symbols/currencies

2. **Price Updates**:
   - Exchange sends WebSocket message
   - Adapter parses and normalizes to `PriceData` format
   - Adapter invokes registered callback
   - Manager updates price cache
   - Manager broadcasts to all subscribers

### Client-Side (Frontend)

1. **Component Mounting** (`app/page.tsx`):
   - `usePriceData` hook initializes WebSocketClient
   - Client fetches `/api/ws` to initialize server
   - Client polls `/api/ws` every 100ms for updates

2. **Price Display**:
   - Hook updates `prices` state on each poll
   - `comparisons` computed from prices
   - PriceCard components re-render with new data
   - Framer Motion animates changes

## Type System

### Core Types (`lib/types/index.ts`)

```typescript
type Currency = 'USDT' | 'INR';
type CryptoSymbol = 'BTC' | 'ETH' | 'LTC' | 'SOL' | 'USDT' | 'USDC' | 'MATIC';
type ExchangeName = 'binance' | 'coindcx' | 'coinswitch';
type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

interface PriceData {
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

interface PriceComparison {
  symbol: CryptoSymbol;
  currency: Currency;
  prices: PriceData[];
  lowestPrice?: PriceData;
  highestPrice?: PriceData;
  averagePrice?: number;
  priceSpread?: number;
  lastUpdate: number;
}
```

## Development Workflows

### Adding a New Exchange

1. Create new adapter in `lib/adapters/`
2. Implement `ExchangeAdapter` interface
3. Add exchange name to `ExchangeName` type
4. Update `WebSocketManager` to include new adapter
5. Test connection and data normalization

### Adding a New Cryptocurrency

1. Add symbol to `CryptoSymbol` type in `lib/types/index.ts`
2. Add to `SUPPORTED_SYMBOLS` array
3. Ensure all adapters support the symbol
4. No other changes needed (components are type-safe)

### Adding a New Currency Pair

1. Add currency to `Currency` type
2. Add to `SUPPORTED_CURRENCIES` array
3. Update adapters to handle new currency
4. Update SearchBar currency filters

### Modifying UI Components

1. Components use Tailwind CSS + custom classes
2. Follow dark theme palette (defined in `tailwind.config.ts`)
3. Use Framer Motion for animations
4. Use `cn()` utility for conditional classes
5. Maintain glassmorphism aesthetic

## Coding Conventions

### TypeScript

- **Strict mode enabled**: All types must be explicit
- **Interface over Type**: Use `interface` for object shapes
- **Type for unions**: Use `type` for unions and primitives
- **No `any`**: Avoid `any` type, use `unknown` if necessary
- **Async/await**: Prefer async/await over promises

### React

- **Function components**: Use function components with hooks
- **Custom hooks**: Extract reusable logic to hooks
- **Memoization**: Use `useMemo` and `useCallback` for expensive operations
- **Keys**: Always provide unique keys for lists
- **Props destructuring**: Destructure props in function signature

### Naming Conventions

- **Components**: PascalCase (e.g., `PriceCard`, `SearchBar`)
- **Files**: kebab-case for directories, PascalCase for components
- **Hooks**: camelCase starting with `use` (e.g., `usePriceData`)
- **Types**: PascalCase (e.g., `PriceData`, `ExchangeAdapter`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `SUPPORTED_SYMBOLS`)
- **Variables/Functions**: camelCase (e.g., `getPriceComparison`)

### File Organization

- **Index exports**: Use `index.tsx` for main component in directory
- **Colocation**: Keep related files close (components, types, styles)
- **Separation of concerns**: Business logic in `lib/`, UI in `components/`

### Comments

- **Self-documenting code**: Prefer clear naming over comments
- **JSDoc for public APIs**: Document exported functions/interfaces
- **Inline comments**: Only when logic is non-obvious
- **TODO comments**: Use `// TODO:` for future improvements

## Styling System

### Tailwind Configuration

**Custom Colors** (`tailwind.config.ts`):
- `binance`: `#F0B90B` (yellow) - Primary accent
- `ethereum`: `#627EEA` (purple) - Secondary accent
- `profit`: `#10B981` (green) - Price increases
- `loss`: `#EF4444` (red) - Price decreases
- Dark gradients: `#0B0E11` to `#161A1E`

**Custom Classes**:
- `.glass`: Glassmorphism effect
- `.gradient-text`: Gradient text (Binance → Ethereum)
- `.animate-pulse-glow`: Pulsing opacity animation

### Component Styling

- Use `cn()` utility to merge Tailwind classes
- Leverage CVA (Class Variance Authority) for variants
- Maintain consistent spacing (4px grid)
- Responsive breakpoints: `md:` (768px), `lg:` (1024px)

## Error Handling

### Adapter Level

- **Reconnection logic**: Exponential backoff (1s, 2s, 4s, 8s, 16s)
- **Max attempts**: 5 reconnection attempts
- **Graceful degradation**: App works if one exchange is down
- **Status reporting**: Adapters report connection status

### Manager Level

- **Try-catch blocks**: All async operations wrapped
- **Error logging**: Console errors for debugging
- **Callback safety**: Callbacks wrapped in try-catch

### Frontend Level

- **Error boundaries**: Consider adding for production
- **User feedback**: Display connection errors to user
- **Loading states**: Show loading indicators during connection

## Performance Optimizations

### WebSocket

- **Debounced updates**: 100ms polling interval (client)
- **Selective subscriptions**: Only subscribe to needed symbols
- **Connection pooling**: Reuse WebSocket connections
- **Ping/pong**: Keep connections alive (Binance 30s)

### React

- **Memoization**: `useMemo` for expensive computations
- **Callback stability**: `useCallback` for event handlers
- **Virtual DOM**: React handles efficient re-renders
- **Code splitting**: Next.js automatic code splitting

### Data Structures

- **Map over Object**: Use Map for dynamic key lookups
- **Nested Maps**: Efficient price cache (`symbol_currency -> exchange -> PriceData`)
- **Set for subscriptions**: Unique symbol tracking

## Testing Strategy

### Unit Tests (Recommended)

- Test adapters with mock WebSocket responses
- Test manager price comparison logic
- Test utility functions (`cn()`, formatters)

### Integration Tests (Recommended)

- Test adapter → manager → client flow
- Test reconnection logic
- Test error handling

### E2E Tests (Optional)

- Test full user flow (search, filter, view prices)
- Test responsive design
- Test WebSocket disconnection/reconnection

## Common Tasks for AI Assistants

### Debugging Connection Issues

1. Check adapter connection status in console
2. Verify WebSocket URLs and endpoints
3. Check network tab in browser DevTools
4. Verify exchange API hasn't changed

### Updating Price Display

1. Modify `PriceCard` component
2. Update Tailwind classes for styling
3. Ensure TypeScript types are correct
4. Test with different price data

### Adding New Features

1. Review existing patterns in codebase
2. Update types first (`lib/types/index.ts`)
3. Implement backend logic (`lib/`)
4. Create/update UI components
5. Add hooks if needed
6. Update documentation

### Refactoring

1. Ensure TypeScript types remain correct
2. Run `npm run build` to check for errors
3. Maintain existing API contracts
4. Update tests if they exist
5. Document breaking changes

## Deployment Considerations

### Environment Variables

- See `.env.example` for required variables
- No secrets required (public WebSocket endpoints)
- `NODE_ENV` controls production optimizations

### Build Process

```bash
npm run build      # Creates optimized production build
npm start          # Starts production server
```

### Production Checklist

- [ ] Enable error boundaries
- [ ] Add monitoring/logging (e.g., Sentry)
- [ ] Set up health checks for exchanges
- [ ] Configure rate limiting
- [ ] Set up CI/CD pipeline
- [ ] Add analytics (optional)
- [ ] Optimize bundle size
- [ ] Enable caching headers

## Troubleshooting Guide

### WebSocket Not Connecting

- **Check network**: Ensure WebSocket URLs are accessible
- **Check CORS**: Verify exchange allows WebSocket connections
- **Check SSL**: Ensure wss:// (not ws://) for production
- **Check console**: Look for error messages

### Prices Not Updating

- **Check subscription**: Verify symbols are subscribed
- **Check adapter**: Ensure adapter `onPriceUpdate` is called
- **Check manager**: Verify manager broadcasts updates
- **Check client**: Ensure polling is active (100ms interval)

### Build Errors

- **TypeScript errors**: Run `npx tsc --noEmit` to see all errors
- **Missing dependencies**: Run `npm install`
- **Version conflicts**: Check `package.json` for compatibility

### Performance Issues

- **Too many re-renders**: Use React DevTools profiler
- **Memory leaks**: Ensure cleanup in `useEffect`
- **Large bundle**: Analyze with `npm run build` stats

## Important Notes for AI Assistants

### Do's ✅

- Maintain TypeScript strict mode compliance
- Follow existing architectural patterns
- Use adapter pattern for new exchanges
- Keep components small and focused
- Write self-documenting code
- Update types when changing data structures
- Test thoroughly before committing

### Don'ts ❌

- Don't mix different WebSocket libraries in one adapter
- Don't bypass the adapter pattern
- Don't hardcode values (use constants)
- Don't ignore TypeScript errors
- Don't break existing API contracts
- Don't add dependencies without justification
- Don't skip error handling

## Future Enhancements

Potential improvements to consider:

1. **Historical Price Charts**: Add chart.js for price history
2. **Price Alerts**: Notify users of significant price changes
3. **More Exchanges**: Add Kraken, Coinbase, etc.
4. **More Assets**: Expand beyond top 7 cryptocurrencies
5. **Advanced Filters**: Filter by volume, change percentage
6. **Dark/Light Mode Toggle**: User preference
7. **Favorites**: Save favorite trading pairs
8. **Export Data**: CSV/JSON export of price data
9. **API Documentation**: OpenAPI/Swagger docs
10. **Mobile App**: React Native version

## Resources

### Documentation

- [Next.js Docs](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Framer Motion](https://www.framer.com/motion/)

### Exchange APIs

- [Binance WebSocket](https://binance-docs.github.io/apidocs/spot/en/#websocket-market-streams)
- [CoinDCX API](https://docs.coindcx.com/)
- [CoinSwitch API](https://coinswitch.co/api)

### Tools

- [WebSocket Testing](https://www.piesocket.com/websocket-tester)
- [TypeScript Playground](https://www.typescriptlang.org/play)
- [Tailwind Play](https://play.tailwindcss.com/)

## Version History

- **v1.0.0** (Current): Initial implementation with Binance, CoinDCX, CoinSwitch support

## Contact & Support

For questions or issues:
- Check existing code patterns
- Review this CLAUDE.md document
- Consult README.md for user-facing info
- Review prompt.md for original requirements

---

**Last Updated**: November 2025
**Maintained By**: Development Team
**AI Assistant**: Claude Code v4.5
