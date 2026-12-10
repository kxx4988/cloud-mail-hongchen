export const PROVIDERS = {
	resend: { key: 'resend', label: 'Resend', dailyCap: 100, monthlyCap: 3000, priority: 1 },
	plunk: { key: 'plunk', label: 'Plunk', dailyCap: 0, monthlyCap: 1000, priority: 2 },
	ahasend: { key: 'ahasend', label: 'AhaSend', dailyCap: 0, monthlyCap: 1000, priority: 3 }
};
export const PROVIDER_KEYS = Object.keys(PROVIDERS);

// token 复用官方 setting.resend_tokens：Resend 用裸域名，其余两家（Plunk/AhaSend）用 "provider:domain" 前缀
export function tokenKey(provider, domain) {
	return provider === 'resend' ? domain : `${provider}:${domain}`;
}

// 发信记录 id 带前缀，webhook 据此区分渠道（Resend 保持裸 id，兼容原 resend webhook）
export function stampedId(provider, id) {
	return provider === 'resend' ? String(id ?? '') : `${provider}:${id}`;
}

// 附件转 base64（与 email-service.toAttachmentBase64 同口径，独立实现外挂、不改官方）
export async function toBase64(attachment) {
	let content = attachment?.content;
	if (!content) return null;
	if (typeof content === 'string') {
		if (content.startsWith('data:')) content = content.split(',')[1] || content;
		return content.replace(/\s+/g, '');
	}
	let bytes;
	if (typeof content.arrayBuffer === 'function') bytes = new Uint8Array(await content.arrayBuffer());
	else if (content instanceof ArrayBuffer) bytes = new Uint8Array(content);
	else if (Array.isArray(content) || content instanceof Uint8Array) bytes = new Uint8Array(content);
	else return null;
	let binary = '';
	for (let i = 0; i < bytes.length; i += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	}
	return btoa(binary);
}

export function attMeta(attachment) {
	return {
		filename: attachment.filename || attachment.name || 'attachment',
		contentType: attachment.contentType || attachment.mimeType || attachment.type || 'application/octet-stream',
		contentId: attachment.contentId || null
	};
}

// 统一 HTTP 错误分类，供上层做 429 熔断 / 401-403 跳过
export function classifyHttp(status, bodyText = '') {
	const text = String(bodyText || '').toLowerCase();
	let code = status;
	if (!code) {
		if (/rate.?limit|too many|quota|429/.test(text)) code = 429;
		else if (/unauthor|invalid api key|401/.test(text)) code = 401;
		else if (/forbidden|403/.test(text)) code = 403;
	}
	return {
		code,
		rateLimited: code === 429,
		authError: code === 401 || code === 403,
		message: text.slice(0, 200)
	};
}

// 渠道调用失败统一抛出，带 kind 供上层判断
export class ProviderError extends Error {
	constructor(message, kind = 'error', status = 0) {
		super(message);
		this.kind = kind; // 'rate-limited' | 'auth' | 'error'
		this.status = status;
	}
}

export function throwHttp(status, bodyText) {
	const info = classifyHttp(status, bodyText);
	const kind = info.rateLimited ? 'rate-limited' : (info.authError ? 'auth' : 'error');
	throw new ProviderError(info.message || `HTTP ${status}`, kind, status);
}
