import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  DishIngredient,
  Ingredient,
  ShoppingItem,
  ShoppingOrder,
} from '../../entities/index.js';
import { IngredientsController } from './ingredients.controller.js';
import { IngredientsService } from './ingredients.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ingredient,
      DishIngredient,
      ShoppingItem,
      ShoppingOrder,
    ]),
  ],
  controllers: [IngredientsController],
  providers: [IngredientsService],
  exports: [IngredientsService],
})
export class IngredientsModule {}
