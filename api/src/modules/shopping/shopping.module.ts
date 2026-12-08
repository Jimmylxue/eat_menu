import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Ingredient,
  ShoppingItem,
  ShoppingOrder,
} from '../../entities/index.js';
import { ShoppingController } from './shopping.controller.js';
import { ShoppingService } from './shopping.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ShoppingOrder, ShoppingItem, Ingredient]),
  ],
  controllers: [ShoppingController],
  providers: [ShoppingService],
  exports: [ShoppingService],
})
export class ShoppingModule {}
