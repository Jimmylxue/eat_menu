import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wish } from '../../entities/index.js';
import { DishesModule } from '../dishes/dishes.module.js';
import { WishesController } from './wishes.controller.js';
import { WishesService } from './wishes.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Wish]), DishesModule],
  controllers: [WishesController],
  providers: [WishesService],
})
export class WishesModule {}
