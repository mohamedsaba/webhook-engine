import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // Use createApplicationContext for a standalone application (non-web)
  const app = await NestFactory.createApplicationContext(AppModule);
  
  console.log('-------------------------------------------');
  console.log('🚀 Webhook Delivery Worker started');
  console.log('-------------------------------------------');

  // Ensure the app shuts down gracefully
  app.enableShutdownHooks();
}

bootstrap().catch(err => {
  console.error('Failed to start worker:', err);
  process.exit(1);
});
