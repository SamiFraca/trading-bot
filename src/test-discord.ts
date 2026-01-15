import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { AlertService } from './services/alert.service';

// Load environment variables from .env file
config();

// Simple test script to verify Discord functionality
async function testDiscordAlert() {
  const configService = new ConfigService();
  const alertService = new AlertService(configService);

  console.log('Testing Discord Alert...');
  console.log('Config:', alertService.getConfig());

  // Check if using webhook or DM
  const config = alertService.getConfig();
  const method = config.discordWebhookUrl ? 'Webhook' : 'Direct Message';
  console.log(`Using method: ${method}`);

  try {
    await alertService.sendAlert({
      title: '🧪 TEST MESSAGE',
      type: 'ENTRY_SIGNAL',
      data: {
        Test: `This is a test ${method.toLowerCase()}`,
        Method: method,
        Timestamp: new Date().toUTCString(),
      },
      timestamp: new Date().toLocaleString(),
    });

    console.log('✅ Test message sent successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testDiscordAlert();
