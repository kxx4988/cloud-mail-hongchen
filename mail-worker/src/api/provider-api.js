import app from '../hono/hono';
import result from '../model/result';
import settingService from '../service/setting-service';
import providerService from '../service/provider-service';

app.get('/provider/usage', async (c) => {
	const setting = await settingService.query(c);
	const domain = c.req.query('domain');
	if (!domain) return c.json(result.ok({}));
	const data = await providerService.usageList(
		c,
		domain,
		setting.resendTokens || {},
		setting.providers || {}
	);
	return c.json(result.ok(data));
});

app.get('/provider/webhookSecret', async (c) => {
	const bytes = new TextEncoder().encode('agg-webhook:' + c.env.jwt_secret);
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	const secret = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
	return c.json(result.ok({ secret }));
});
