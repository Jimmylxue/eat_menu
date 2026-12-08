import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CookRecord, FamilyMember } from '../../entities/index.js';
import { DishesModule } from '../dishes/dishes.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { ShoppingModule } from '../shopping/shopping.module.js';
import { HomeController } from './home.controller.js';
import { HomeService } from './home.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([CookRecord, FamilyMember]),
    DishesModule,
    OrdersModule,
    ShoppingModule,
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
