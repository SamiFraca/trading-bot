require('dotenv').config();

module.exports = {
  apps: [
    {
      name: 'trading-bot',
      script: 'dist/main.js',
      cwd: process.env.CWD || '/home/deploy/trading-bot',
      env: {
        NODE_ENV: process.env.NODE_ENV || 'production',
        PORT: process.env.PORT || '3000',
        DB_HOST: process.env.DB_HOST || '127.0.0.1',
        DB_PORT: process.env.DB_PORT || '5432',
        DB_USERNAME: process.env.DB_USERNAME || 'deploy',
        DB_PASSWORD: process.env.DB_PASSWORD || 'MyS3cur3P@ss',
        DB_NAME: process.env.DB_NAME || 'trading_bot'
      }
    }
  ]
};
