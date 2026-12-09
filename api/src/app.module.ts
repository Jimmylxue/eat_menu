import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { env } from './config/env.js';
import { buildDataSourceOptions } from './data-source.js';
import { HealthController } from './health.controller.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DishesModule } from './modules/dishes/dishes.module.js';
import { FamiliesModule } from './modules/families/families.module.js';
import { HomeModule } from './modules/home/home.module.js';
import { IngredientsModule } from './modules/ingredients/ingredients.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { SecurityModule } from './modules/security.module.js';
import { ShoppingModule } from './modules/shopping/shopping.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { WishesModule } from './modules/wishes/wishes.module.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      ...buildDataSourceOptions(),
      retryAttempts: 10,
      retryDelay: 3000,
      autoLoadEntities: false,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 120,
      },
    ]),
    SecurityModule,
    AuthModule,
    AdminModule,
    FamiliesModule,
    DishesModule,
    IngredientsModule,
    OrdersModule,
    ShoppingModule,
    WishesModule,
    HomeModule,
    UploadsModule,
    ...(env.isProduction
      ? [
          ServeStaticModule.forRoot({
            rootPath: env.webDist,
            exclude: /^\/api(?:\/|$)/,
          }),
        ]
      : []),
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
