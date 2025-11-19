import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'fs';
import { ValidationPipe } from '@nestjs/common';
import { Response } from 'express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable CORS
  app.enableCors({
    origin: process.env.FRONTEND_URL || '*', // Allow all origins for load testing
    credentials: true,
  });

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Serve static files from frontend build in production
  if (process.env.NODE_ENV === 'production') {
    const frontendPath = join(__dirname, '..', 'dist-frontend');
    if (existsSync(frontendPath)) {
      app.useStaticAssets(frontendPath, {
        index: false,
      });

      // Fallback to index.html for SPA routing
      const indexHtml = join(frontendPath, 'index.html');
      if (existsSync(indexHtml)) {
        app.getHttpAdapter().get('/', (req, res: Response) => {
          res.sendFile(join(frontendPath, 'index.html'), (err) => {
            if (err) {
              res.status(500).send('Error loading index.html');
            }
          });
        });
      }
    }
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
