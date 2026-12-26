// 按用户按 UTC 自然日限流，内置与自定义 API 共用同一份计数，非公开接口。
import app from '../hono/hono';
import result from '../model/result';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';
import userContext from '../security/user-context';
import settingService, { parseAiSignatureConfig } from '../service/setting-service';
import aiComposeService from '../service/ai-compose-service';
import aiSignatureService from '../service/ai-signature-service';
import { nowUtcStr } from '../utils/date-uitil';

const LIMIT_KEY_PREFIX = 'ai_compose_day:';
const LIMIT_TTL = 172800; // 48 小时，覆盖 UTC 自然日切分

app.get('/ai-compose/config', async (c) => {
	const user = userContext.getUser(c);
	const userId = userContext.getUserId(c);
	const isSiteAdmin = user?.email === c.env.admin;
	const setting = await settingService.query(c);
	const cfg = setting.aiComposeConfig || {};
	const siteCfg = parseAiSignatureConfig(setting.aiSignatureConfig);
	const signatureConfig = isSiteAdmin ? siteCfg : await aiSignatureService.get(c, userId);
	return c.json(result.ok({
		enabled: cfg.enabled === 1 ? 1 : 0,
		isSiteAdmin,
		siteSignature: isSiteAdmin ? '' : (siteCfg.list?.[0]?.content || ''),
		siteAutoAttach: isSiteAdmin ? 0 : (siteCfg.autoAttach === 1 ? 1 : 0),
		signatureConfig
	}));
});

app.put('/ai-compose/signature', async (c) => {
	const user = userContext.getUser(c);
	const userId = userContext.getUserId(c);
	if (user?.email === c.env.admin) {
		throw new BizError(t('unauthorized'), 403);
	}
	const params = await c.req.json();
	const data = await aiSignatureService.set(c, userId, params);
	return c.json(result.ok(data));
});

app.post('/ai-compose/generate', async (c) => {
	const userId = await userContext.getUserId(c);
	const setting = await settingService.query(c);

	const cfg = setting.aiComposeConfig || {};
	if (cfg.enabled !== 1) {
		throw new BizError(t('aiComposeDisabled'), 403);
	}

	const params = await c.req.json();
	if (!params || !aiComposeService.MODES.includes(params.mode)) {
		throw new BizError(t('aiComposeInvalidMode'), 400);
	}

	const isSiteAdmin = userContext.getUser(c)?.email === c.env.admin;
	const limit = Number(cfg.limit);
	if (!isSiteAdmin && Number.isSafeInteger(limit) && limit > 0) {
		const day = nowUtcStr().slice(0, 10);
		const key = `${LIMIT_KEY_PREFIX}${userId}:${day}`;
		let used = 0;
		try {
			const raw = await c.env.kv.get(key);
			used = raw ? Number(raw) || 0 : 0;
		} catch (e) {
			console.warn('限流计数读取失败，降级放行: ', e?.message || e);
		}
		if (used >= limit) {
			throw new BizError(t('aiComposeRateLimit', { n: limit }), 429);
		}
		try {
			await c.env.kv.put(key, String(used + 1), { expirationTtl: LIMIT_TTL });
		} catch (e) {
			console.warn('限流计数写入失败，降级放行: ', e?.message || e);
		}
	}

	const content = await aiComposeService.generate(c, params);
	return c.json(result.ok({ content }));
});
