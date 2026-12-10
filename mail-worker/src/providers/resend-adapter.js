import { Resend } from 'resend';
import { toBase64, attMeta } from './const';

async function toResendAttachments(attachments = []) {
	const result = [];
	for (const attachment of attachments) {
		const content = await toBase64(attachment);
		if (!content) continue;
		const meta = attMeta(attachment);
		result.push({
			filename: meta.filename,
			content,
			contentType: meta.contentType,
			...(meta.contentId ? { contentId: meta.contentId, disposition: 'inline' } : {})
		});
	}
	return result;
}

export default {
	key: 'resend',

	// separate=true 用批量接口；返回统一结构 { items: [{ to, id }], error }
	async send({ token, sendParams, separate }) {
		const resend = new Resend(token);
		const base = {
			from: `${sendParams.name} <${sendParams.accountEmail}>`,
			subject: sendParams.subject,
			text: sendParams.text,
			html: sendParams.html
		};
		if (sendParams.sendType === 'reply' && sendParams.messageId) {
			base.headers = { 'in-reply-to': sendParams.messageId, references: sendParams.messageId };
		}

		if (!separate) {
			const form = { ...base, to: [...sendParams.receiveEmail] };
			if (sendParams.ccEmail.length > 0) form.cc = [...sendParams.ccEmail];
			if (sendParams.bccEmail.length > 0) form.bcc = [...sendParams.bccEmail];
			const atts = await toResendAttachments(sendParams.attachments);
			if (atts.length > 0) form.attachments = atts;
			const result = await resend.emails.send(form);
			if (result.error) return { error: result.error };
			return { items: [{ to: sendParams.receiveEmail, id: result.data?.id }] };
		}

		// 批量接口不支持附件，附件已由上层拦截
		const batch = sendParams.receiveEmail.map(address => ({
			...base,
			to: [address],
			...(sendParams.ccEmail.length > 0 ? { cc: sendParams.ccEmail } : {}),
			...(sendParams.bccEmail.length > 0 ? { bcc: sendParams.bccEmail } : {})
		}));
		const result = await resend.batch.send(batch, { batchValidation: 'strict' });
		if (result.error) return { error: result.error };
		return {
			items: sendParams.receiveEmail.map((address, index) => ({ to: [address], id: result.data?.data?.[index]?.id }))
		};
	}
};
