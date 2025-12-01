import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Enable CORS
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`🚀 NFT Marketplace API running on http://localhost:${port}`);
  logger.log(`📊 Endpoints:`);
  logger.log(`   GET  /listings - Get active listings`);
  logger.log(`   POST /mint - Create mint transaction`);
  logger.log(`   POST /buy - Create buy transaction`);
  logger.log(`   GET  /nfts/:id - Get NFT by ID`);
  logger.log(`   GET  /nfts/owner/:address - Get NFTs by owner`);
  logger.log(`   GET  /events - Get recent blockchain events`);
}

bootstrap();
