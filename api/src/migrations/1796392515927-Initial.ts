import { MigrationInterface, QueryRunner } from "typeorm";

export class Initial1796392515927 implements MigrationInterface {
    name = 'Initial1796392515927'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`username\` varchar(30) NOT NULL, \`passwordHash\` varchar(100) NOT NULL, \`nickname\` varchar(40) NOT NULL, \`avatarColor\` varchar(16) NOT NULL, \`sessionVersion\` int NOT NULL DEFAULT '0', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` (\`username\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`families\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(40) NOT NULL, \`inviteCode\` char(8) NOT NULL, \`ownerId\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_37a88e1783ea7185aac8923372\` (\`inviteCode\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`family_members\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`userId\` varchar(36) NOT NULL, \`role\` varchar(10) NOT NULL DEFAULT 'MEMBER', \`joinedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_family_members_family\` (\`familyId\`), UNIQUE INDEX \`IDX_family_members_user\` (\`userId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`ingredients\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`name\` varchar(60) NOT NULL, \`category\` varchar(20) NULL, \`defaultUnit\` varchar(16) NULL, \`note\` varchar(200) NULL, \`createdById\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_ingredients_family_name\` (\`familyId\`, \`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`dishes\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`name\` varchar(60) NOT NULL, \`category\` varchar(20) NOT NULL, \`tags\` json NOT NULL, \`description\` text NOT NULL, \`imagePath\` varchar(255) NULL, \`archived\` tinyint NOT NULL DEFAULT 0, \`createdById\` varchar(36) NOT NULL, \`updatedById\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_dishes_family_archived\` (\`familyId\`, \`archived\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`dish_ingredients\` (\`id\` varchar(36) NOT NULL, \`dishId\` varchar(36) NOT NULL, \`ingredientId\` varchar(36) NOT NULL, \`quantity\` decimal(10,2) NULL, \`unit\` varchar(16) NULL, \`note\` varchar(120) NULL, \`sort\` int NOT NULL DEFAULT '0', UNIQUE INDEX \`IDX_dish_ingredients_unique\` (\`dishId\`, \`ingredientId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`wishes\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`title\` varchar(60) NOT NULL, \`note\` varchar(200) NULL, \`status\` varchar(10) NOT NULL DEFAULT 'OPEN', \`createdById\` varchar(36) NOT NULL, \`acceptedDishId\` varchar(36) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_wishes_family_status\` (\`familyId\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`meal_orders\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`requesterId\` varchar(36) NOT NULL, \`mealDate\` char(10) NOT NULL, \`mealType\` varchar(10) NOT NULL, \`note\` varchar(200) NULL, \`status\` varchar(10) NOT NULL DEFAULT 'PENDING', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_meal_orders_family_date\` (\`familyId\`, \`mealDate\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`order_items\` (\`id\` varchar(36) NOT NULL, \`orderId\` varchar(36) NOT NULL, \`dishId\` varchar(36) NOT NULL, \`note\` varchar(120) NULL, UNIQUE INDEX \`IDX_order_items_unique\` (\`orderId\`, \`dishId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`cook_records\` (\`id\` varchar(36) NOT NULL, \`familyId\` varchar(36) NOT NULL, \`dishId\` varchar(36) NOT NULL, \`cookedOn\` char(10) NOT NULL, \`source\` varchar(10) NOT NULL, \`createdById\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_cook_records_dish_date\` (\`dishId\`, \`cookedOn\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`families\` ADD CONSTRAINT \`FK_eede7b5dd7a93dbb8ff1c67299f\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`family_members\` ADD CONSTRAINT \`FK_8e1c2c602b66f79d1ac89f24d97\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`family_members\` ADD CONSTRAINT \`FK_ccda8487d562e954d3c93bfbd0c\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD CONSTRAINT \`FK_ef648abc55e5e4b35eddba24709\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD CONSTRAINT \`FK_1147a2e85b49c036d895197b6bd\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`dishes\` ADD CONSTRAINT \`FK_4c8b27f6f7a13474f3366c78f4f\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`dishes\` ADD CONSTRAINT \`FK_2cef28d037c00c7070a8039339a\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`dishes\` ADD CONSTRAINT \`FK_c8dd708c5739fdae8c17d87649b\` FOREIGN KEY (\`updatedById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`dish_ingredients\` ADD CONSTRAINT \`FK_2421c4c7496b67cf6211c6b7c4b\` FOREIGN KEY (\`dishId\`) REFERENCES \`dishes\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`dish_ingredients\` ADD CONSTRAINT \`FK_36a5d4baef5ddf0e9f7a9b9b038\` FOREIGN KEY (\`ingredientId\`) REFERENCES \`ingredients\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`wishes\` ADD CONSTRAINT \`FK_e002246441c9ee9de42ea67e853\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`wishes\` ADD CONSTRAINT \`FK_2c4d2bafa7c2aa8e1601d7aa0e8\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`wishes\` ADD CONSTRAINT \`FK_ca368c1eed7946d8462bdc9b6b1\` FOREIGN KEY (\`acceptedDishId\`) REFERENCES \`dishes\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD CONSTRAINT \`FK_96f7a4f601ab88c807660cb65df\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD CONSTRAINT \`FK_624101dbbe43131c9c3dcf8535b\` FOREIGN KEY (\`requesterId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD CONSTRAINT \`FK_f1d359a55923bb45b057fbdab0d\` FOREIGN KEY (\`orderId\`) REFERENCES \`meal_orders\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD CONSTRAINT \`FK_5e79761c0f6ada73d5ed91b681a\` FOREIGN KEY (\`dishId\`) REFERENCES \`dishes\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`cook_records\` ADD CONSTRAINT \`FK_1c060718953bef8e77a5600338a\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`cook_records\` ADD CONSTRAINT \`FK_0133f15683ce98871714f30f70b\` FOREIGN KEY (\`dishId\`) REFERENCES \`dishes\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`cook_records\` ADD CONSTRAINT \`FK_0240712cecb390f6a997ffcb0f2\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`cook_records\` DROP FOREIGN KEY \`FK_0240712cecb390f6a997ffcb0f2\``);
        await queryRunner.query(`ALTER TABLE \`cook_records\` DROP FOREIGN KEY \`FK_0133f15683ce98871714f30f70b\``);
        await queryRunner.query(`ALTER TABLE \`cook_records\` DROP FOREIGN KEY \`FK_1c060718953bef8e77a5600338a\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_5e79761c0f6ada73d5ed91b681a\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_f1d359a55923bb45b057fbdab0d\``);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` DROP FOREIGN KEY \`FK_624101dbbe43131c9c3dcf8535b\``);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` DROP FOREIGN KEY \`FK_96f7a4f601ab88c807660cb65df\``);
        await queryRunner.query(`ALTER TABLE \`wishes\` DROP FOREIGN KEY \`FK_ca368c1eed7946d8462bdc9b6b1\``);
        await queryRunner.query(`ALTER TABLE \`wishes\` DROP FOREIGN KEY \`FK_2c4d2bafa7c2aa8e1601d7aa0e8\``);
        await queryRunner.query(`ALTER TABLE \`wishes\` DROP FOREIGN KEY \`FK_e002246441c9ee9de42ea67e853\``);
        await queryRunner.query(`ALTER TABLE \`dish_ingredients\` DROP FOREIGN KEY \`FK_36a5d4baef5ddf0e9f7a9b9b038\``);
        await queryRunner.query(`ALTER TABLE \`dish_ingredients\` DROP FOREIGN KEY \`FK_2421c4c7496b67cf6211c6b7c4b\``);
        await queryRunner.query(`ALTER TABLE \`dishes\` DROP FOREIGN KEY \`FK_c8dd708c5739fdae8c17d87649b\``);
        await queryRunner.query(`ALTER TABLE \`dishes\` DROP FOREIGN KEY \`FK_2cef28d037c00c7070a8039339a\``);
        await queryRunner.query(`ALTER TABLE \`dishes\` DROP FOREIGN KEY \`FK_4c8b27f6f7a13474f3366c78f4f\``);
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP FOREIGN KEY \`FK_1147a2e85b49c036d895197b6bd\``);
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP FOREIGN KEY \`FK_ef648abc55e5e4b35eddba24709\``);
        await queryRunner.query(`ALTER TABLE \`family_members\` DROP FOREIGN KEY \`FK_ccda8487d562e954d3c93bfbd0c\``);
        await queryRunner.query(`ALTER TABLE \`family_members\` DROP FOREIGN KEY \`FK_8e1c2c602b66f79d1ac89f24d97\``);
        await queryRunner.query(`ALTER TABLE \`families\` DROP FOREIGN KEY \`FK_eede7b5dd7a93dbb8ff1c67299f\``);
        await queryRunner.query(`DROP INDEX \`IDX_cook_records_dish_date\` ON \`cook_records\``);
        await queryRunner.query(`DROP TABLE \`cook_records\``);
        await queryRunner.query(`DROP INDEX \`IDX_order_items_unique\` ON \`order_items\``);
        await queryRunner.query(`DROP TABLE \`order_items\``);
        await queryRunner.query(`DROP INDEX \`IDX_meal_orders_family_date\` ON \`meal_orders\``);
        await queryRunner.query(`DROP TABLE \`meal_orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_wishes_family_status\` ON \`wishes\``);
        await queryRunner.query(`DROP TABLE \`wishes\``);
        await queryRunner.query(`DROP INDEX \`IDX_dish_ingredients_unique\` ON \`dish_ingredients\``);
        await queryRunner.query(`DROP TABLE \`dish_ingredients\``);
        await queryRunner.query(`DROP INDEX \`IDX_dishes_family_archived\` ON \`dishes\``);
        await queryRunner.query(`DROP TABLE \`dishes\``);
        await queryRunner.query(`DROP INDEX \`IDX_ingredients_family_name\` ON \`ingredients\``);
        await queryRunner.query(`DROP TABLE \`ingredients\``);
        await queryRunner.query(`DROP INDEX \`IDX_family_members_user\` ON \`family_members\``);
        await queryRunner.query(`DROP INDEX \`IDX_family_members_family\` ON \`family_members\``);
        await queryRunner.query(`DROP TABLE \`family_members\``);
        await queryRunner.query(`DROP INDEX \`IDX_37a88e1783ea7185aac8923372\` ON \`families\``);
        await queryRunner.query(`DROP TABLE \`families\``);
        await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
    }

}
