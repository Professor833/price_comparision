# Crypto Price Aggregator

A real-time cryptocurrency price comparison web application that aggregates prices from multiple exchanges using WebSocket connections. Built with Next.js 14, TypeScript, and Tailwind CSS, featuring a modern UI inspired by Binance and Ethereum design systems.

## Features

- **Real-time Price Updates**: WebSocket connections to Binance, CoinDCX, and CoinSwitch
- **Multi-Exchange Comparison**: Side-by-side price comparison with best price highlighting
- **Supported Assets**: BTC, ETH, LTC, SOL, USDT, USDC, MATIC
- **Currency Support**: USDT and INR pairs
- **Modern UI**: Dark theme with glassmorphism effects and smooth animations
- **Responsive Design**: Mobile-first approach that works on all devices
- **Exchange Status Monitoring**: Real-time connection status indicators
- **Search & Filter**: Quick search and currency filtering capabilities
- **Adapter Pattern**: Clean architecture for easy exchange integration

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS with custom design system
- **State Management**: Zustand
- **UI Components**: Custom components inspired by shadcn/ui
- **Animations**: Framer Motion
- **WebSocket**: ws library for Node.js, Socket.io Client
- **Backend**: Next.js API Routes with WebSocket support

## Architecture

### Adapter Pattern

The application uses the Adapter Pattern to standardize communication with different exchanges:

```typescript
interface ExchangeAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  onPriceUpdate(callback: (data: PriceData) => void): void;
  getConnectionStatus(): ConnectionStatus;
}
```

### Project Structure

```
/
├── app/                      # Next.js App Router
│   ├── api/ws/              # WebSocket API routes
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page
├── components/              # React components
│   ├── ui/                  # Base UI components
│   ├── price-card/          # Price comparison card
│   ├── search-bar/          # Search and filter bar
│   └── exchange-status/     # Exchange status indicator
├── lib/                     # Core business logic
│   ├── adapters/            # Exchange adapters
│   │   ├── binance.adapter.ts
│   │   ├── coindcx.adapter.ts
│   │   └── coinswitch.adapter.ts
│   ├── websocket/           # WebSocket management
│   │   ├── manager.ts       # WebSocket manager
│   │   └── client.ts        # Frontend WebSocket client
│   ├── types/               # TypeScript types
│   └── utils/               # Utility functions
└── hooks/                   # Custom React hooks
    ├── usePriceData.ts      # Price data hook
    └── useExchangeStatus.ts # Exchange status hook
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd price_comparision
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

## Exchange Integration Details

### Binance WebSocket

- **Endpoint**: `wss://stream.binance.com:9443/stream`
- **Streams**: Individual ticker streams (`<symbol>@ticker`)
- **Data**: Last price, 24h volume, price change percentage
- **Currency**: USDT pairs only

### CoinDCX WebSocket

- **Protocol**: Socket.io v2.4.0
- **Endpoint**: `wss://stream.coindcx.com`
- **Events**: `price_update` with ticker data
- **Currency**: Both USDT and INR pairs

### CoinSwitch WebSocket

- **Protocol**: Socket.io with namespace
- **Path**: `/pro/realtime-rates-socket/spot`
- **Events**: `rate_update` with pair data
- **Currency**: Both USDT and INR pairs

## Features in Detail

### Real-time Price Updates

- Prices update automatically via WebSocket connections
- Debounced updates (100ms interval) for optimal performance
- Color-coded animations for price changes

### Price Comparison

- Automatic calculation of best and worst prices
- Price spread visualization
- Average price across all exchanges
- 24-hour change percentage

### Exchange Status Monitoring

- Real-time connection status for each exchange
- Automatic reconnection with exponential backoff
- Error handling and graceful degradation

### Search & Filter

- Search cryptocurrencies by symbol
- Filter by currency (USDT/INR/ALL)
- Real-time results

## Performance Optimizations

- Debounced price updates (100ms interval)
- Memoized price comparisons
- WebSocket connection pooling
- Efficient state management with Zustand
- Optimized re-renders with React hooks

## Error Handling

- Automatic reconnection logic with exponential backoff
- Maximum 5 reconnection attempts per exchange
- Graceful degradation if one exchange is down
- User-friendly error messages
- Connection status indicators

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Code Style

- TypeScript strict mode enabled
- ESLint for code quality
- Consistent formatting with Prettier (recommended)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC

## Support

For issues and questions, please open an issue on the GitHub repository.

## Acknowledgments

- Design inspiration: Binance and Ethereum
- UI components: shadcn/ui
- Icons: Lucide React
