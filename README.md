#### TEMP
Discord:

Right-click channel → Integrations → Webhooks → New Webhook
Copy webhook URL
Use directly in config


# Trading Bot

A NestJS-based cryptocurrency trading bot that connects to Binance Futures Testnet for real-time market data analysis and trend detection.


## Application Flow Diagram

┌─────────────────────────────────────────────────────────────────┐
│                    TRADING BOT WORKFLOW                               │
└─────────────────────────────────────────────────────────────────┘

STARTUP
  ↓
[PHASE 1] DATA INGESTION
  ├─ Load 250 historical candles from DB
  └─ Connect to Binance WebSocket
  ↓
CONTINUOUS LOOP (every 15m candle)
  ↓
[PHASE 2] MARKET ANALYSIS
  ├─ Calculate EMA20, EMA50, EMA200
  ├─ Detect trend (BULLISH/BEARISH/NEUTRAL)
  └─ Update market state machine
  ↓
[PHASE 3] SIGNAL DETECTION
  ├─ Validate pullback (EMA20-50 touch)
  ├─ Detect swing highs/lows
  ├─ Detect break of structure
  └─ Generate entry signal (if all conditions met)
  ↓
[PHASE 4] RISK VALIDATION
  ├─ Check RR ratio ≥ 2.0
  ├─ Check stop width ≤ 5%
  ├─ Check daily loss limit
  ├─ Calculate position size
  └─ Emit signal or reject
  ↓
OUTPUT
  ├─ signals.json (trend changes)
  ├─ entry-signals.json (approved trades)
  └─ API endpoints for monitoring


## State Transitions Flow

Time 1: Price $90,000, EMA200 $91,000
  → State: NO_TREND

Time 2: Price $92,000, EMA200 $91,000 (rising)
  → State: TREND_UP

Time 3: Price $90,500, EMA200 $91,200
  → State: PULLBACK

Time 4: Price $90,800, touches EMA50 $90,700
  → State: READY

Time 5: Price $92,100 (breaks swing high $92,000)
  → State: TREND_UP (entry signal triggered)


## Important Commands

Clear trend signals:

curl -X DELETE http://localhost:3000/trend/signals

Clear entry signals:

curl -X DELETE http://localhost:3000/trend/entry-signals


## API Endpoints for Manual Trading  & Workflow

Create a trade entry:

curl -X POST http://localhost:3000/journal/create \
  -H "Content-Type: application/json" \
  -d '{
    "entry": 92064,
    "stop": 91250,
    "target": 93773,
    "positionSize": 1.23,
    "maxLoss": 1000,
    "maxProfit": 2100,
    "rr": 2.1
  }'


Close a trade (after you execute it manually):

curl -X POST http://localhost:3000/journal/close/trade_1234567890_1 \
  -H "Content-Type: application/json" \
  -d '{
    "exitPrice": 93773,
    "result": "WIN"
  }'

View all trades:
curl http://localhost:3000/journal/all

View open trades:
curl http://localhost:3000/journal/open

View closed trades:
curl http://localhost:3000/journal/closed

Get analytics (win rate, P&L, profit factor):
curl http://localhost:3000/journal/analytics

Get trades by market state:
curl http://localhost:3000/journal/state/READY

Trade Journal Entry Structure
json
{
  "id": "trade_1705238430000_1",
  "date": "1/14/2026, 1:10:30 PM",
  "market": "BTCUSDT",
  "state": "READY",
  "entry": 92064,
  "stop": 91250,
  "target": 93773,
  "positionSize": 1.23,
  "maxLoss": 1000,
  "maxProfit": 2100,
  "rr": 2.1,
  "result": "WIN",
  "exitPrice": 93773,
  "exitDate": "1/14/2026, 1:15:45 PM",
  "pnl": 2100,
  "status": "CLOSED"
}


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

3. **Database Setup**
   
   **Option A: PostgreSQL (Recommended)**
   ```bash
   # Install PostgreSQL
   sudo apt-get install postgresql postgresql-contrib  # Ubuntu/Debian
   # or
   brew install postgresql  # macOS
   
   # Create database
   sudo -u postgres createdb trading_bot
   
   # Create user (optional)
   sudo -u postgres createuser --interactive
   ```
   
   **Option B: AWS RDS (Production)**
   - Create PostgreSQL instance in AWS RDS
   - Note the endpoint, username, password, and database name
   
4. **Environment Setup**
   
   Copy the environment template and configure:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your database credentials:
   ```bash
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password_here
   DB_NAME=trading_bot
   NODE_ENV=development
   PORT=3000
   ```

5. **Database Migration**
   
   The app will automatically create tables on first run (development mode). For production:
   ```bash
   # Set NODE_ENV=production in .env
   # Manually run migration if needed
   pnpm run build
   node dist/main.js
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

## � Data Persistence

### Database Integration
The trading bot now uses PostgreSQL for persistent data storage, solving the data loss issue during redeployments:

- **Automatic Loading**: On startup, the app loads the last 200 candles from the database
- **Real-time Saving**: Each new/updated candle is immediately saved to the database
- **Memory Efficiency**: Only recent candles are kept in memory for performance
- **Historical Data**: All historical data is preserved in the database

### Data Flow
1. **WebSocket receives** new candle data from Binance
2. **Candle is saved** to PostgreSQL database
3. **In-memory cache** is updated with latest 200 candles
4. **EMA calculations** use the cached data for performance
5. **On redeployment**: Data is automatically restored from database

### Database Schema
```sql
CREATE TABLE candles (
  timestamp BIGINT PRIMARY KEY,
  open DECIMAL(18,8),
  high DECIMAL(18,8),
  low DECIMAL(18,8),
  close DECIMAL(18,8),
  volume DECIMAL(18,8),
  isClosed BOOLEAN DEFAULT FALSE,
  interval VARCHAR(10) DEFAULT '15m',
  symbol VARCHAR(20) DEFAULT 'BTCUSDT',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## �🔧 Configuration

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
