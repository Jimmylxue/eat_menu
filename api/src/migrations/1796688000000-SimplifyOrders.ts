import { MigrationInterface, QueryRunner } from "typeorm";

export class SimplifyOrders1796688000000 implements MigrationInterface {
    name = 'SimplifyOrders1796688000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD INDEX \`IDX_meal_orders_family_status\` (\`familyId\`, \`status\`)`);
        await queryRunner.query(`DROP INDEX \`IDX_meal_orders_family_date\` ON \`meal_orders\``);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` DROP COLUMN \`mealDate\``);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` DROP COLUMN \`mealType\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD \`status\` varchar(10) NOT NULL DEFAULT 'PENDING'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP COLUMN \`status\``);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD \`mealDate\` char(10) NOT NULL DEFAULT '2000-01-01'`);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD \`mealType\` varchar(10) NOT NULL DEFAULT 'DINNER'`);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` ADD INDEX \`IDX_meal_orders_family_date\` (\`familyId\`, \`mealDate\`, \`status\`)`);
        await queryRunner.query(`ALTER TABLE \`meal_orders\` DROP INDEX \`IDX_meal_orders_family_status\``);
    }
}
