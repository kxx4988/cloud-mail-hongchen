<template>
  <el-dialog v-model="visible" :title="t('aiComposeTitle')" width="620px" class="ai-compose-dialog" @closed="onClosed">
    <div class="ac-tabs">
      <span v-for="m in modes" :key="m" class="ac-tab" :class="{'ac-tab-active': activeMode === m}" @click="switchMode(m)">
        {{ t('aiCompose' + m) }}
      </span>
      <span v-if="activeMode === 'Reply'" class="ac-quick-btn" @click="genQuickDrafts">
        {{ quickLoading ? t('aiComposeDraftLoading') : t('aiComposeQuickDrafts') }}
      </span>
    </div>

    <div v-if="quickDrafts.length" class="ac-drafts">
      <div v-for="d in quickDrafts" :key="d.label" class="ac-draft-card">
        <div class="ac-draft-head">
          <span class="ac-draft-label">{{ d.label }}</span>
          <span class="ac-draft-fill" @click="applyDraft(d.text)">{{ t('aiComposeFillBody') }}</span>
        </div>
        <div class="ac-draft-text">{{ d.text }}</div>
      </div>
    </div>

    <div class="ac-body">
      <div class="ac-row" v-if="activeMode !== 'Polish' && activeMode !== 'Suggest'">
        <div class="ac-label">{{ t('subject') }}</div>
        <el-input v-model="subjectText" size="small" :placeholder="t('subject')" maxlength="300"/>
      </div>

      <div class="ac-row">
        <div class="ac-label">{{ t('aiComposePrompt') }}</div>
        <el-input v-model="prompt" type="textarea" :rows="3" maxlength="1000" :placeholder="t('aiComposePromptPlaceholder')"/>
      </div>

      <div class="ac-row ac-opts">
        <div class="ac-opt">
          <span class="ac-label">{{ t('aiComposeTone') }}</span>
          <el-select v-model="tone" size="small" style="width: 130px">
            <el-option :label="t('aiComposeToneDefault')" value=""/>
            <el-option :label="t('aiComposeToneFormal')" value="正式"/>
            <el-option :label="t('aiComposeToneSimple')" value="简洁"/>
            <el-option :label="t('aiComposeToneFriendly')" value="友好"/>
          </el-select>
        </div>
        <div class="ac-opt">
          <span class="ac-label">{{ t('aiComposeLength') }}</span>
          <el-select v-model="length" size="small" style="width: 130px">
            <el-option :label="t('aiComposeLengthDefault')" value=""/>
            <el-option :label="t('aiComposeLengthShort')" value="简短"/>
            <el-option :label="t('aiComposeLengthMedium')" value="适中"/>
          </el-select>
        </div>
      </div>

      <div class="ac-context">{{ t('aiComposeContext') }}</div>

      <div class="ac-row">
        <div class="ac-label">{{ t('aiComposeResult') }}</div>
        <el-input v-model="result" type="textarea" :rows="8" readonly :placeholder="t('aiComposeResultPlaceholder')"/>
      </div>
    </div>

    <template #footer>
      <div class="ac-footer">
        <el-button size="small" :loading="loading" @click="doGenerate">{{ t('aiComposeGenerate') }}</el-button>
        <el-button size="small" :disabled="!result" @click="doCopy">{{ t('aiComposeCopy') }}</el-button>
        <el-button v-if="activeMode !== 'Suggest'" size="small" :disabled="!result" @click="doApply('insert')">{{ t('aiComposeInsert') }}</el-button>
        <el-button v-if="activeMode !== 'Suggest'" size="small" type="primary" :disabled="!result" @click="doApply('replace')">{{ t('aiComposeReplace') }}</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue';
import {useI18n} from 'vue-i18n';
import {ElMessage} from 'element-plus';
import {aiComposeEnabled, aiComposeGenerate} from '@/request/ai-compose.js';

const props = defineProps({
  modelValue: {type: Boolean, default: false},
  mode: {type: String, default: 'Write'},
  subject: {type: String, default: ''},
  body: {type: String, default: ''},
  originalSubject: {type: String, default: ''},
  originalFrom: {type: String, default: ''},
  originalBody: {type: String, default: ''}
});
const emit = defineEmits(['update:modelValue', 'apply']);
const {t} = useI18n();

const visible = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v)
});
const modes = ['Write', 'Reply', 'Polish', 'Suggest'];
const activeMode = ref(props.mode);
const subjectText = ref(props.subject);
const prompt = ref('');
const tone = ref('');
const length = ref('');
const result = ref('');
const loading = ref(false);
const quickDrafts = ref([]);
const quickLoading = ref(false);

watch(() => props.modelValue, v => {
  if (v) {
    activeMode.value = props.mode;
    subjectText.value = props.subject;
    prompt.value = '';
    result.value = '';
    quickDrafts.value = [];
  }
});

