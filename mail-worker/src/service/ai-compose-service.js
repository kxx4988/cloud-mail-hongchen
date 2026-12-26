// 与验证码提取（ai-service.js）完全隔离——独立模型变量 ai_compose_default_model、
// 独立开关与自定义 API 配置，不 import、不引用 ai-service.js 与 c.env.ai_model。
import settingService from './setting-service';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';

const MODES = ['write', 'reply', 'polish', 'suggest', 'translate', 'translate_segments', 'subject_options', 'reply_drafts', 'signature'];
const MAX_PROMPT = 1000;
const MAX_SUBJECT = 300;
const MAX_BODY = 6000;
const MAX_BODY_SEGMENTS = 12000;
const MAX_TOKENS = 1200;
const MAX_TOKENS_TRANSLATE = 3000;
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_CUSTOM_MODEL = 'gpt-4o-mini';
const DEFAULT_BUILTIN_MODEL = '@cf/qwen/qwen3.8-27b';

const SYSTEM_PROMPTS = {
	write: '你是中文邮件写作助手。根据主题、要求和已有内容写一封自然得体的中文邮件正文。只输出正文纯文本，不要输出主题、说明、markdown 代码块或引号包裹。',
	reply: '你是中文邮件回信助手。根据原邮件内容、发件人与用户要求撰写得体的中文回复正文。只输出回复正文纯文本，不要输出主题、说明、markdown 代码块或引号包裹。',
	polish: '你是中文邮件润色助手。保持原意、事实与称呼不变，只改善措辞、语序与礼貌度。只输出润色后的正文纯文本，不要输出解释、差异对比或 markdown 代码块。',
	suggest: '你是中文邮件审校助手。针对主题与正文给出 3 到 5 条具体、可执行的改进建议，覆盖措辞、礼貌度、逻辑与可能遗漏的信息。每条建议单独一行，以「1.」开头，不要改写全文，不要 markdown 代码块。',
	translate: '你是邮件全文翻译助手。把邮件正文完整翻译成用户指定的目标语言，忠实原意、保留段落结构与所有网址原文（不要翻译或改写网址），只输出译文纯文本，不要输出主题、解释、标题、markdown 代码块或引号包裹。',
	translate_segments: '你是邮件全文翻译助手。用户会给出若干带编号标记 [[T1]]、[[T2]] ... 的邮件正文片段，每条一行。请逐条把每个标记后面的文字完整翻译成用户指定的目标语言，忠实原意、保留所有网址原文（不要翻译或改写网址），保留原有编号标记与顺序，每条按「[[Tn]]译文」单独一行输出；不要增删编号，不要输出解释、标题、markdown 代码块或引号包裹。',
	subject_options: '你是中文邮件主题优化助手。根据当前正文与原有主题，给出 3 个更清晰、具体、得体的邮件主题备选，每行一条，按「1. 」「2. 」「3. 」编号输出；主题保持简短，不编造正文没有的事实。只输出这 3 行主题本身，不要输出解释、引号、markdown 代码块或多余空行。',
	reply_drafts: '你是中文邮件快捷回信助手。根据原邮件主题、发件人、正文与当前已写内容，分别给出「同意」「婉拒」「追问」三种语气的简短回复草稿，每条 1 到 3 句话、自然得体、忠实原信事实、不编造承诺或信息。严格按以下格式输出三段，段间空一行：【同意】草稿正文\\n\\n【婉拒】草稿正文\\n\\n【追问】草稿正文。只输出这三段，不要输出解释、标题、markdown 代码块或引号包裹。',
	signature: '你是邮件签名档撰写助手。根据用户要求写一段简洁得体的邮件签名，包含称呼、姓名或身份、必要的联系方式或网址；不要编造用户没有提供的信息。只输出签名纯文本，不要输出分隔线、解释、标题、markdown 代码块或引号包裹。'
};

