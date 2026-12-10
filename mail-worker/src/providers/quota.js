import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
dayjs.extend(utc);

const PREFIX = 'provider_quota:';

function dayKey(provider, domain) {
	return `${PREFIX}${domain}:${provider}:${dayjs.utc().format('YYYY-MM-DD')}`;
}
function monthKey(provider, domain) {
	return `${PREFIX}${domain}:${provider}:${dayjs.utc().format('YYYY-MM')}`;
}
function monthTtl() {
	const now = dayjs.utc();
	const end = now.endOf('month');
	return Math.max(60 * 60 * 24, Math.floor(end.diff(now, 'second')) + 60 * 60 * 24);
}

// 读取某渠道当前 UTC 日/月已用额度
export async function getUsage(c, provider, domain) {
	const [day, month] = await Promise.all([
		c.env.kv.get(dayKey(provider, domain)),
		c.env.kv.get(monthKey(provider, domain))
	]);
	return { day: Number(day || 0), month: Number(month || 0) };
}

// 只有发送成功才 +1；日桶 TTL 2 天，月桶到月末后多留 1 天
export async function incrUsage(c, provider, domain, count = 1) {
	const [day, month] = await Promise.all([
		c.env.kv.get(dayKey(provider, domain)),
		c.env.kv.get(monthKey(provider, domain))
	]);
	await Promise.all([
		c.env.kv.put(dayKey(provider, domain), String(Number(day || 0) + count), { expirationTtl: 60 * 60 * 48 }),
		c.env.kv.put(monthKey(provider, domain), String(Number(month || 0) + count), { expirationTtl: monthTtl() })
	]);
}

// 429 / quota exceeded：把当日桶直接顶到上限，后续请求跳过该渠道（当日熔断）
export async function markExhausted(c, provider, domain, dailyCap) {
	const cap = dailyCap > 0 ? dailyCap : Number(await c.env.kv.get(dayKey(provider, domain)) || 0) + 1;
	await c.env.kv.put(dayKey(provider, domain), String(cap), { expirationTtl: 60 * 60 * 48 });
}
