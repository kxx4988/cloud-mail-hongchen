import app from '../hono/hono';
import aggWebhookService from '../service/agg-webhook-service';

async function expectedSecret(c) {
	const bytes = new TextEncoder().encode('agg-webhook:' + c.env.jwt_secret);
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

app.post('/agg-webhooks/:provider', async (c) => {
	const provider = c.req.param('provider');
	const secret = c.req.query('secret');
	if (!secret || secret !== await expectedSecret(c)) {
		return c.text('unauthorized', 401);
	}
	const allowed = ['resend', 'plunk', 'ahasend'];
	if (!allowed.includes(provider)) {
		return c.text('unknown provider', 400);
	}
	try {
		const raw = await c.req.text();
		if (!raw || raw.trim() === '') return c.text('success', 200);
		let body;
		try { body = JSON.parse(raw); } catch { return c.text('success', 200); }
		if (!body) return c.text('success', 200);
		await aggWebhookService.handle(c, body, provider);
		return c.text('success', 200);
	} catch (e) {
		// webhook 不返回 500，避免厂商反复重试
		console.warn('[agg-webhook]', provider, e.message);
		return c.text('success', 200);
	}
});
