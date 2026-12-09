import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Dish,
  DishIngredient,
  Family,
  FamilyMember,
  Ingredient,
  MealOrder,
  ShoppingOrder,
  User,
} from '../../entities/index.js';
import { AdminController } from './admin.controller.js';
import { AdminAuthGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Family,
      FamilyMember,
      Dish,
      DishIngredient,
      Ingredient,
      MealOrder,
      ShoppingOrder,
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminAuthGuard],
})
export class AdminModule {}
