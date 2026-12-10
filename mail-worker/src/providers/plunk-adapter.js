import { throwHttp } from './const';

export default {
	key: 'plunk',
	async send({ token, sendParams }) {
		const form = {
			to: [...sendParams.receiveEmail],
			from: { name: sendParams.name, email: sendParams.accountEmail },
			subject: sendParams.subject
		};
		if (sendParams.html) form.body = sendParams.html;
		else if (sendParams.text) form.body = `<pre>${sendParams.text}</pre>`;
		if (sendParams.ccEmail.length > 0) form.cc = [...sendParams.ccEmail];
		if (sendParams.bccEmail.length > 0) form.bcc = [...sendParams.bccEmail];
		if (sendParams.sendType === 'reply' && sendParams.messageId) {
			form.headers = { 'in-reply-to': sendParams.messageId, references: sendParams.messageId };
		}

		const response = await fetch('https://next-api.useplunk.com/v1/send', {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify(form)
		});
		if (!response.ok) throwHttp(response.status, await response.text());
		let data = {};
		try { data = await response.json(); } catch { /* 忽略解析失败 */ }
		return { items: [{ to: sendParams.receiveEmail, id: String(data?.data?.emails?.[0]?.email || data.id || data.messageId || '') }] };
	}
};
