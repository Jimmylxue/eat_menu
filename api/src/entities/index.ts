import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  CookSource,
  DishCategory,
  IngredientCategory,
  MemberRole,
  OrderItemStatus,
  OrderStatus,
  ShoppingItemStatus,
  ShoppingOrderStatus,
  WishStatus,
} from '@eatmenu/shared';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 100 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 40 })
  nickname: string;

  @Column({ type: 'varchar', length: 16 })
  avatarColor: string;

  @Column({ type: 'int', default: 0 })
  sessionVersion: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('families')
export class Family {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 40 })
  name: string;

  @Column({ type: 'char', length: 8, unique: true })
  inviteCode: string;

  @Column({ type: 'char', length: 36 })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('family_members')
@Index('IDX_family_members_user', ['userId'], { unique: true })
@Index('IDX_family_members_family', ['familyId'])
export class FamilyMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'char', length: 36 })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 10, default: 'MEMBER' })
  role: MemberRole;

  @CreateDateColumn()
  joinedAt: Date;
}

@Entity('ingredients')
@Index('IDX_ingredients_family_name', ['familyId', 'name'], { unique: true })
export class Ingredient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  category: IngredientCategory | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  defaultUnit: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('shopping_orders')
@Index('IDX_shopping_orders_family_status', ['familyId', 'status'])
export class ShoppingOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'varchar', length: 10, default: 'OPEN' })
  status: ShoppingOrderStatus;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ type: 'char', length: 36, nullable: true })
  completedById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'completedById' })
  completedBy: User | null;

  @Column({ type: 'datetime', nullable: true })
  completedAt: Date | null;

  @OneToMany('ShoppingItem', 'order')
  items: ShoppingItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('shopping_items')
@Index('IDX_shopping_items_order', ['orderId'])
export class ShoppingItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  orderId: string;

  @ManyToOne(() => ShoppingOrder, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: ShoppingOrder;

  @Column({ type: 'char', length: 36, nullable: true })
  ingredientId: string | null;

  @ManyToOne(() => Ingredient, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'ingredientId' })
  ingredient: Ingredient | null;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  buyNote: string | null;

  @Column({ type: 'varchar', length: 10, default: 'PENDING' })
  status: ShoppingItemStatus;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ type: 'char', length: 36, nullable: true })
  boughtById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'boughtById' })
  boughtBy: User | null;

  @Column({ type: 'datetime', nullable: true })
  boughtAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('dishes')
@Index('IDX_dishes_family_archived', ['familyId', 'archived'])
export class Dish {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  category: DishCategory;

  @Column({ type: 'json' })
  tags: string[];

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imagePath: string | null;

  @Column({ type: 'boolean', default: false })
  archived: boolean;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ type: 'char', length: 36 })
  updatedById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'updatedById' })
  updatedBy: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('dish_ingredients')
@Index('IDX_dish_ingredients_unique', ['dishId', 'ingredientId'], { unique: true })
export class DishIngredient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  dishId: string;

  @ManyToOne(() => Dish, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dishId' })
  dish: Dish;

  @Column({ type: 'char', length: 36 })
  ingredientId: string;

  @ManyToOne(() => Ingredient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ingredientId' })
  ingredient: Ingredient;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
    transformer: {
      to: (value: number | null) => value,
      from: (value: string | null) => (value === null ? null : Number(value)),
    },
  })
  quantity: number | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  unit: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  note: string | null;

  @Column({ type: 'int', default: 0 })
  sort: number;
}

@Entity('wishes')
@Index('IDX_wishes_family_status', ['familyId', 'status'])
export class Wish {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'varchar', length: 60 })
  title: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 10, default: 'OPEN' })
  status: WishStatus;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ type: 'char', length: 36, nullable: true })
  acceptedDishId: string | null;

  @ManyToOne(() => Dish, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'acceptedDishId' })
  acceptedDish: Dish | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('meal_orders')
@Index('IDX_meal_orders_family_status', ['familyId', 'status'])
export class MealOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'char', length: 36 })
  requesterId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requesterId' })
  requester: User;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 10, default: 'PENDING' })
  status: OrderStatus;

  @OneToMany('OrderItem', 'order')
  items: OrderItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('order_items')
@Index('IDX_order_items_unique', ['orderId', 'dishId'], { unique: true })
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  orderId: string;

  @ManyToOne(() => MealOrder, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: MealOrder;

  @Column({ type: 'char', length: 36 })
  dishId: string;

  @ManyToOne(() => Dish, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dishId' })
  dish: Dish;

  @Column({ type: 'varchar', length: 120, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 10, default: 'PENDING' })
  status: OrderItemStatus;
}

@Entity('cook_records')
@Index('IDX_cook_records_dish_date', ['dishId', 'cookedOn'])
export class CookRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  familyId: string;

  @ManyToOne(() => Family, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId' })
  family: Family;

  @Column({ type: 'char', length: 36 })
  dishId: string;

  @ManyToOne(() => Dish, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dishId' })
  dish: Dish;

  @Column({ type: 'char', length: 10 })
  cookedOn: string;

  @Column({ type: 'varchar', length: 10 })
  source: CookSource;

  @Column({ type: 'char', length: 36 })
  createdById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @CreateDateColumn()
  createdAt: Date;
}

export const ENTITIES = [
  User,
  Family,
  FamilyMember,
  Ingredient,
  Dish,
  DishIngredient,
  Wish,
  MealOrder,
  OrderItem,
  CookRecord,
  ShoppingOrder,
  ShoppingItem,
];