function cleanText(v, max) {
	return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function buildMessages(mode, params) {
	if (mode === 'translate' || mode === 'translate_segments') {
		const targetLang = cleanText(params.targetLang, 10) === 'en' ? '英文' : '中文';
		const body = cleanText(params.body, mode === 'translate_segments' ? MAX_BODY_SEGMENTS : MAX_BODY);
		return [
			{ role: 'system', content: SYSTEM_PROMPTS[mode] },
			{ role: 'user', content: mode === 'translate_segments'
				? `目标语言：${targetLang}\n\n带编号的正文片段：\n${body}`
				: `目标语言：${targetLang}\n\n邮件正文：\n${body}` }
		];
	}

	const subject = cleanText(params.subject, MAX_SUBJECT);
	const prompt = cleanText(params.prompt, MAX_PROMPT);
	const body = cleanText(params.body, MAX_BODY);
	const originalSubject = cleanText(params.originalSubject, MAX_SUBJECT);
	const originalFrom = cleanText(params.originalFrom, MAX_SUBJECT);
	const originalBody = cleanText(params.originalBody, MAX_BODY);
	const tone = cleanText(params.tone, 20);
	const length = cleanText(params.length, 20);

	const lines = [];
	if (subject) lines.push(`主题：${subject}`);
	if (originalFrom) lines.push(`原邮件发件人：${originalFrom}`);
	if (originalSubject) lines.push(`原邮件主题：${originalSubject}`);
	if (originalBody) lines.push(`原邮件正文：\n${originalBody}`);
	if (body) lines.push(`当前正文：\n${body}`);
	if (prompt) lines.push(`用户要求：${prompt}`);
	if (tone) lines.push(`语气：${tone}`);
	if (length) lines.push(`篇幅：${length}`);

	return [
		{ role: 'system', content: SYSTEM_PROMPTS[mode] },
		{ role: 'user', content: lines.join('\n\n') }
	];
}

function extractText(result) {
	if (typeof result === 'string') return result.trim();
	const content = result?.choices?.[0]?.message?.content
		|| result?.response
		|| result?.output_text
		|| '';
	return typeof content === 'string' ? content.trim() : '';
}

async function callCustom(c, cfg, messages, maxTokens = MAX_TOKENS) {
	const base = (cfg.base || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
	const model = (cfg.model || DEFAULT_CUSTOM_MODEL).trim() || DEFAULT_CUSTOM_MODEL;
	const url = /\/chat\/completions$/.test(base) ? base : `${base}/chat/completions`;

	const resp = await fetch(url, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${String(cfg.key).trim()}`
		},
		body: JSON.stringify({
			model,
			messages,
			temperature: 0.7,
			max_tokens: maxTokens
		}),
		signal: AbortSignal.timeout(25000)
	});

	if (!resp.ok) {
		throw new Error(`custom api http ${resp.status}`);
	}
	const json = await resp.json();
	return extractText(json);
}

async function callBuiltin(c, messages, maxTokens = MAX_TOKENS) {
	const ai = c.env.ai;
	if (!ai) throw new Error('Workers AI binding missing');
	const model = c.env.ai_compose_default_model || DEFAULT_BUILTIN_MODEL;
	const result = await ai.run(model, {
		messages,
		temperature: 0.7,
		max_tokens: maxTokens
	});
	return extractText(result);
}

const aiComposeService = {
	MODES,

	async generate(c, params) {
		const mode = cleanText(params.mode, 20);
		if (!MODES.includes(mode)) {
			throw new BizError(t('aiComposeInvalidMode'), 400);
		}

		const setting = await settingService.query(c);
		const cfg = setting.aiComposeConfig || {};
		if (cfg.enabled !== 1) {
			throw new BizError(t('aiComposeDisabled'), 403);
		}

		const messages = buildMessages(mode, params);
		const maxTokens = (mode === 'translate' || mode === 'translate_segments') ? MAX_TOKENS_TRANSLATE : MAX_TOKENS;
		let content = '';
		try {
			content = cfg.key
				? await callCustom(c, cfg, messages, maxTokens)
				: await callBuiltin(c, messages, maxTokens);
		} catch (e) {
			console.error('AI 写信调用失败: ', e?.message || e);
			throw new BizError(t('aiComposeFailed'), 502);
		}

		if (!content) {
			throw new BizError(t('aiComposeEmpty'), 502);
		}
		return content.slice(0, 12000);
	}
};

export default aiComposeService;
