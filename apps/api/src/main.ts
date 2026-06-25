import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { AppModule } from './app.module';
import { loadEnv } from './config/load-env';
import { getAllowedOrigins, getCorsOptions } from './config/cors.config';
import { SocketIoCorsAdapter } from './config/socket-io.adapter';

async function bootstrap() {
  loadEnv();

  const uploadsDir = join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });

  const corsOptions = getCorsOptions();
  app.enableCors(corsOptions);
  app.useWebSocketAdapter(new SocketIoCorsAdapter(app));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.API_PORT || 3001;
  await app.listen(port);
  console.log(`API running on http://localhost:${port}`);
  console.log(`CORS allowed origins: ${getAllowedOrigins().join(', ')}`);
}

bootstrap();
