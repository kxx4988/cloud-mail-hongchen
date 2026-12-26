import {ref} from 'vue';
import http from '@/axios/index.js';

const cachedEnabled = localStorage.getItem('cm-ai-compose-enabled');
export const aiComposeEnabled = ref(cachedEnabled === null ? null : cachedEnabled === '1');

export const isSiteAdmin = ref(false);
export const siteSignature = ref('');
export const siteAutoAttach = ref(0);
export const personalSignature = ref({autoAttach: 0, list: []});

export function syncAiComposeEnabled(enabled) {
    aiComposeEnabled.value = Number(enabled) === 1;
    localStorage.setItem('cm-ai-compose-enabled', aiComposeEnabled.value ? '1' : '0');
}

export async function refreshAiComposeConfig() {
    try {
        const data = await http.get('/ai-compose/config', {noMsg: true});
        syncAiComposeEnabled(data?.enabled);
        isSiteAdmin.value = !!data?.isSiteAdmin;
        siteSignature.value = String(data?.siteSignature || '');
        siteAutoAttach.value = Number(data?.siteAutoAttach) === 1 ? 1 : 0;
        personalSignature.value = data?.signatureConfig || {autoAttach: 0, list: []};
    } catch (e) {
        syncAiComposeEnabled(0);
        isSiteAdmin.value = false;
        siteSignature.value = '';
        siteAutoAttach.value = 0;
        personalSignature.value = {autoAttach: 0, list: []};
    }
    return aiComposeEnabled.value;
}

export function aiSignatureSet(cfg) {
    return http.put('/ai-compose/signature', cfg);
}

export function aiComposeGenerate(payload) {
    return http.post('/ai-compose/generate', payload, {timeout: 40 * 1000});
}
