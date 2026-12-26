import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// 建站超管（c.env.admin）仍用 setting_ext.ai_signature_config 作为站点签名，旧列不动、不迁移。
export const userSignature = sqliteTable('user_signature', {
	userId: integer('user_id').primaryKey(),
	config: text('config').default('{}').notNull()
});
export default userSignature;
