import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { config } from 'dotenv';
import { Candle } from '../entities/candle.entity';

config({ path: process.env.NODE_ENV === 'production' ? '.env' : '.env.local' });

// Debug: Log environment variables
console.log('Environment variables:');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);
console.log('DB_USERNAME:', process.env.DB_USERNAME);
console.log(
  'DB_PASSWORD:',
  process.env.DB_PASSWORD ? '***SET***' : '***MISSING***',
);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('NODE_ENV:', process.env.NODE_ENV);

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [Candle],
  synchronize: process.env.NODE_ENV !== 'production', // Auto-sync in development
  logging: false,
  ssl: false,
};
