import orm from '../entity/orm';
import { eq } from 'drizzle-orm';
import userSignature from '../entity/user-signature';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';
import {
	parseAiSignatureConfig,
	signatureUnits,
	SIGNATURE_MAX_COUNT,
	SIGNATURE_MAX_UNITS
} from './setting-service';

const aiSignatureService = {

	async get(c, userId) {
		const row = await orm(c).select().from(userSignature).where(eq(userSignature.userId, userId)).get();
		return row?.config ? parseAiSignatureConfig(row.config) : { autoAttach: 0, list: [] };
	},

	async set(c, userId, incoming) {
		const current = await this.get(c, userId);
		const next = parseAiSignatureConfig(current);
		const body = incoming && typeof incoming === 'object' ? incoming : {};
		if (body.autoAttach !== undefined) {
			next.autoAttach = Number(body.autoAttach) === 1 ? 1 : 0;
		}
		if (body.list !== undefined) {
			if (!Array.isArray(body.list) || body.list.length > SIGNATURE_MAX_COUNT) {
				throw new BizError(t('signatureCountLimit'));
			}
			const list = [];
			for (const item of body.list) {
				const content = String(item?.content || '').trim();
				if (!content) continue;
				if (signatureUnits(content) > SIGNATURE_MAX_UNITS) {
					throw new BizError(t('signatureCharLimit'));
				}
				list.push({ id: String(item?.id || `sig_${Date.now()}`), content });
				if (list.length > SIGNATURE_MAX_COUNT) {
					throw new BizError(t('signatureCountLimit'));
				}
			}
			next.list = list;
		}
		if (body.content !== undefined) {
			const content = String(body.content || '').trim();
			if (signatureUnits(content) > SIGNATURE_MAX_UNITS) {
				throw new BizError(t('signatureCharLimit'));
			}
			next.list = [{ id: `sig_${Date.now()}`, content }];
		}
		const config = JSON.stringify(next);
		await orm(c).insert(userSignature).values({ userId, config })
			.onConflictDoUpdate({ target: userSignature.userId, set: { config } }).run();
		return next;
	}
};

export default aiSignatureService;
