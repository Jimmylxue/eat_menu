import type { MigrationInterface } from 'typeorm';
import { Initial1796392515927 } from './1796392515927-Initial.js';
import { SimplifyOrders1796688000000 } from './1796688000000-SimplifyOrders.js';
import { AddIngredientNeedBuy1796800000000 } from './1796800000000-AddIngredientNeedBuy.js';
import { ShoppingOrders1796860000000 } from './1796860000000-ShoppingOrders.js';

export const MIGRATIONS: Array<new () => MigrationInterface> = [
  Initial1796392515927,
  SimplifyOrders1796688000000,
  AddIngredientNeedBuy1796800000000,
  ShoppingOrders1796860000000,
];
