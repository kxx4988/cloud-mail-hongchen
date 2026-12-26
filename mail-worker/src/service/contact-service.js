import contactDao from '../dao/contact-dao';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';
import userService from './user-service';
import roleService from './role-service';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const contactService = {

	normalizeEmail(value) {
		return String(value || '').trim().toLowerCase();
	},

	checkEmail(email) {
		if (!EMAIL_RE.test(email)) {
			throw new BizError(t('contactInvalidEmail'));
		}
	},

	async checkContactLimit(c, userId, incomingCount) {
		const count = Number(incomingCount) || 0;
		if (count <= 0) return;
		const userRow = await userService.selectById(c, userId);
		if (userRow?.email === c.env.admin) return;
		const roleRow = await roleService.selectByUserId(c, userId);
		const limit = Number(roleRow?.contactCount);
		if (!(limit > 0)) return;
		const current = await contactDao.count(c, userId);
		if (current + count > limit) {
			throw new BizError(t('contactLimit', { limit, current }), 403);
		}
	},

	async list(c, params, userId) {
		const data = await contactDao.list(c, userId, params?.text);
		return { list: data };
	},

	async add(c, params, userId) {
		const email = contactService.normalizeEmail(params?.email);
		contactService.checkEmail(email);
		const exist = await contactDao.findByEmail(c, userId, email);
		if (exist) {
			throw new BizError(t('contactExists'));
		}
		await contactService.checkContactLimit(c, userId, 1);
		const name = String(params?.name || '').trim().slice(0, 50);
		await contactDao.insert(c, { userId, name, email, source: 0 });
	},

	async update(c, params, userId) {
		const contactId = Number(params?.contactId);
		if (!Number.isFinite(contactId) || contactId <= 0) {
			throw new BizError(t('contactInvalidEmail'));
		}
		const email = contactService.normalizeEmail(params?.email);
		contactService.checkEmail(email);
		const dup = await contactDao.findByEmail(c, userId, email);
		if (dup && dup.contactId !== contactId) {
			throw new BizError(t('contactExists'));
		}
		const name = String(params?.name || '').trim().slice(0, 50);
		await contactDao.update(c, userId, contactId, { name, email, updateTime: new Date().toISOString() });
	},

	async delete(c, params, userId) {
		const contactId = Number(params?.contactId);
		if (!Number.isFinite(contactId) || contactId <= 0) {
			throw new BizError(t('contactInvalidEmail'));
		}
		await contactDao.remove(c, userId, contactId);
	},

	async batchAdd(c, params, userId) {
		let items = [];
		if (Array.isArray(params?.items)) {
			items = params.items.map(item => ({
				email: contactService.normalizeEmail(item?.email),
				name: String(item?.name || '').trim().slice(0, 50),
				source: 1
			})).filter(item => EMAIL_RE.test(item.email));
		} else {
			const emails = Array.isArray(params?.emails) ? params.emails : [];
			items = [...new Set(emails.map(contactService.normalizeEmail).filter(item => EMAIL_RE.test(item)))]
				.map(email => ({ email, name: '', source: 1 }));
		}
		const map = new Map();
		for (const item of items) {
			const prev = map.get(item.email);
			if (!prev || (!prev.name && item.name)) map.set(item.email, item);
		}
		const unique = [...map.values()].slice(0, 500);
		if (!unique.length) {
			return { added: 0, skipped: 0 };
		}
		const existRows = await contactDao.findByEmails(c, userId, unique.map(item => item.email));
		const exist = new Set(existRows.map(row => row.email));
		const values = unique.filter(item => !exist.has(item.email)).map(item => ({
			userId, name: item.name, email: item.email, source: item.source
		}));
		await contactService.checkContactLimit(c, userId, values.length);
		await contactDao.batchInsert(c, values);
		return { added: values.length, skipped: unique.length - values.length };
	}
};

export default contactService;
