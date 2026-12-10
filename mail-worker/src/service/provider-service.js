import { PROVIDERS, PROVIDER_KEYS, tokenKey, stampedId } from '../providers/const';
import { getUsage, incrUsage, markExhausted } from '../providers/quota';
import { selectProviders } from '../providers/selector';
import resendAdapter from '../providers/resend-adapter';
import plunkAdapter from '../providers/plunk-adapter';
import ahasendAdapter from '../providers/ahasend-adapter';

const adapters = {
	resend: resendAdapter,
	plunk: plunkAdapter,
	ahasend: ahasendAdapter
};

const providerService = {

	// providers 在 KV/query 里是 JSON 字符串（refresh 只 parse resend_tokens），兼容字符串与对象
	parseProviders(raw) {
		if (!raw) return {};
		if (typeof raw === 'object') return raw;
		try { return JSON.parse(raw) || {}; } catch { return {}; }
	},

	buildProviderConfig(domain, resendTokens, providersSetting) {
		const domains = this.parseProviders(providersSetting);
		const perDomain = domains[domain] || {};
		const config = {};
		for (const key of PROVIDER_KEYS) {
			const meta = PROVIDERS[key];
			const stored = perDomain[key] || {};
			config[key] = {
				token: resendTokens[tokenKey(key, domain)] || '',
				accountId: stored.accountId || '',
				enabled: stored.enabled === undefined ? 1 : Number(stored.enabled),
				priority: stored.priority === undefined ? meta.priority : Number(stored.priority),
				dailyCap: stored.dailyCap === undefined ? meta.dailyCap : Number(stored.dailyCap),
				monthlyCap: stored.monthlyCap === undefined ? meta.monthlyCap : Number(stored.monthlyCap)
			};
		}
		return config;
	},

	// 统一发信入口（generator）：站外、无 Cloudflare 时由 email-service 调用。
	// context 含 domain/resendTokens/providersSetting/aggregationEnabled/singleName/sendParams/saveParams/separate。
	// save 由 email-service 注入，避免本文件 import email-service 形成循环依赖。
	async *send(c, context, save) {
		const {
			domain, resendTokens, providersSetting, aggregationEnabled, singleName,
			sendParams, saveParams, separate
		} = context;
		const parsed = this.parseProviders(providersSetting);
		const chosen = singleName || parsed._single || '';

		const providerConfig = this.buildProviderConfig(domain, resendTokens, providersSetting);
		const single = !aggregationEnabled;
		const usage = {};
		if (!single) {
			await Promise.all(PROVIDER_KEYS.map(async key => {
				usage[key] = await getUsage(c, key, domain);
			}));
		}
		const candidates = selectProviders({ providerConfig, usage, single, singleName: chosen });

		if (candidates.length === 0) {
			yield { error: { message: 'noSendProvider' } };
			return;
		}

		const recipientGroups = separate
			? sendParams.receiveEmail.map(address => [address])
			: [sendParams.receiveEmail];

		for (const receiveEmail of recipientGroups) {
			let delivered = false;
			let lastError = '';
			const groupSendParams = { ...sendParams, receiveEmail };

			for (const candidate of candidates) {
				const adapter = adapters[candidate.key];
				try {
					const result = await adapter.send({
						token: candidate.token,
						accountId: providerConfig[candidate.key]?.accountId || '',
						sendParams: groupSendParams,
						separate
					});
					if (result.error) {
						lastError = result.error.message || 'provider error';
						continue;
					}
					const emails = [];
					for (const item of result.items) {
						emails.push(await save({
							...saveParams,
							receiveEmail: item.to,
							providerId: stampedId(candidate.key, item.id),
							provider: candidate.key
						}));
					}
					// 成功才计数
					if (!single) await incrUsage(c, candidate.key, domain, deliveredCount(groupSendParams));
					yield { emails };
					delivered = true;
					break;
				} catch (error) {
					lastError = error.message || 'provider error';
					if (error.kind === 'rate-limited') {
						// 429：熔断该渠道当日额度，切下一家
						await markExhausted(c, candidate.key, domain, candidate.dailyCap);
						continue;
					}
					if (error.kind === 'auth') {
						// 401/403：跳过，不反复重试
						continue;
					}
					// 其它网络错误：聚合模式切下一家，单渠道直接失败
					continue;
				}
			}

			if (!delivered) {
				yield { error: { message: lastError || 'noSendProvider' } };
				return;
			}
		}
	},

	// 查询某域名各渠道的实时额度（供前端设置页展示，读 KV 不产生外部 API 调用）
	async usageList(c, domain, resendTokens, providersSetting) {
		const config = this.buildProviderConfig(domain, resendTokens, providersSetting);
		const result = {};
		await Promise.all(PROVIDER_KEYS.map(async key => {
			const used = await getUsage(c, key, domain);
			result[key] = {
				configured: !!config[key].token,
				enabled: config[key].enabled,
				priority: config[key].priority,
				dailyCap: config[key].dailyCap,
				monthlyCap: config[key].monthlyCap,
				dayUsed: used.day,
				monthUsed: used.month
			};
		}));
		return result;
	}
};

function deliveredCount(sendParams) {
	return (sendParams.receiveEmail?.length || 0)
		+ (sendParams.ccEmail?.length || 0)
		+ (sendParams.bccEmail?.length || 0);
}

export default providerService;
