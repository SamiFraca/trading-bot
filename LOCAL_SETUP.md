PUBLIC HTTP URL
http://13.61.150.158:3000/

# Local Development Setup

## Prerequisites

- Node.js 18+ and pnpm installed
- Docker and Docker Compose installed

## Quick Start

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Start PostgreSQL with Docker
```bash
docker-compose up -d
```

This starts a PostgreSQL container with:
- **Host:** localhost
- **Port:** 5432
- **Username:** trading_bot
- **Password:** trading_bot_password
- **Database:** trading_bot_db

### 3. Run the Application
```bash
pnpm run start:dev
```

The app will:
- Connect to the local PostgreSQL database
- Auto-create tables (TypeORM synchronize enabled in dev)
- Start the WebSocket connection to Binance
- Listen on `http://localhost:3000`

## Environment Variables

The `.env.local` file is automatically loaded in development mode. It contains:
```
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=trading_bot
DB_PASSWORD=trading_bot_password
DB_NAME=trading_bot
```

## Useful Commands

### View Database
```bash
docker exec -it trdn-bt-postgres psql -U trading_bot -d trading_bot
```

### Stop PostgreSQL
```bash
docker-compose down
```

### View PostgreSQL Logs
```bash
docker-compose logs postgres
```

### Restart Everything
```bash
docker-compose down
docker-compose up -d
pnpm run start:dev
```

## Troubleshooting

**Port 5432 already in use:**
```bash
# Change the port in docker-compose.yml
# Change "5432:5432" to "5433:5432"
# Then update DB_PORT in .env.local to 5433
```

**Database connection fails:**
```bash
# Check if PostgreSQL is running
docker ps

# Check logs
docker-compose logs postgres
```

**Tables not created:**
- TypeORM auto-sync is enabled in development
- Tables are created automatically on first run
- Check the console output for any errors

## Production Setup

For production (AWS EC2):
- Use environment variables instead of `.env.local`
- Set `NODE_ENV=production`
- Use a managed PostgreSQL service (AWS RDS)
- Disable `synchronize` in database config
