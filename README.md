# Trading Bot

A NestJS-based cryptocurrency trading bot that connects to Binance Futures Testnet for real-time market data analysis and trend detection.

## 🚀 Features

- **Real-time WebSocket Connection**: Connects to Binance Futures Testnet for live BTC/USDT data
- **Candle Data Management**: Builds and maintains OHLCV candle data
- **Technical Analysis**: Implements EMA (Exponential Moving Average) indicators
- **Trend Detection**: Automated trend analysis using EMA crossover strategies
- **REST API**: HTTP endpoints for accessing market data and trend information
- **TypeScript**: Full TypeScript support with strict typing

## 📋 Prerequisites

- **Node.js**: v18+ (recommended v20+)
- **pnpm**: Latest version (recommended package manager)
- **Git**: For version control

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd trading-bot
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Environment Setup**
   
   The application runs on port 3000 by default. You can override this by setting the `PORT` environment variable:
   ```bash
   export PORT=8080  # or any other port
   ```

## 🏃‍♂️ Running the Application

### Development Mode
```bash
# Start with hot-reload
pnpm run start:dev

# Start with debugging
pnpm run start:debug
```

### Production Mode
```bash
# Build the application
pnpm run build

# Start production server
pnpm run start:prod
```

### Testing
```bash
# Run unit tests
pnpm run test

# Run tests with coverage
pnpm run test:cov

# Run e2e tests
pnpm run test:e2e
```

## 📡 API Endpoints

### Candles Data
- `GET /candles` - Get all candle data
  ```json
  {
    "total": 100,
    "candles": [
      {
        "time": "2024-01-01T00:00:00.000Z",
        "open": 42000.0,
        "high": 42500.0,
        "low": 41800.0,
        "close": 42300.0,
        "volume": 150.5,
        "isClosed": true
      }
    ]
  }
  ```

### Trend Analysis
- `GET /trend` - Get current trend information
  ```json
  {
    "trend": "BULLISH",
    "ema200": 42150.5,
    "currentPrice": 42300.0,
    "isCloseAboveEMA": true,
    "isEMARising": true
  }
  ```

- `GET /trend/detect` - Simple trend detection
  ```json
  {
    "trend": "BULLISH"
  }
  ```

- `GET /trend/ema?period=50` - Get trend with custom EMA period
  ```json
  {
    "trend": "BULLISH",
    "ema": 42150.5,
    "currentPrice": 42300.0,
    "isCloseAboveEMA": true,
    "isEMARising": true,
    "emaPeriod": 50
  }
  ```

## 🔧 Configuration

### TypeScript Configuration
- **Experimental Decorators**: Enabled for NestJS decorators
- **Emit Decorator Metadata**: Enabled for dependency injection
- **Target**: ES2023
- **Module Resolution**: NodeNext

### Biome Configuration
- **Linting**: Enabled with recommended rules
- **Formatting**: 2-space indentation, single quotes, trailing commas
- **Parameter Decorators**: Enabled for NestJS compatibility

### Git Hooks
- **Husky**: Pre-commit hooks for code quality
- **lint-staged**: Automatic formatting and linting on commit

## 🏗️ Project Structure

```
src/
├── controllers/          # API route handlers
│   ├── app.controller.ts
│   ├── candle.controller.ts
│   └── trend.controller.ts
├── services/            # Business logic
│   ├── binance.service.ts
│   ├── candle-builder.service.ts
│   ├── ema.service.ts
│   └── trend-detector.service.ts
├── interfaces/          # TypeScript interfaces
│   ├── binance.interface.ts
│   └── candle.interface.ts
├── app.module.ts        # NestJS module configuration
└── main.ts             # Application entry point
```

## 📊 Technical Indicators

### EMA (Exponential Moving Average)
- **Default Period**: 200
- **Customizable**: Any period via API endpoint
- **Usage**: Trend detection and price analysis

### Trend Detection Logic
- **BULLISH**: Price above EMA AND EMA is rising
- **BEARISH**: Price below EMA AND EMA is falling
- **NEUTRAL**: All other conditions

## 🔌 WebSocket Connection

The bot connects to Binance Futures Testnet WebSocket:
- **Endpoint**: `wss://stream.binancefuture.com/ws`
- **Symbol**: BTC/USDT
- **Interval**: 15-minute candles
- **Auto-reconnect**: Built-in reconnection logic

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Kill process on port 3000
   npx kill-port 3000
   
   # Or use different port
   PORT=8080 pnpm run start:dev
   ```

2. **WebSocket connection issues**
   - Check internet connection
   - Verify Binance Testnet availability
   - Check firewall settings

3. **TypeScript compilation errors**
   ```bash
   # Clean build
   rm -rf dist/
   pnpm run build
   ```

4. **Linting errors**
   ```bash
   # Auto-fix linting issues
   pnpm run fix-lint
   
   # Format code
   pnpm run format
   ```

## 📝 Development Notes

### Code Style
- Uses Biome for consistent formatting
- 2-space indentation
- Single quotes for strings
- Trailing commas required

### Testing Strategy
- Unit tests for services and controllers
- E2E tests for API endpoints
- Coverage reports available

### Performance Considerations
- WebSocket connection is established once and reused
- Candle data is efficiently managed in memory
- EMA calculations are optimized for real-time updates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

This project is unlicensed.

## 🔗 Useful Links

- [NestJS Documentation](https://docs.nestjs.com/)
- [Binance Futures API](https://binance-docs.github.io/apidocs/futures/en/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Biome Documentation](https://biomejs.dev/)
