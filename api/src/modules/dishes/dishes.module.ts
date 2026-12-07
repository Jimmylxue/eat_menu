import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CookRecord,
  Dish,
  DishIngredient,
  Ingredient,
} from '../../entities/index.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { DishesController } from './dishes.controller.js';
import { DishesService } from './dishes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Dish,
      DishIngredient,
      Ingredient,
      CookRecord,
    ]),
    UploadsModule,
  ],
  controllers: [DishesController],
  providers: [DishesService],
  exports: [DishesService],
})
export class DishesModule {}
