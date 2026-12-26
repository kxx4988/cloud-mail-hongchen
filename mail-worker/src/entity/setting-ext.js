import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// 依附官方功能的自研列（自动清理、Telegram 通知、发信聚合、通知绑定限额）仍留在 setting 原处。
export const settingExt = sqliteTable('setting_ext', {
	id: integer('id').primaryKey(),
	imapGatewayDomain: text('imap_gateway_domain').default('').notNull(),
	imapHbKey: text('imap_hb_key').default('').notNull(),
	imapHbTime: text('imap_hb_time').default('').notNull(),
	imapHbFirstTime: text('imap_hb_first_time').default('').notNull(),
	imapHbVersion: text('imap_hb_version').default('').notNull(),
	imapHbCertDays: integer('imap_hb_cert_days').default(-1).notNull(),
	imapHbDomain: text('imap_hb_domain').default('').notNull(),
	imapFailLimit: integer('imap_fail_limit').default(30).notNull(),
	imapFailWindow: integer('imap_fail_window').default(900).notNull(),
	aiComposeConfig: text('ai_compose_config').default('{}').notNull(),
	aiSignatureConfig: text('ai_signature_config').default('{}').notNull()
});
export default settingExt
