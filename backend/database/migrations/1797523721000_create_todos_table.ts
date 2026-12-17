import {BaseSchema} from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
  protected tableName = 'todos';

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable();
      table
        .integer('user_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE');
      table.bigInteger('key_number').notNullable();
      table.string('title', 255).notNullable();
      table.text('description').notNullable().defaultTo('');
      table.boolean('completed').notNullable().defaultTo(false);

      table.timestamp('created_at', {useTz: true}).notNullable();
      table.timestamp('updated_at', {useTz: true}).notNullable();
      table.timestamp('deleted_at', {useTz: true}).nullable();

      table.unique(['user_id', 'key_number']);
    });
  }

  async down() {
    this.schema.dropTable(this.tableName);
  }
}
