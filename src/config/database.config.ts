import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Candle } from '../entities/candle.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [Candle],
  synchronize: process.env.NODE_ENV !== 'production', // Auto-sync in development
  //Activate to log postgre queries
  logging: false,
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
};
