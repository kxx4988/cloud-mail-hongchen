<template>
  <div class="send" v-show="show">
    <div class="write-box">
      <div class="title">
        <div class="title-left">
          <span class="title-text">
            <Icon icon="hugeicons:quill-write-01" width="28" height="28"/>
          </span>
          <span class="sender">{{ $t('sender') }}:</span>
          <span class="sender-name">{{ form.name }}</span>
          <span class="send-email"><{{ form.sendEmail }}></span>
        </div>
        <div @click="close" style="cursor: pointer;">
          <Icon icon="material-symbols-light:close-rounded" width="22" height="22"/>
        </div>
      </div>
      <div class="container">
        <div class="address-fields">
          <el-input-tag  @add-tag="addTagChange" tag-type="primary" @input="value => updateSuggest('receive', value)" size="large" v-model="form.receiveEmail" >
            <template #prefix>
              <div class="item-title" >{{ $t('recipient') }}</div>
              <el-select
                  ref="mySelect"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('receive', status)"
                  @change="value => suggestChange('receive', value)"
              >
                <el-option
                    v-for="item in selectRecipientList"
                    :key="item.email"
                    :label="item.label"
                    :value="item.email"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <el-tooltip v-if="form.manyType !== 'divide' && !showCc" effect="dark" placement="top" :show-after="300" :content="t('writeTipAddCc')">
                  <button type="button" class="address-toggle" @click.stop="openCc">CC</button>
                </el-tooltip>
                <el-tooltip v-if="form.manyType !== 'divide' && !showBcc" effect="dark" placement="top" :show-after="300" :content="t('writeTipAddBcc')">
                  <button type="button" class="address-toggle" @click.stop="openBcc">BCC</button>
                </el-tooltip>
                <el-tooltip effect="dark" placement="top" :show-after="300" :content="t('writeTipRecentContacts')">
                  <Icon icon="fa7-solid:user-plus" width="20" height="20" class="add-contact" @click.stop="openContacts('receive')" />
                </el-tooltip>
              </div>
            </template>
          </el-input-tag>
          <el-input-tag v-if="form.manyType !== 'divide' && showCc" ref="ccInputRef" tag-type="primary" size="large" v-model="form.ccEmail" @input="value => updateSuggest('cc', value)" @add-tag="addCcTag">
            <template #prefix>
              <div class="item-title">{{ $t('cc') }}</div>
              <el-select
                  ref="ccSelectRef"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('cc', status)"
                  @change="value => suggestChange('cc', value)"
              >
                <el-option
                    v-for="item in ccSuggestList"
                    :key="item.email"
                    :label="item.label"
                    :value="item.email"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <el-tooltip effect="dark" placement="top" :show-after="300" :content="t('writeTipRecentContacts')">
                  <Icon icon="fa7-solid:user-plus" width="20" height="20" class="add-contact" @click.stop="openContacts('cc')" />
                </el-tooltip>
              </div>
            </template>
          </el-input-tag>
          <el-input-tag v-if="form.manyType !== 'divide' && showBcc" ref="bccInputRef" tag-type="primary" size="large" v-model="form.bccEmail" @input="value => updateSuggest('bcc', value)" @add-tag="addBccTag">
            <template #prefix>
              <div class="item-title">{{ $t('bcc') }}</div>
              <el-select
                  ref="bccSelectRef"
                  class="write-select"
                  popper-class="write-select"
                  :show-arrow="false"
                  :no-match-text="' '"
                  :no-data-text="' '"
                  @visible-change="status => suggestStatusChange('bcc', status)"
                  @change="value => suggestChange('bcc', value)"
              >
                <el-option
                    v-for="item in bccSuggestList"
                    :key="item.email"
                    :label="item.label"
                    :value="item.email"
                    style="color: #999896;"
                />
              </el-select>
            </template>
            <template #suffix>
              <div class="address-actions">
                <el-tooltip effect="dark" placement="top" :show-after="300" :content="t('writeTipRecentContacts')">
                  <Icon icon="fa7-solid:user-plus" width="20" height="20" class="add-contact" @click.stop="openContacts('bcc')" />
                </el-tooltip>
              </div>
            </template>
          </el-input-tag>
        </div>
        <el-input v-model="form.subject" :placeholder="t('subject')" size="large" @focus="hideEmptyCcBcc" style="padding-bottom: 4px">
          <template #suffix>
            <el-popover v-if="aiComposeEnabled" v-model:visible="aiSubjectPopoverShow" placement="bottom-end" :width="380" trigger="click" @show="genAiSubjects">
              <template #reference>
                <span class="ai-subject-entry">{{ t('aiComposeSubjectBtn') }}</span>
              </template>
              <div class="ai-subject-list" v-loading="aiSubjectLoading">
                <div v-for="(item, i) in aiSubjectOptions" :key="i" class="ai-subject-option" @click="pickAiSubject(item)">{{ item }}</div>
                <div v-if="!aiSubjectLoading && !aiSubjectOptions.length" class="ai-subject-empty">{{ t('aiComposeSubjectEmpty') }}</div>
              </div>
            </el-popover>
          </template>
        </el-input>
        <tinyEditor :def-value="defValue" ref="editor" @change="change" @focus="focusChange" />
        <div class="button-item">
          <el-tooltip effect="dark" placement="top" :show-after="300" :content="t('writeTipAddAttachment')">
            <div class="att-add" @click="chooseFile">
              <Icon icon="iconamoon:attachment-fill" width="24" height="24"/>
            </div>
          </el-tooltip>
          <el-tooltip effect="dark" placement="top" :show-after="300" :content="t('writeTipClearDraft')">
            <div class="att-clear" @click="clearContent">
              <Icon icon="icon-park-outline:clear-format" width="24" height="24 "/>
            </div>
          </el-tooltip>
          <div class="att-list">
            <div class="att-item" v-for="(item,index) in form.attachments" :key="index">
              <Icon v-bind="getIconByName(item.filename)"/>
              <span class="att-filename">{{ item.filename }}</span>
              <span class="att-size">{{ formatBytes(item.size) }}</span>
              <Icon style="cursor: pointer;" icon="material-symbols-light:close-rounded" @click="delAtt(index)"
                    width="22" height="22"/>
            </div>
          </div>
          <div class="ai-send-actions">
            <el-button v-if="aiComposeEnabled" class="ai-compose-btn" @click="openSignatureDialog">
              {{ t('aiComposeSignatureBtn') }}
            </el-button>
            <el-button v-if="aiComposeEnabled" class="ai-compose-btn"
                       @click="form.sendType === 'reply' ? openAiCompose('Reply', replyOriginal) : openAiCompose('Write')">
              {{ form.sendType === 'reply' ? t('aiComposeReply') : t('aiComposeWrite') }}
            </el-button>
            <el-dropdown split-button type="primary" trigger="click" @click="sendEmail" @command="selectSendMode">
              {{ sendButtonLabel }}
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="together">
                    {{ togetherSendLabel }}
                  </el-dropdown-item>
                  <el-dropdown-item command="divide">
                    {{ separateSendLabel }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
    </div>
    <aiCompose v-model="aiComposeShow" :mode="aiComposeMode" :subject="form.subject"
               :body="aiComposeBody()" :original-subject="aiComposeOriginal.subject"
               :original-from="aiComposeOriginal.from" :original-body="aiComposeOriginal.body"
               @apply="onAiComposeApply"/>
    <el-dialog top="10vh" v-model="showContacts" @closed="clearSelectContact" :title="t('recentContacts')">
      <el-table class="contacts-table" ref="contactsTabRef" row-key="email" :data="contacts" style="height: 445px" :selectable="canSelectContact" @selection-change="onContactSelectionChange" @row-click="toggleContactRow">
        <el-table-column type="selection" width="32" />
        <el-table-column property="name" :label="t('contactName')" min-width="110">
          <template #default="props">
            <div class="email-row">{{ props.row.name || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column property="email" :label="t('emailAccount')" >
          <template #default="props">
            <div class="email-row">{{ props.row.email }}</div>
          </template>
        </el-table-column>
        <el-table-column width="55" label="" >
          <template #default>
            <div style="display: flex;">
              <Icon icon="mage:user" style="color: var(--el-text-color-primary)" width="22" height="22" color="#606266" />
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div class="contacts-bottom">
        <el-button type="default" @click="deleteContact">{{t('clear')}}</el-button>
        <el-button type="primary" @click="chooseContact">{{t('selectContacts')}}</el-button>
      </div>
    </el-dialog>
    <el-dialog top="10vh" width="480px" v-model="showSignatureDialog" :title="t('aiComposeSignatureTitle')" @closed="resetSignatureDialog">
      <div class="signature-dialog">
        <div v-if="!signatureManageMode" class="signature-main">
          <div v-if="selectedSignature.content || (!isSiteAdmin && siteSignature)" class="signature-saved">
            <div class="signature-row">
              <span>{{ t(selectedSignature.content ? 'aiComposeSignatureCurrent' : 'aiComposeSiteSignature') }}</span>
              <div class="signature-row-right">
                <el-switch :model-value="effectiveAutoAttach" :disabled="!selectedSignature.content" @change="toggleSignatureAutoAttach"/>
                <el-button link type="primary" @click="openSignatureManage">{{ t('aiComposeSignatureManage') }}</el-button>
              </div>
            </div>
            <div class="signature-preview">{{ selectedSignature.content || siteSignature }}</div>
          </div>
          <div v-else class="signature-row signature-manage-entry">
            <span>{{ t('aiComposeSignatureEmpty') }}</span>
            <el-button link type="primary" @click="openSignatureManage">{{ t('aiComposeSignatureManage') }}</el-button>
          </div>
          <div class="signature-label">{{ t('aiComposeSignaturePrompt') }}</div>
          <el-input v-model="signaturePrompt" type="textarea" :rows="2" :placeholder="t('aiComposeSignaturePlaceholder')"/>
          <div class="signature-gen">
            <el-button class="ai-compose-btn" :loading="signatureLoading" @click="genAiSignature">{{ t('aiComposeSignatureGenerate') }}</el-button>
          </div>
          <div v-if="signatureResult" class="signature-result">
            <div class="signature-label">{{ t('aiComposeSignatureResult') }}</div>
            <el-input v-model="signatureResult" type="textarea" :rows="3"/>
            <div class="signature-actions">
              <el-button class="ai-compose-btn" @click="insertAiSignature">{{ t('aiComposeSignatureInsert') }}</el-button>
              <el-button @click="saveAiSignature">{{ t('aiComposeSignatureSave') }}</el-button>
            </div>
          </div>
        </div>
        <div v-else class="signature-manage">
          <div class="signature-manage-tip">{{ t('aiComposeSignatureManageTip') }}</div>
          <div v-if="!isSiteAdmin && siteSignature" class="signature-site">
            <div class="signature-row"><span>{{ t('aiComposeSiteSignature') }}</span></div>
            <div class="signature-preview">{{ siteSignature }}</div>
          </div>
          <div v-if="signatureEditOpen" class="signature-edit-box">
            <div class="signature-label">{{ signatureEditId ? t('aiComposeSignatureEdit') : t('aiComposeSignatureNew') }}</div>
            <el-input v-model="signatureEditContent" type="textarea" :rows="3" :placeholder="t('aiComposeSignatureCharTip')"/>
            <div class="signature-counter" :class="{'is-over': signatureEditUnits > SIGNATURE_MAX_UNITS}">
              {{ signatureEditUnits }} / {{ SIGNATURE_MAX_UNITS }} {{ t('aiComposeSignatureUnit') }}
            </div>
            <div class="signature-actions">
              <el-button @click="cancelSignatureEdit">{{ t('cancel') }}</el-button>
              <el-button class="ai-compose-btn" @click="saveSignatureEdit">{{ t('confirm') }}</el-button>
            </div>
          </div>
          <div v-else>
            <div v-for="(item, idx) in savedSignature.list" :key="item.id" class="signature-item" :class="{'is-selected': idx === 0}">
              <div class="signature-item-head">
                <span class="signature-item-index">{{ idx === 0 ? '1 · ' + t('aiComposeSignatureSelected') : String(idx + 1) }}</span>
                <span class="signature-item-ops">
                  <el-button link :disabled="idx === 0" @click="moveSignature(idx, -1)">↑</el-button>
                  <el-button link :disabled="idx === savedSignature.list.length - 1" @click="moveSignature(idx, 1)">↓</el-button>
                  <el-button link @click="openSignatureEdit(item)">{{ t('aiComposeSignatureEdit') }}</el-button>
                  <el-button link type="danger" @click="deleteSignature(idx)">{{ t('delete') }}</el-button>
                </span>
              </div>
              <div class="signature-preview">{{ item.content }}</div>
            </div>
            <div class="signature-manage-bottom">
              <el-button class="ai-compose-btn" @click="openSignatureNew">{{ t('aiComposeSignatureNew') }}</el-button>
              <el-button @click="signatureManageMode = false">{{ t('back') }}</el-button>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import tinyEditor from '@/components/tiny-editor/index.vue'
import {h, nextTick, onMounted, onUnmounted, reactive, ref, toRaw, computed} from "vue";
import {Icon} from "@iconify/vue";
import {useUserStore} from "@/store/user.js";
import {emailSend} from "@/request/email.js";
import {aiComposeEnabled, aiComposeGenerate, isSiteAdmin, siteSignature, siteAutoAttach, personalSignature, aiSignatureSet, refreshAiComposeConfig} from "@/request/ai-compose.js";
import {isEmail} from "@/utils/verify-utils.js";
import {useAccountStore} from "@/store/account.js";
import {useEmailStore} from "@/store/email.js";
import {fileToBase64, formatBytes} from "@/utils/file-utils.js";
import {getIconByName} from "@/utils/icon-utils.js";
import sendPercent from "@/components/send-percent/index.vue"
import aiCompose from "@/components/ai-compose/index.vue"
import {toOssDomain} from "@/utils/convert.js";
import {formatDetailDate} from "@/utils/day.js";
import {useSettingStore} from "@/store/setting.js";
import {userDraftStore} from "@/store/draft.js";
import {useWriterStore} from "@/store/writer.js";
import {useContactStore} from "@/store/contact.js";
import {hasPerm} from "@/perm/perm.js";
import db from "@/db/db.js";
import dayjs from "dayjs";
import {useI18n} from "vue-i18n";
import router from "@/router/index.js";
import {ElMessage, ElMessageBox} from "element-plus";
import {settingSet} from "@/request/setting.js";

defineExpose({
  open,
  openReply,
  openForward,
  openDraft,
  openAiCompose
})

const {t} = useI18n()
const writerStore = useWriterStore();
const contactStore = useContactStore();
const draftStore = userDraftStore()
const settingStore = useSettingStore()
const emailStore = useEmailStore();
const accountStore = useAccountStore()
const editor = ref({})
const userStore = useUserStore();
const show = ref(false);
const percent = ref(0)
let percentMessage = null
let sending = false
const defValue = ref('')
const contactsTabRef = ref({})
const showContacts = ref(false)
const contactTarget = ref('receive')
const MAX_RECIPIENT_COUNT = 50
const selectedContactEmails = ref([])
const showSignatureDialog = ref(false)
const signaturePrompt = ref('')
const signatureResult = ref('')
const signatureLoading = ref(false)
const SIGNATURE_MAX_COUNT = 5
const SIGNATURE_MAX_UNITS = 200
const savedSignature = ref({autoAttach: 0, list: []})
const signatureAutoAttach = ref(false)
const signatureManageMode = ref(false)
const signatureEditOpen = ref(false)
const signatureEditId = ref('')
const signatureEditContent = ref('')
const selectedSignature = computed(() => savedSignature.value.list?.[0] || {id: '', content: ''})
const effectiveAutoAttach = computed(() => selectedSignature.value.content ? !!savedSignature.value.autoAttach : !!siteAutoAttach.value)
const signatureEditUnits = computed(() => signatureUnits(signatureEditContent.value))
function signatureUnits(text) {
  let units = 0
  for (const ch of String(text || '')) {
    units += /[^\x00-\xff]/.test(ch) ? 2 : 1
  }
  return units
}
function normalizeSignatureConfig(cfg) {
  const list = Array.isArray(cfg?.list)
    ? cfg.list.filter(item => item?.content).map(item => ({id: String(item.id || `sig_${Date.now()}`), content: String(item.content)}))
    : (cfg?.content ? [{id: `sig_${Date.now()}`, content: String(cfg.content)}] : [])
  return {autoAttach: cfg?.autoAttach ? 1 : 0, list: list.slice(0, SIGNATURE_MAX_COUNT)}
}
async function loadSavedSignature() {
  await refreshAiComposeConfig()
  savedSignature.value = normalizeSignatureConfig(personalSignature.value)
  signatureAutoAttach.value = !!savedSignature.value.autoAttach
}
const showCc = ref(false)
const showBcc = ref(false)
const ccInputRef = ref()
const bccInputRef = ref()
const mySelect = ref()
const ccSelectRef = ref()
const bccSelectRef = ref()
const suggestOpen = { receive: false, cc: false, bcc: false }
const backReply = reactive({
  receiveEmail: [],
  subject: '',
  content: '',
  sendType: ''
})
const form = reactive({
  sendEmail: '',
  receiveEmail: [],
  ccEmail: [],
  bccEmail: [],
  accountId: -1,
  name: '',
  subject: '',
  content: '',
  sendType: '',
  manyType: 'together',
  text: '',
  emailId: 0,
  attachments: [],
  draftId: null,
})

const selectRecipientList = ref([])
const ccSuggestList = ref([])
const bccSuggestList = ref([])
const suggestListMap = { receive: selectRecipientList, cc: ccSuggestList, bcc: bccSuggestList }
const suggestSelectMap = { receive: mySelect, cc: ccSelectRef, bcc: bccSelectRef }
const suggestFieldMap = { receive: 'receiveEmail', cc: 'ccEmail', bcc: 'bccEmail' }

const contacts = computed(() => {
  const map = new Map()
  if (hasPerm('contact:add')) {
    for (const item of contactStore.list || []) {
      map.set(item.email, {email: item.email, name: item.name || ''})
    }
  }
  for (const email of writerStore.sendRecipientRecord || []) {
    if (!map.has(email)) map.set(email, {email, name: ''})
  }
  return [...map.values()]
})

const contactSuggestSource = computed(() => contacts.value.map(item => ({
  email: item.email,
  name: item.name,
  label: item.name ? `${item.name} <${item.email}>` : item.email
})))
const togetherSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('reply')
  if (form.sendType === 'forward') return t('forward')
  return t('send')
})
const separateSendLabel = computed(() => {
  if (form.sendType === 'reply') return t('separateReply')
  if (form.sendType === 'forward') return t('separateForward')
  return t('separateSend')
})
const sendButtonLabel = computed(() => {
  if (form.manyType === 'divide') return separateSendLabel.value
  return togetherSendLabel.value
})

function clearCcBcc() {
  form.ccEmail = []
  form.bccEmail = []
  showCc.value = false
  showBcc.value = false
}

function selectSendMode(mode) {
  form.manyType = mode
  if (mode === 'divide') {
    clearCcBcc()
  }
}

function targetAddressKey() {
  if (contactTarget.value === 'cc') return 'ccEmail'
  if (contactTarget.value === 'bcc') return 'bccEmail'
  return 'receiveEmail'
}

async function openContacts(target = 'receive') {
  contactTarget.value = target
  if (hasPerm('contact:add')) await contactStore.fetchList()
  showContacts.value = true
  nextTick(() => {
    form[targetAddressKey()].forEach(item => {
      const row = contacts.value.find(c => c.email === item)
      if (row) {
        contactsTabRef.value.toggleRowSelection(row);
      }
    })
  })
}

function deleteContact() {
  ElMessageBox.confirm(t('confirmDeletionOfContacts'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    const contactList = contactsTabRef.value.getSelectionRows().map(item => item.email);
    const key = targetAddressKey()
    form[key] = form[key].filter(item => !contactList.includes(item));
    writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter(item => !contactList.includes(item));
  })
}

function recipientTotal() {
  return form.receiveEmail.length + form.ccEmail.length + form.bccEmail.length
}

// 因此 selection-change 后再按 50 上限裁掉多余勾选，保证任何入口都不超限
const enforcingContactSelection = ref(false)
function onContactSelectionChange(rows) {
  if (enforcingContactSelection.value) return
  const list = (rows || []).map(item => item.email)
  const key = targetAddressKey()
  const room = MAX_RECIPIENT_COUNT - recipientTotal()
  const keep = []
  let pending = 0
  list.forEach(email => {
    if (form[key].includes(email)) { // 已在表单里的不占新名额
      keep.push(email)
      return
    }
    if (pending < room) { pending++; keep.push(email) }
  })
  if (keep.length < list.length) {
    ElMessage.warning(t('recipientLimit'))
    enforcingContactSelection.value = true
    nextTick(() => {
      const keepSet = new Set(keep)
      ;(contactsTabRef.value?.getSelectionRows?.() || []).forEach(row => {
        if (!keepSet.has(row.email)) contactsTabRef.value.toggleRowSelection(row, false)
      })
      enforcingContactSelection.value = false
    })
  }
  selectedContactEmails.value = keep
}

function canSelectContact(row) {
  const selected = selectedContactEmails.value
  if (selected.includes(row.email)) return true // 已勾选项始终可取消
  const key = targetAddressKey()
  const pending = selected.filter(email => !form[key].includes(email)).length
  return recipientTotal() + pending < MAX_RECIPIENT_COUNT
}

function chooseContact() {

  const contactList = [...selectedContactEmails.value];
  const key = targetAddressKey()
  let room = MAX_RECIPIENT_COUNT - recipientTotal()
  let limited = false
  contactList.forEach(item => {
    if (form[key].includes(item)) return
    if (room <= 0) { limited = true; return }
    form[key].push(item);
    room--
  })
  if (limited) ElMessage.warning(t('recipientLimit'))

  form[key] = form[key].filter(item => {
    return contactList.includes(item) || !writerStore.sendRecipientRecord.includes(item);
  });

  showContacts.value = false
}

function clearSelectContact() {
  selectedContactEmails.value = []
  contactsTabRef.value.clearSelection();
}

function toggleContactRow(row, column) {
  if (column?.type === 'selection') return
  if (!canSelectContact(row)) {
    ElMessage.warning(t('recipientLimit'))
    return
  }
  contactsTabRef.value.toggleRowSelection(row)
}

function toggleSuggest(target) {
  suggestSelectMap[target].value?.toggleMenu()
}

function suggestStatusChange(target, status) {
  suggestOpen[target] = status
}

function suggestChange(target, value) {
  form[suggestFieldMap[target]].push(value)
}

function updateSuggest(target, value) {
  const field = suggestFieldMap[target]
  const kw = String(value || '').trim().toLowerCase()
  const list = !kw ? [] : contactSuggestSource.value
    .filter(item => !form[field].includes(item.email))
    .filter(item => item.email.toLowerCase().startsWith(kw) || (item.name || '').toLowerCase().startsWith(kw))
    .slice(0, 10)
  suggestListMap[target].value = list

  if (!suggestOpen[target] && list.length > 0) {
    toggleSuggest(target)
  }

  if (suggestOpen[target] && list.length === 0) {
    toggleSuggest(target)
  }
}

function closeOpenSuggest() {
  for (const target of ['receive', 'cc', 'bcc']) {
    if (suggestOpen[target]) toggleSuggest(target)
  }
}

function addAddressTag(list, val) {
  const emails = Array.from(new Set(
      val.split(/[,，]/).map(item => item.trim()).filter(item => item)
  ));

  list.splice(list.length - 1, 1)

  let has = false
  emails.forEach(email => {
    if (isEmail(email) && !list.includes(email)) {
      list.push(email)
      has = true
    }
  })
  return has
}

function addTagChange(val) {
  if (addAddressTag(form.receiveEmail, val) && suggestOpen.receive) toggleSuggest('receive')
}

function addCcTag(val) {
  if (addAddressTag(form.ccEmail, val) && suggestOpen.cc) toggleSuggest('cc')
}

function addBccTag(val) {
  if (addAddressTag(form.bccEmail, val) && suggestOpen.bcc) toggleSuggest('bcc')
}

function openCc() {
  showCc.value = true
  nextTick(() => ccInputRef.value?.focus?.())
}

function openBcc() {
  showBcc.value = true
  nextTick(() => bccInputRef.value?.focus?.())
}

function hideEmptyCcBcc() {
  if (showCc.value && form.ccEmail.length === 0) {
    showCc.value = false
  }
  if (showBcc.value && form.bccEmail.length === 0) {
    showBcc.value = false
  }
}

function clearContent() {
  hideEmptyCcBcc()
  ElMessageBox.confirm(t('clearContentConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    resetForm()
  })

}

function delAtt(index) {
  form.attachments.splice(index, 1);
}

function chooseFile() {
  hideEmptyCcBcc()
  const doc = document.createElement("input")
  doc.setAttribute("type", "file")
  doc.multiple = true;
  doc.click()
  doc.onchange = async (e) => {

    const fileList = e.target.files;

    for (const file of fileList) {

      const size = file.size
      const filename = file.name
      const contentType = file.type

      const content = await fileToBase64(file)
      form.attachments.push({content, filename, size, contentType})

    }

  }
}

async function sendEmail() {
  hideEmptyCcBcc()

  if (form.receiveEmail.length === 0) {
    ElMessage({
      message: t('emptyRecipientMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (!form.subject) {
    ElMessage({
      message: t('emptySubjectMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  form.content = editor.value.getContent();

  if (!form.content) {
    ElMessage({
      message: t('emptyContentMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (sending) {
    ElMessage({
      message: t('sendingErrorMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  percentMessage = ElMessage({
    message: () => h(sendPercent, {value: percent.value, desc: t('sending')}),
    dangerouslyUseHTMLString: true,
    plain: true,
    duration: 0,
    customClass: 'message-bottom'
  })

  sending = true

  show.value = false

  emailSend(form, (e) => {
    percent.value = Math.round((e.loaded * 98) / e.total)
  }).then(result => {
    const emailList = Array.isArray(result) ? result : result.emails
    const email = emailList[0]
    emailList.forEach(item => {
      emailStore.sendScroll?.addItem(item)
    })

    userStore.refreshUserInfo();
    addRecipientRecord();

    if (result.failedRecipients?.length) {
      form.receiveEmail = result.failedRecipients
      show.value = true
      ElNotification({
        title: t('partialSendMsg', {count: emailList.length, failed: result.failedRecipients.length}),
        type: 'warning',
        message: result.error,
        position: 'bottom-right'
      })
      return
    }

    ElNotification({
      title: t('sendSuccessMsg'),
      type: "success",
      message: h('span', {style: 'color: teal'}, email.subject),
      position: 'bottom-right'
    })

    if (form.draftId) {
      form.subject = ''
      form.content = ''
      form.receiveEmail = []
      draftStore.setDraft = {...toRaw(form)}
    }

    show.value = false
    resetForm();
  }).catch((e) => {
    ElNotification({
      title: t('sendFailMsg'),
      type: e.code === 403 ? 'warning' : 'error',
      message: h('span', {style: 'color: teal'}, e.message),
      position: 'bottom-right'
    })
    if (e.code === 401) {
      localStorage.removeItem('token');
      router.replace('/login');
    }
    show.value = true
    addRecipientRecord();
  }).finally(() => {
    percentMessage.close()
    percent.value = 0
    sending = false
  })
}

function addRecipientRecord() {
  const seen = new Set()
  const addresses = []
  for (const email of [...form.receiveEmail, ...form.ccEmail, ...form.bccEmail]) {
    const key = String(email).trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    addresses.push(email)
  }

  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.filter(
      email => !seen.has(String(email).trim().toLowerCase())
  );

  writerStore.sendRecipientRecord.unshift(...addresses);
  writerStore.sendRecipientRecord = writerStore.sendRecipientRecord.slice(0, 500);
}

function resetForm() {
  form.receiveEmail = []
  form.ccEmail = []
  form.bccEmail = []
  showCc.value = false
  showBcc.value = false
  form.subject = ''
  form.content = ''
  form.manyType = 'together'
  form.attachments = []
  form.sendType = ''
  form.emailId = 0
  form.draftId = null
  backReply.content = ''
  backReply.subject = ''
  backReply.receiveEmail = []
  backReply.sendType = ''
  replyOriginal.value = null
  defValue.value = ''
  editor.value.clearEditor()
}

function change(content, text) {
  form.content = content;
  form.text = text
}

function focusChange() {
  closeOpenSuggest()
  hideEmptyCcBcc()
}

function openForward(email) {
  resetForm();

  email.subject = email.subject || ''

  form.subject = email.subject
  form.sendType = 'forward'

  defValue.value = ''

  setTimeout(() => {
    defValue.value = `
      ${formatImage(email.content) || `<pre style="font-family: inherit;word-break: break-word;white-space: pre-wrap;margin: 0">${email.text}</pre>`}
    `
    open()

    nextTick(() => {
      backReply.content = editor.value.getContent()
      backReply.subject = form.subject
      backReply.receiveEmail = form.receiveEmail
      backReply.sendType = form.sendType
    })

  });
}

function openReply(email) {

  resetForm();

  email.subject = email.subject || ''

  form.receiveEmail.push(email.sendEmail)
  form.subject = (
      email.subject.startsWith('Re:') ||
      email.subject.startsWith('Re：') ||
      email.subject.startsWith('回复：') ||
      email.subject.startsWith('回复:')) ? email.subject : 'Re: ' + email.subject
  form.sendType = 'reply'
  form.emailId = email.emailId
  replyOriginal.value = {
    subject: email.subject || '',
    from: `${email.name || ''} <${email.sendEmail || ''}>`.trim(),
    body: aiPlainText(formatImage(email.content) || email.text || '')
  }

  defValue.value = ''

  setTimeout(() => {
    defValue.value = `
    <div></div>
    <div>
    <br>
        ${formatDetailDate(email.createTime)} ${email.name} &lt${email.sendEmail}&gt ${t('wrote')}:
    </div>
    <blockquote class="mceNonEditable" style="margin: 0 0 0 0.8ex;border-left: 1px solid rgb(204,204,204);padding-left: 1ex;">
      <articl>
          ${formatImage(email.content) || `<pre style="font-family: inherit;word-break: break-word;white-space: pre-wrap;margin: 0">${email.text}</pre>`}
      </article>
    </blockquote>`
    open()

    nextTick(() => {
      backReply.content = editor.value.getContent()
      backReply.subject = form.subject
      backReply.receiveEmail = form.receiveEmail
      backReply.sendType = form.sendType
    })
  })

}

function formatImage(content) {
  content = content || '';
  const domain = settingStore.settings.r2Domain;
  return content.replace(/{{domain}}/g, toOssDomain(domain) + '/');
}

function open() {
  if (!accountStore.currentAccount.email) {
    form.sendEmail = userStore.user.email;
    form.accountId = userStore.user.account.accountId;
    form.name = userStore.user.name;
  } else {
    form.sendEmail = accountStore.currentAccount.email;
    form.accountId = accountStore.currentAccount.accountId;
    form.name = accountStore.currentAccount.name;
  }
  const sigCfg = savedSignature.value
  if (aiComposeEnabled.value) {
    const personal = sigCfg?.list?.[0]?.content
    const content = personal || (isSiteAdmin.value ? '' : siteSignature.value)
    const attach = personal ? !!sigCfg?.autoAttach : (isSiteAdmin.value ? false : !!siteAutoAttach.value)
    if (content && attach) defValue.value = appendSignatureToHtml(defValue.value, content)
  }
  show.value = true;
  editor.value.focus()
}

function openDraft(draft) {
  Object.assign(form, {...draft, manyType: draft.manyType || 'together'})
  form.ccEmail = draft.ccEmail || []
  form.bccEmail = draft.bccEmail || []
  if (form.manyType === 'divide') {
    clearCcBcc()
  }
  showCc.value = form.ccEmail.length > 0
  showBcc.value = form.bccEmail.length > 0
  defValue.value = ''
  setTimeout(() => defValue.value = form.content)
  show.value = true;
  editor.value.focus()
}

const handleKeyDown = (event) => {
  if (event.key === 'Escape') {
    close()
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
  if (hasPerm('contact:add')) contactStore.fetchList();
  loadSavedSignature();
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});

function close() {

  closeOpenSuggest();

  if (!form.content) {
    form.content = editor.value.getContent();
  }

  if (form.draftId) {
    draftStore.setDraft = {...toRaw(form)}
    show.value = false
    resetForm()
    return;
  }

  if (!(form.content || form.subject || form.receiveEmail.length > 0 || form.ccEmail.length > 0 || form.bccEmail.length > 0)) {
    show.value = false
    resetForm()
    return;
  }

  if (backReply.sendType === 'reply' || backReply.sendType === 'forward') {
    let subjectFlag = form.subject === backReply.subject
    let contentFlag = editor.value.getContent() === backReply.content
    let receiveFlag = form.receiveEmail.length === 1 && form.receiveEmail[0] === backReply.receiveEmail[0]
    if (backReply.sendType === 'forward' && form.receiveEmail.length === 0) {
      receiveFlag = true;
    }
    if (subjectFlag && contentFlag && receiveFlag) {
      resetForm();
      close()
      return;
    }
  }

  ElMessageBox.confirm(t('saveDraftConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning',
    distinguishCancelAndClose: true
  }).then(async () => {
    const formData = {...toRaw(form)};
    delete formData.draftId
    delete formData.attachments
    formData.createTime = dayjs().utc().format('YYYY-MM-DD HH:mm:ss');
    const draftId = await db.value.draft.add({...formData})
    db.value.att.add({draftId, attachments: toRaw(form.attachments)})
    draftStore.refreshList++
    show.value = false
    await nextTick(() => {
      resetForm()
    })
  }).catch((action) => {
    if (action === 'cancel') {
      show.value = false
      resetForm()
    }
  })

}

const aiComposeShow = ref(false)
const aiComposeMode = ref('Write')
const aiComposeOriginal = ref({subject: '', from: '', body: ''})
const replyOriginal = ref(null)

function aiComposeBody() {
  return editor.value?.getText ? editor.value.getText() : (form.text || '')
}

function aiPlainText(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

function openAiCompose(mode = 'Write', original = null) {
  if (aiComposeEnabled.value !== true) return
  aiComposeMode.value = mode
  aiComposeOriginal.value = original ? {
    subject: original.subject || '',
    from: original.from || '',
    body: aiPlainText(original.body || '')
  } : {subject: '', from: '', body: ''}
  aiComposeShow.value = true
}

const aiSubjectPopoverShow = ref(false)
const aiSubjectLoading = ref(false)
const aiSubjectOptions = ref([])

async function genAiSubjects() {
  if (aiComposeEnabled.value !== true) return
  const body = aiComposeBody()
  if (!body || !body.trim()) {
    aiSubjectOptions.value = []
    aiSubjectPopoverShow.value = false
    ElMessage({message: t('aiComposeNeedBody'), type: 'warning', plain: true})
    return
  }
  aiSubjectLoading.value = true
  aiSubjectOptions.value = []
  try {
    const data = await aiComposeGenerate({mode: 'subject_options', subject: form.subject, body})
    const lines = String(data?.content || '').split(/\r?\n/)
      .map(s => s.replace(/^\s*(?:\d+[.、)]|[-*])\s*/, '').replace(/^["'「『]|["'」』]$/g, '').trim())
      .filter(Boolean)
    aiSubjectOptions.value = lines.slice(0, 3)
  } catch (e) {
    aiSubjectPopoverShow.value = false
  } finally {
    aiSubjectLoading.value = false
  }
}

function pickAiSubject(item) {
  form.subject = item
  aiSubjectPopoverShow.value = false
}

function onAiComposeApply({content, action}) {
  if (!content) return
  const safe = String(content).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
  const cur = editor.value?.getContent ? editor.value.getContent() : ''
  editor.value.setContent(action === 'insert' && cur ? cur + '<p>' + safe + '</p>' : safe)
  form.content = editor.value.getContent()
}

const SIGNATURE_URL_RE = /https?:\/\/[^\s<>"'\u3000-\u303F\uFF00-\uFFEF]+/g
function signatureEscapeHtml(text) {
  return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function signatureSafeHtml(content) {
  const src = String(content || '').trim()
  let out = ''
  let last = 0
  for (const m of src.matchAll(SIGNATURE_URL_RE)) {
    let url = m[0]
    let tail = ''
    while (/[.,;:!?]$/.test(url)) {
      tail = url.slice(-1) + tail
      url = url.slice(0, -1)
    }
    if (m.index > last) out += signatureEscapeHtml(src.slice(last, m.index)).replace(/\r?\n/g, '<br>')
    out += '<a href="' + signatureEscapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' + signatureEscapeHtml(url) + '</a>'
    if (tail) out += signatureEscapeHtml(tail)
    last = m.index + m[0].length
  }
  if (last < src.length) out += signatureEscapeHtml(src.slice(last)).replace(/\r?\n/g, '<br>')
  return out
}

function appendSignatureToHtml(html, content) {
  const safe = signatureSafeHtml(content)
  if (!safe) return String(html || '')
  const cur = String(html || '')
  if (cur.includes(safe)) return cur
  const base = cur.trim() ? cur : '<p><br></p>'
  return base + '<hr style="border:0;border-top:1px solid #dcdfe6;margin:16px 0;width:100%;">' + '<p>' + safe + '</p>'
}

function openSignatureDialog() {
  if (aiComposeEnabled.value !== true) return
  signatureAutoAttach.value = !!savedSignature.value.autoAttach
  signaturePrompt.value = ''
  signatureResult.value = ''
  signatureManageMode.value = false
  signatureEditOpen.value = false
  showSignatureDialog.value = true
}

function resetSignatureDialog() {
  signaturePrompt.value = ''
  signatureResult.value = ''
  signatureLoading.value = false
  signatureManageMode.value = false
  signatureEditOpen.value = false
  signatureEditId.value = ''
  signatureEditContent.value = ''
}

async function genAiSignature() {
  if (aiComposeEnabled.value !== true || signatureLoading.value) return
  const prompt = String(signaturePrompt.value || '').trim()
  if (!prompt) {
    ElMessage.warning(t('aiComposeSignaturePlaceholder'))
    return
  }
  signatureLoading.value = true
  try {
    const data = await aiComposeGenerate({mode: 'signature', prompt})
    const out = String(data?.content || '').trim()
    if (!out) throw new Error('empty signature')
    signatureResult.value = out
  } catch (e) {
    ElMessage.error(t('aiComposeSignatureGenerateFail'))
  } finally {
    signatureLoading.value = false
  }
}

function insertAiSignature() {
  const content = String(signatureResult.value || '').trim()
  if (!content) return
  const cur = editor.value?.getContent ? editor.value.getContent() : ''
  const next = appendSignatureToHtml(cur, content)
  if (next === cur) {
    ElMessage.warning(t('aiComposeSignatureDup'))
    return
  }
  editor.value.setContent(next)
  form.content = editor.value.getContent()
  showSignatureDialog.value = false
}

function saveSignatureConfig(cfg) {
  return isSiteAdmin.value ? settingSet({aiSignatureConfig: cfg}) : aiSignatureSet(cfg)
}
async function commitSignatureList(list) {
  const cfg = {autoAttach: savedSignature.value.autoAttach ? 1 : 0, list}
  await saveSignatureConfig(cfg)
  savedSignature.value = normalizeSignatureConfig(cfg)
}

async function saveAiSignature() {
  const content = String(signatureResult.value || '').trim()
  if (!content) return
  if (signatureUnits(content) > SIGNATURE_MAX_UNITS) {
    ElMessage.warning(t('signatureCharLimit'))
    return
  }
  if (savedSignature.value.list.length >= SIGNATURE_MAX_COUNT) {
    ElMessage.warning(t('signatureCountLimit'))
    return
  }
  try {
    await commitSignatureList([...savedSignature.value.list, {id: `sig_${Date.now()}`, content}])
    ElMessage.success(t('aiComposeSignatureSaved'))
  } catch (e) {
    ElMessage.error(e?.message || t('aiComposeSignatureSaveFail'))
  }
}

async function toggleSignatureAutoAttach(val) {
  if (!selectedSignature.value.content) return
  const autoAttach = val ? 1 : 0
  try {
    await saveSignatureConfig({autoAttach})
    savedSignature.value = {...savedSignature.value, autoAttach}
  } catch (e) {
    signatureAutoAttach.value = !autoAttach
    ElMessage.error(e?.message || t('aiComposeSignatureSaveFail'))
  }
}

function openSignatureManage() {
  signatureManageMode.value = true
  signatureEditOpen.value = false
}

function openSignatureNew() {
  if (savedSignature.value.list.length >= SIGNATURE_MAX_COUNT) {
    ElMessage.warning(t('signatureCountLimit'))
    return
  }
  signatureEditId.value = ''
  signatureEditContent.value = ''
  signatureEditOpen.value = true
}

function openSignatureEdit(item) {
  signatureEditId.value = item.id
  signatureEditContent.value = item.content
  signatureEditOpen.value = true
}

function cancelSignatureEdit() {
  signatureEditOpen.value = false
  signatureEditId.value = ''
  signatureEditContent.value = ''
}

async function saveSignatureEdit() {
  const content = String(signatureEditContent.value || '').trim()
  if (!content) {
    ElMessage.warning(t('aiComposeSignatureCharTip'))
    return
  }
  if (signatureUnits(content) > SIGNATURE_MAX_UNITS) {
    ElMessage.warning(t('signatureCharLimit'))
    return
  }
  const list = [...savedSignature.value.list]
  if (signatureEditId.value) {
    const idx = list.findIndex(item => item.id === signatureEditId.value)
    if (idx < 0) return
    list[idx] = {...list[idx], content}
  } else {
    if (list.length >= SIGNATURE_MAX_COUNT) {
      ElMessage.warning(t('signatureCountLimit'))
      return
    }
    list.push({id: `sig_${Date.now()}`, content})
  }
  try {
    await commitSignatureList(list)
    cancelSignatureEdit()
  } catch (e) {
    ElMessage.error(e?.message || t('aiComposeSignatureSaveFail'))
  }
}

async function moveSignature(idx, dir) {
  const list = [...savedSignature.value.list]
  const target = idx + dir
  if (target < 0 || target >= list.length) return
  ;[list[idx], list[target]] = [list[target], list[idx]]
  try {
    await commitSignatureList(list)
  } catch (e) {
    ElMessage.error(e?.message || t('aiComposeSignatureSaveFail'))
  }
}

async function deleteSignature(idx) {
  try {
    await ElMessageBox.confirm(t('aiComposeSignatureDeleteConfirm'), {
      confirmButtonText: t('confirm'),
      cancelButtonText: t('cancel'),
      type: 'warning'
    })
  } catch (_) {
    return
  }
  const list = savedSignature.value.list.filter((_, i) => i !== idx)
  try {
    await commitSignatureList(list)
  } catch (e) {
    ElMessage.error(e?.message || t('aiComposeSignatureSaveFail'))
  }
}

</script>
<style>
.write-select .el-select-dropdown__list {
  padding: 4px 4px !important;
}
.write-select .el-select-dropdown__item {
  padding: 0 10px 0 10px;
}

.write-select .el-select-dropdown {
  min-width: 0 !important;
}
</style>
<style scoped lang="scss">
.send {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;

  .write-box {
    background: var(--el-bg-color);
    width: min(1367px, calc(100% - 80px));
    box-shadow: var(--el-box-shadow-light);
    border: 1px solid var(--el-border-color-light);
    transition: var(--el-transition-duration);
    padding: 15px;
    border-radius: 8px;
    display: grid;
    grid-template-rows: auto 1fr;
    overflow: hidden;
    @media (max-width: 1024px) {
      width: 100%;
      height: 100%;
      border-radius: 0;
      border: 0;
      padding-top: 10px;
    }

    @media (min-width: 1025px) {
      height: min(800px, calc(100vh - 60px));
    }

    .title {
      display: flex;
      justify-content: space-between;
      .title-left {
        align-items: center;
        display: grid;
        grid-template-columns: auto auto auto 1fr;
      }

      .title-text {
      }

      .sender {
        margin-left: 8px;
      }

      .sender-name {
        margin-left: 8px;
        font-weight: bold;
      }

      .send-email {
        color: #999896;
        margin-left: 5px;
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
      }


      div {
        display: flex;
        align-items: center;
      }
    }

    .container {
      height: 100%;
      display: grid;
      grid-template-rows: auto auto 1fr auto;
      gap: 5px;

      .address-fields {
        display: grid;
      }

      :deep(.el-input-tag) {
        padding-right: 0;
        padding-left: 0;
      }

      :deep(.el-input-tag__suffix) {
        padding-right: 5px;
      }
      :deep(.el-input-tag__prefix) {
        padding-left: 5px;
      }

      :deep(.el-input__wrapper) {
        padding-left: 5px;
        padding-right: 5px;
      }

      :deep(.el-input-tag),
      :deep(.el-input__wrapper),
      :deep(.el-input-tag.is-focused),
      :deep(.el-input-tag.is-hovering),
      :deep(.el-input-tag:hover),
      :deep(.el-input__wrapper.is-focus),
      :deep(.el-input__wrapper:hover) {
        box-shadow: none;
        border-radius: 0;
        border-bottom: 1px solid var(--el-border-color-lighter);
      }

      .address-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-right: 3px;
      }

      .address-toggle {
        border: none;
        background: transparent;
        padding: 0;
        color: var(--regular-text-color);
        font-size: 13px;
        font-weight: 600;
        line-height: 1;
        cursor: pointer;

        &:hover,
        &:focus {
          color: var(--regular-text-color);
        }
      }

      .item-title {
      }

      .button-item {
        display: grid;
        grid-template-columns: auto auto 1fr auto;

        .att-add {
          cursor: pointer;
        }

        .att-clear {
          cursor: pointer;
          margin-left: 10px;
        }

        .att-list {
          display: grid;
          gap: 5px;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          padding-left: 10px;
          padding-right: 10px;
          max-height: 110px;
          overflow-y: auto;
          @media (max-width: 450px) {
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          }

          .att-item {
            display: grid;
            grid-template-columns: auto 1fr auto auto;
            gap: 5px;
            height: 32px;
            font-size: 14px;
            padding: 4px 5px;
            background: var(--light-ill);
            border-radius: 4px;
            .att-filename {
              white-space: nowrap;
              text-overflow: ellipsis;
              overflow: hidden;
            }
          }
        }
      }
    }
  }

}

.email-row {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.el-dialog) {
  width: 420px !important;
  @media (max-width: 460px) {
    width: calc(100% - 40px) !important;
    margin-right: 20px !important;
    margin-left: 20px !important;
  }
}

.contacts-bottom {
  display: flex;
  justify-content: end;
  margin-top: 10px;
}

.contacts-table :deep(.el-table__row) {
  cursor: pointer;
}

.add-contact {
  color: var(--regular-text-color)
}

.write-select {
  position: absolute;
  width: 300px;
  left: 60px;
  z-index: 0;
  opacity: 0;
  pointer-events: none;
}

.icon {
  cursor: pointer;
}

.ai-send-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 8px;
}

.ai-send-actions :deep(.el-button) {
  height: 32px;
  line-height: 30px;
  margin: 0;
}

.ai-compose-btn {
  background: transparent !important;
  border: 1px solid var(--el-color-primary) !important;
  color: var(--el-color-primary) !important;
}

.ai-subject-entry {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--el-color-primary);
  color: var(--el-color-primary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  white-space: nowrap;
}
</style>
<style>
.ai-subject-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ai-subject-option {
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
  word-break: break-word;
}
.ai-subject-option:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.ai-subject-empty {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
  text-align: center;
  padding: 8px 0;
}
.signature-dialog {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.signature-saved {
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
}
.signature-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--el-text-color-regular);
  margin-bottom: 6px;
}
.signature-preview {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.signature-label {
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.signature-gen {
  display: flex;
  justify-content: flex-end;
}
.signature-result {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--el-border-color-lighter);
}
.signature-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}
.signature-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.signature-gen {
  margin-top: 2px;
}
.signature-row-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.signature-manage-entry {
  margin-bottom: 10px;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}
.signature-manage-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
  margin-bottom: 10px;
}
.signature-site {
  padding: 9px 10px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.signature-manage {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.signature-item {
  padding: 9px 10px;
  border-radius: 6px;
  border: 1px solid var(--el-border-color-lighter);
  margin-bottom: 8px;
}
.signature-item.is-selected {
  border-color: var(--el-color-primary);
  background: var(--el-fill-color-lighter);
}
.signature-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}
.signature-item-index {
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-regular);
}
.signature-item-ops {
  display: flex;
  align-items: center;
  gap: 2px;
}
.signature-item-ops .el-button {
  padding: 2px 5px;
  font-size: 12px;
}
.signature-manage-bottom,
.signature-edit-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.signature-manage-bottom {
  flex-direction: row;
  justify-content: flex-end;
}
.signature-counter {
  text-align: right;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.signature-counter.is-over {
  color: var(--el-color-danger);
}
</style>
