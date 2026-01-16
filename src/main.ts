// Load environment variables FIRST, before any other imports
import { config } from 'dotenv';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

if (process.env.NODE_ENV !== 'production') {
  config({ path: '.env.local' });
}

const swaggerConfig = new DocumentBuilder()
  .setTitle('Trading Bot API')
  .setDescription('API documentation')
  .setVersion('1.0')
  .build();
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api', app, document);
  await app.listen(3000, '0.0.0.0');
}
bootstrap();
