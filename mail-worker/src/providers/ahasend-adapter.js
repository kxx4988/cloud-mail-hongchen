import { throwHttp } from './const';

export default {
	key: 'ahasend',
	async send({ token, sendParams, accountId }) {
		if (!accountId) throw new Error('AhaSend accountId missing');
		const form = {
			from: { name: sendParams.name, email: sendParams.accountEmail },
			recipients: [...sendParams.receiveEmail].map(email => ({ email })),
			subject: sendParams.subject
		};
		if (sendParams.html) form.html_content = sendParams.html;
		if (sendParams.text) form.text_content = sendParams.text;

		const url = `https://api.ahasend.com/v2/accounts/${encodeURIComponent(accountId)}/messages`;
		const response = await fetch(url, {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify(form)
		});
		if (!response.ok) throwHttp(response.status, await response.text());
		let data = {};
		try { data = await response.json(); } catch { /* 忽略解析失败 */ }
		const rows = Array.isArray(data?.data) ? data.data : [];
		const items = [];
		for (let index = 0; index < rows.length; index++) {
			const row = rows[index];
			if (row?.status === 'error' || !row?.id) continue;
			const email = row?.recipient?.email || sendParams.receiveEmail[index] || sendParams.receiveEmail[0];
			items.push({ to: [email], id: String(row.id) });
		}
		if (items.length === 0) throw new Error('AhaSend rejected all recipients');
		return { items };
	}
};
