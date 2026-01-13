module.exports = {
  apps: [
    {
      name: 'trading-bot',
      script: 'dist/main.js',          
      cwd: '/home/deploy/trading-bot', 
      env: {
        NODE_ENV: 'production',        
        PORT: '3000',                  
      },
    },
  ],
};
