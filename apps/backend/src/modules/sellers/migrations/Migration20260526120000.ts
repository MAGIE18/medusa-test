import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260526120000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "seller" ("id" text not null, "name" text not null, "email" text not null, "password_hash" text null, "api_key" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "seller_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_seller_email" ON "seller" ("email");`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_seller_deleted_at" ON "seller" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "seller_product" ("id" text not null, "seller_id" text not null, "product_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "seller_product_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_seller_product_deleted_at" ON "seller_product" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "seller_product" cascade;`);
    this.addSql(`drop table if exists "seller" cascade;`);
  }

}
