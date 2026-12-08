import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIngredientNeedBuy1796800000000 implements MigrationInterface {
    name = 'AddIngredientNeedBuy1796800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD \`needsBuy\` tinyint NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`ingredients\` ADD \`buyNote\` varchar(60) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP COLUMN \`buyNote\``);
        await queryRunner.query(`ALTER TABLE \`ingredients\` DROP COLUMN \`needsBuy\``);
    }
}
