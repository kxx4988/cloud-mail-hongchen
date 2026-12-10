import { PROVIDERS } from './const';

export function selectProviders({ providerConfig = {}, usage = {}, single = false, singleName = '' }) {
	const candidates = [];

	for (const key of Object.keys(PROVIDERS)) {
		const meta = PROVIDERS[key];
		const cfg = providerConfig[key] || {};
		const token = cfg.token;
		if (!token) continue; // 没配 token 直接跳过

		// 单渠道模式：只留指定的那一家（没指定则按优先级取第一家）
		if (single) {
			if (singleName && singleName !== 'auto' && singleName !== key) continue;
		} else {
			if (cfg.enabled === 0) continue; // 聚合模式下尊重启用开关
		}

		const priority = Number(cfg.priority || meta.priority);
		const dailyCap = Number(cfg.dailyCap ?? meta.dailyCap);
		const monthlyCap = Number(cfg.monthlyCap ?? meta.monthlyCap);
		const used = usage[key] || { day: 0, month: 0 };

		// 额度校验：cap<=0 表示不限制（Plunk 无日上限）
		if (dailyCap > 0 && used.day >= dailyCap) continue;
		if (monthlyCap > 0 && used.month >= monthlyCap) continue;

		candidates.push({ key, token, priority, dailyCap, monthlyCap, used });
	}

	// 优先级升序；同优先级按常量表定义顺序稳定排列
	candidates.sort((a, b) => a.priority - b.priority);

	// 单渠道：只返回第一家；聚合：全部返回供逐个切换
	return single ? candidates.slice(0, 1) : candidates;
}
