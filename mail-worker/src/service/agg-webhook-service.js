import emailService from './email-service';
import { emailConst } from '../const/entity-const';
import { stampedId } from '../providers/const';

const aggWebhookService = {

	async handle(c, body, provider) {
		if (!body || typeof body !== 'object') return;
		const event = this.parseEvent(provider, body);
		if (!event || !event.id) return;
		await emailService.updateEmailStatus(c, {
			resendEmailId: stampedId(provider, event.id),
			status: event.status,
			message: event.message || null
		});
	},

	// 把不同厂商事件名映射为统一 { id, status, message }
	parseEvent(provider, body) {
		const st = emailConst.status;
		let id = '';
		let status = st.SENT;
		let message = null;
		let type = '';

		if (provider === 'resend') {
			type = body.type || '';
			id = body.data?.email_id || '';
			if (type === 'email.delivered') status = st.DELIVERED;
			else if (type === 'email.complained') status = st.COMPLAINED;
			else if (type === 'email.bounced') { status = st.BOUNCED; message = JSON.stringify(body.data?.bounce || {}); }
			else if (type === 'email.delivery_delayed') status = st.DELAYED;
			else if (type === 'email.failed') { status = st.FAILED; message = body.data?.failed?.reason || null; }
		} else if (provider === 'plunk') {
			type = body.type || (typeof body.event === 'string' ? body.event : '') || '';
			id = body.id || body.messageId || body.emailId || body.event?.emailId || '';
			const ev = body.event && typeof body.event === 'object' ? body.event : {};
			const softBounce = ev.bounceType === 'Transient' || ev.transientBounce === true;
			if (/deliver/i.test(type) || ev.deliveredAt) status = st.DELIVERED;
			else if (/bounce/i.test(type) || ev.bouncedAt || (ev.bounceType && !softBounce)) status = st.BOUNCED;
			else if (/complain|spam/i.test(type) || ev.complainedAt) status = st.COMPLAINED;
			else if (/fail/i.test(type)) status = st.FAILED;
			else if (/delay|defer/i.test(type) || softBounce) status = st.DELAYED;
		} else if (provider === 'ahasend') {
			type = body.type || '';
			id = body.data?.id || body.data?.message_id_header || body.id || '';
			if (type === 'message.delivered') status = st.DELIVERED;
			else if (type === 'message.bounced') { status = st.BOUNCED; message = JSON.stringify(body.data?.delivery_attempt || {}); }
			else if (type === 'message.complained') status = st.COMPLAINED;
			else if (type === 'message.transient_error') status = st.DELAYED;
			else if (type === 'message.failed') { status = st.FAILED; message = body.data?.classification || null; }
		}

		return { id: String(id), status, message };
	}
};

export default aggWebhookService;
