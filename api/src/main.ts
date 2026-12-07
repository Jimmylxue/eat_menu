import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1);
  app.setGlobalPrefix('api');
  app.use(cookieParser());

  const allowedOrigins = new Set(
    env.webOrigin
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  app.use((request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');

    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.origin;
      if (origin) {
        const forwardedHost = request.headers['x-forwarded-host'];
        const requestHost =
          (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ??
          request.headers.host;
        let originHost = '';
        try {
          originHost = new URL(origin).host;
        } catch {
          originHost = '';
        }
        if (!allowedOrigins.has(origin) && originHost !== requestHost) {
          response.status(403).json({ message: '请求来源不被允许' });
          return;
        }
      }
    }
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      stopAtFirstError: false,
    }),
  );

  if (allowedOrigins.size > 0) {
    app.enableCors({
      origin: [...allowedOrigins],
      credentials: true,
    });
  }

  app.enableShutdownHooks();
  await app.listen(env.port, '0.0.0.0');
  Logger.log(
    `家味 API 已启动：http://localhost:${env.port}/api`,
    'Bootstrap',
  );
}

await bootstrap();
