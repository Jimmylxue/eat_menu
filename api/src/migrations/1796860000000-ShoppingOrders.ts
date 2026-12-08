import { MigrationInterface, QueryRunner } from "typeorm";

export class ShoppingOrders1796860000000 implements MigrationInterface {
    name = 'ShoppingOrders1796860000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`shopping_orders\` (\`id\` varchar(36) NOT NULL, \`familyId\` char(36) NOT NULL, \`status\` varchar(10) NOT NULL DEFAULT 'OPEN', \`createdById\` varchar(36) NOT NULL, \`completedById\` varchar(36) NULL, \`completedAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_shopping_orders_family_status\` (\`familyId\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`shopping_items\` (\`id\` varchar(36) NOT NULL, \`orderId\` char(36) NOT NULL, \`ingredientId\` char(36) NULL, \`name\` varchar(60) NOT NULL, \`buyNote\` varchar(60) NULL, \`status\` varchar(10) NOT NULL DEFAULT 'PENDING', \`createdById\` char(36) NOT NULL, \`boughtById\` char(36) NULL, \`boughtAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_shopping_items_order\` (\`orderId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` ADD CONSTRAINT \`FK_shopping_orders_family\` FOREIGN KEY (\`familyId\`) REFERENCES \`families\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` ADD CONSTRAINT \`FK_shopping_orders_created_by\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` ADD CONSTRAINT \`FK_shopping_orders_completed_by\` FOREIGN KEY (\`completedById\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` ADD CONSTRAINT \`FK_shopping_items_order\` FOREIGN KEY (\`orderId\`) REFERENCES \`shopping_orders\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` ADD CONSTRAINT \`FK_shopping_items_ingredient\` FOREIGN KEY (\`ingredientId\`) REFERENCES \`ingredients\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` ADD CONSTRAINT \`FK_shopping_items_created_by\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` ADD CONSTRAINT \`FK_shopping_items_bought_by\` FOREIGN KEY (\`boughtById\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP COLUMN \`buyNote\``);
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP COLUMN \`needsBuy\``);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD \`needsBuy\` tinyint NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD \`buyNote\` varchar(60) NULL`);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` DROP FOREIGN KEY \`FK_shopping_items_bought_by\``);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` DROP FOREIGN KEY \`FK_shopping_items_created_by\``);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` DROP FOREIGN KEY \`FK_shopping_items_ingredient\``);
        await queryRunner.query(`ALTER TABLE \`shopping_items\` DROP FOREIGN KEY \`FK_shopping_items_order\``);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` DROP FOREIGN KEY \`FK_shopping_orders_completed_by\``);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` DROP FOREIGN KEY \`FK_shopping_orders_created_by\``);
        await queryRunner.query(`ALTER TABLE \`shopping_orders\` DROP FOREIGN KEY \`FK_shopping_orders_family\``);
        await queryRunner.query(`DROP TABLE \`shopping_items\``);
        await queryRunner.query(`DROP TABLE \`shopping_orders\``);
    }
}
