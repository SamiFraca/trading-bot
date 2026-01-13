import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
config();
const configService = new ConfigService();
module.exports = {
  apps: [
    {
      name: 'trading-bot',
      script: 'dist/main.js',
      cwd: configService.get<string>('CWD') || '/home/deploy/trading-bot',
      env: {
        NODE_ENV: configService.get<string>('NODE_ENV') || 'production',
        PORT: configService.get<string>('PORT') || '3000',
        DB_HOST: configService.get<string>('DB_HOST'),
        DB_PORT: configService.get<string>('DB_PORT'),
        DB_USERNAME: configService.get<string>('DB_USERNAME'),
        DB_PASSWORD: configService.get<string>('DB_PASSWORD'),
        DB_NAME: configService.get<string>('DB_NAME'),
      },
    },
  ],
};