function switchMode(m) {
  activeMode.value = m;
  result.value = '';
  quickDrafts.value = [];
}

function onClosed() {
  result.value = '';
  prompt.value = '';
  quickDrafts.value = [];
}

async function genQuickDrafts() {
  if (aiComposeEnabled.value !== true || quickLoading.value) return;
  if (!props.originalBody && !props.body) {
    ElMessage({message: t('aiComposeNeedBody'), type: 'warning', plain: true});
    return;
  }
  quickLoading.value = true;
  quickDrafts.value = [];
  try {
    const data = await aiComposeGenerate({
      mode: 'reply_drafts',
      subject: subjectText.value,
      body: props.body,
      originalSubject: props.originalSubject,
      originalFrom: props.originalFrom,
      originalBody: props.originalBody
    });
    const raw = String(data?.content || '').trim();
    const matches = [...raw.matchAll(/【([^】]+)】([\s\S]*?)(?=【[^】]+】|$)/g)]
      .map(m => ({label: m[1].trim(), text: m[2].trim()}))
      .filter(d => d.label && d.text);
    if (matches.length) {
      quickDrafts.value = matches.slice(0, 3);
    } else {
      result.value = raw;
    }
  } catch (e) {
    // axios 拦截器已弹出错误提示
  } finally {
    quickLoading.value = false;
  }
}

function applyDraft(text) {
  emit('apply', {content: text, action: 'replace', mode: activeMode.value});
  visible.value = false;
}

async function doGenerate() {
  const isPolish = activeMode.value === 'Polish' || activeMode.value === 'Suggest';
  if (isPolish && !props.body) {
    ElMessage({message: t('aiComposeNeedBody'), type: 'warning', plain: true});
    return;
  }
  if (!isPolish && !subjectText.value.trim() && !prompt.value.trim() && !props.originalBody) {
    ElMessage({message: t('aiComposeNeedInput'), type: 'warning', plain: true});
    return;
  }
  loading.value = true;
  try {
    const data = await aiComposeGenerate({
      mode: activeMode.value.toLowerCase(),
      subject: subjectText.value,
      body: props.body,
      originalSubject: props.originalSubject,
      originalFrom: props.originalFrom,
      originalBody: props.originalBody,
      prompt: prompt.value,
      tone: tone.value,
      length: length.value
    });
    result.value = data?.content || '';
  } catch (e) {
    // axios 拦截器已弹出错误提示
  } finally {
    loading.value = false;
  }
}

async function doCopy() {
  try {
    await navigator.clipboard.writeText(result.value);
    ElMessage({message: t('aiComposeCopied'), type: 'success', plain: true});
  } catch (e) {
    ElMessage({message: t('aiComposeCopyFail'), type: 'warning', plain: true});
  }
}

function doApply(action) {
  emit('apply', {content: result.value, action, mode: activeMode.value});
  visible.value = false;
}
</script>

<style scoped>
.ai-compose-dialog :deep(.el-dialog__body) { padding-top: 8px; max-height: calc(80vh - 130px); overflow-y: auto; }
.ac-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
.ac-tab { padding: 5px 12px; border: 1px solid var(--el-border-color-light); border-radius: 6px; font-size: 13px; cursor: pointer; color: var(--el-text-color-regular); }
.ac-tab-active { border-color: var(--el-color-primary); color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
.ac-quick-btn { margin-left: auto; padding: 5px 12px; border: 1px solid var(--el-color-primary); border-radius: 6px; font-size: 12px; color: var(--el-color-primary); background: transparent; cursor: pointer; white-space: nowrap; }
.ac-quick-btn:hover { background: var(--el-color-primary-light-9); }
.ac-drafts { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
.ac-draft-card { border: 1px solid var(--el-border-color-lighter); border-radius: 8px; padding: 8px 12px; background: var(--el-fill-color-blank); }
.ac-draft-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.ac-draft-label { font-size: 13px; font-weight: 500; color: var(--el-text-color-primary); }
.ac-draft-fill { font-size: 12px; color: var(--el-color-primary); cursor: pointer; }
.ac-draft-fill:hover { text-decoration: underline; }
.ac-draft-text { font-size: 13px; line-height: 1.6; color: var(--el-text-color-regular); white-space: pre-wrap; word-break: break-word; }
.ac-body { display: flex; flex-direction: column; gap: 12px; }
.ac-row { display: flex; flex-direction: column; gap: 6px; }
.ac-label { font-size: 13px; color: var(--el-text-color-regular); }
.ac-opts { flex-direction: row; gap: 24px; flex-wrap: wrap; }
.ac-opt { display: flex; align-items: center; gap: 8px; }
.ac-context { font-size: 12px; color: var(--el-text-color-secondary); }
.ac-footer { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
</style>

<style>
.ai-compose-dialog.el-dialog { max-width: 94vw; }
</style>
