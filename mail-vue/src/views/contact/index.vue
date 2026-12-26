<template>
  <div class="contact-page">
    <div class="contact-toolbar">
      <div class="contact-actions">
        <el-button v-if="selectedIds.length" type="danger" @click="batchRemove">
          {{ t('contactBatchDelete') }} ({{ selectedIds.length }})
        </el-button>
        <el-button @click="importRecent">{{ t('contactImportRecent') }}</el-button>
        <el-button @click="openCsvImport">{{ t('contactCsvImport') }}</el-button>
        <el-button type="primary" @click="openAdd">{{ t('contactAdd') }}</el-button>
      </div>
      <el-input v-model="keyword" clearable class="contact-search" :placeholder="t('contactSearchPlaceholder')">
        <template #prefix>
          <Icon icon="bytesize:search" width="20" height="20"/>
        </template>
      </el-input>
    </div>

    <div class="contact-body">
      <div class="contact-skeleton" v-if="loading && !rows.length">
        <div class="sk-row" v-for="n in 6" :key="n">
          <div class="sk-bar sk-check"></div>
          <div class="sk-bar sk-name"></div>
          <div class="sk-bar sk-mail"></div>
          <div class="sk-bar sk-time"></div>
        </div>
      </div>
      <template v-else-if="filtered.length">
        <!-- 宽屏：三列表格，行悬停出操作 -->
        <div class="contact-table-wrap">
          <el-table :data="filtered" row-key="contactId" class="contact-table" @selection-change="onSelectionChange">
            <el-table-column type="selection" width="42"/>
            <el-table-column :label="t('contactName')" min-width="140">
              <template #default="{row}">
                <span class="c-name">{{ row.name || '—' }}</span>
              </template>
            </el-table-column>
            <el-table-column :label="t('contactEmail')" min-width="220">
              <template #default="{row}">
                <span class="c-email">{{ row.email }}</span>
              </template>
            </el-table-column>
            <el-table-column :label="t('contactCreateTime')" width="180">
              <template #default="{row}">
                <span class="c-time">{{ formatTime(row.createTime) }}</span>
              </template>
            </el-table-column>
            <el-table-column :label="t('contactActions')" width="300" align="right">
              <template #default="{row}">
                <span class="row-actions">
                  <el-button link type="primary" @click="viewThread(row)">
                    <Icon icon="mdi:history" width="16" height="16"/>
                    <span class="act-label">{{ t('contactViewThread') }}</span>
                  </el-button>
                  <el-button link type="primary" @click="openEdit(row)">
                    <Icon icon="hugeicons:quill-write-01" width="16" height="16"/>
                    <span class="act-label">{{ t('contactEditShort') }}</span>
                  </el-button>
                  <el-button link type="danger" @click="remove(row)">
                    <Icon icon="fluent:delete-20-regular" width="16" height="16"/>
                    <span class="act-label">{{ t('contactDeleteShort') }}</span>
                  </el-button>
                </span>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 窄屏：两行卡片，操作收进 … -->
        <div class="contact-cards">
          <div class="contact-card" v-for="row in filtered" :key="row.contactId">
            <el-checkbox class="card-check" :model-value="selectedIds.includes(row.contactId)"
                         @change="checked => toggleSelect(row, checked)"/>
            <div class="card-main">
              <div class="card-name" v-if="row.name">{{ row.name }}</div>
              <div class="card-email">{{ row.email }}</div>
            </div>
            <el-dropdown trigger="click" @command="cmd => onCommand(cmd, row)">
              <span class="card-more">···</span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="thread">
                    <Icon icon="mdi:history" width="16" height="16"/>
                    <span>{{ t('contactViewThread') }}</span>
                  </el-dropdown-item>
                  <el-dropdown-item command="edit">
                    <Icon icon="hugeicons:quill-write-01" width="16" height="16"/>
                    <span>{{ t('contactEditShort') }}</span>
                  </el-dropdown-item>
                  <el-dropdown-item command="delete" divided>
                    <Icon icon="fluent:delete-20-regular" width="16" height="16"/>
                    <span>{{ t('contactDeleteShort') }}</span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </template>
      <div class="contact-empty" v-else>
        <el-empty :description="keyword ? t('noResult') : t('contactEmpty')">
          <span class="empty-hint">{{ keyword ? '' : t('contactEmptyHint') }}</span>
        </el-empty>
      </div>
    </div>

    <!-- 添加 / 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editing ? t('contactEdit') : t('contactMarkTitle')"
               width="420px" class="contact-dialog" :close-on-click-modal="false">
      <el-form :model="form" label-width="70px">
        <el-form-item :label="t('contactName')">
          <el-input v-model="form.name" maxlength="50" :placeholder="t('contactName')"/>
        </el-form-item>
        <el-form-item :label="t('contactEmail')">
          <el-input v-model="form.email" :placeholder="t('contactEmail')"/>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="save">{{ t('save') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="csvDialogShow" :title="t('contactCsvTitle')" width="480px" class="contact-dialog" :close-on-click-modal="false">
      <input ref="csvFileInput" type="file" accept=".csv,text/csv" style="display:none" @change="onCsvFileChange"/>
      <div class="csv-hint">{{ t('contactCsvHint') }}</div>
      <div class="csv-summary" :class="{ 'csv-over': csvOverLimit }">{{ csvSummaryText }}</div>
      <div v-if="csvOverLimit" class="csv-error">{{ csvOverText }}</div>
      <template #footer>
        <el-button @click="csvDialogShow = false">{{ t('cancel') }}</el-button>
        <el-button @click="pickCsvFile">{{ t('contactCsvSelect') }}</el-button>
        <el-button type="primary" :loading="csvSaving" :disabled="csvOverLimit || !csvNewItems.length" @click="confirmCsvImport">
          {{ t('confirm') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Icon } from '@iconify/vue'
import router from '@/router/index.js'
import { useEmailStore } from '@/store/email.js'
import { useWriterStore } from '@/store/writer.js'
import { useContactStore } from '@/store/contact.js'
import { useUserStore } from '@/store/user.js'
import { localDayjs } from '@/utils/day.js'
import {
  contactAdd, contactBatchAdd, contactDelete, contactList, contactUpdate
} from '@/request/contact.js'

defineOptions({ name: 'contact' })
const { t } = useI18n()
const contactStore = useContactStore()
const emailStore = useEmailStore()
const writerStore = useWriterStore()
const userStore = useUserStore()

const keyword = ref('')
const rows = ref([])
const selectedIds = ref([])
const loading = ref(true)
const dialogVisible = ref(false)
const editing = ref(null)
const saving = ref(false)
const form = reactive({ name: '', email: '' })

const csvDialogShow = ref(false)
const csvFileInput = ref(null)
const csvItems = ref([])
const csvSaving = ref(false)

const contactLimit = computed(() => {
  const keys = userStore.user?.permKeys || []
  if (keys.includes('*')) return 0
  return Number(userStore.user?.role?.contactCount ?? 0)
})
const csvDisplayLimit = computed(() => Math.min(contactLimit.value || 500, 500))
const csvNewItems = computed(() => {
  const exist = new Set(rows.value.map(item => item.email))
  return csvItems.value.filter(item => !exist.has(item.email))
})
const csvOverLimit = computed(() =>
  contactLimit.value > 0 && rows.value.length + csvNewItems.value.length > contactLimit.value)
const csvSummaryText = computed(() => t('contactCsvSummary', {
  n: csvItems.value.length,
  added: csvNewItems.value.length,
  current: rows.value.length,
  limit: csvDisplayLimit.value
}))
const csvOverText = computed(() => t('contactLimitReached', {
  current: rows.value.length,
  limit: contactLimit.value
}))

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return rows.value
  return rows.value.filter(item =>
    (item.name || '').toLowerCase().includes(kw) || (item.email || '').toLowerCase().includes(kw))
})

function formatTime(value) {
  if (!value) return ''
  const d = localDayjs(value)
  if (!d.isValid()) return String(value).slice(0, 16)
  return d.format('YYYY-MM-DD HH:mm')
}

async function load() {
  const token = localStorage.getItem('token') || ''
  const hasCache = contactStore.loaded && contactStore.ownerToken === token
  if (hasCache) {
    rows.value = contactStore.list.slice()
    loading.value = false
  } else {
    rows.value = []
    loading.value = true
  }
  try {
    const data = await contactStore.fetchList(true)
    rows.value = data.slice()
  } finally {
    loading.value = false
    selectedIds.value = []
  }
}

function onSelectionChange(list) {
  selectedIds.value = list.map(item => item.contactId)
}

function toggleSelect(row, checked) {
  selectedIds.value = checked
    ? [...selectedIds.value, row.contactId]
    : selectedIds.value.filter(id => id !== row.contactId)
}

async function batchRemove() {
  const ids = [...selectedIds.value]
  if (!ids.length) return
  try {
    await ElMessageBox.confirm(t('contactBatchDeleteConfirm', { n: ids.length }), t('contact'), {
      type: 'warning', confirmButtonText: t('contactDeleteShort'), cancelButtonText: t('cancel')
    })
  } catch (e) {
    return
  }
  await Promise.all(ids.map(id => contactDelete(id)))
  await load()
}

function openAdd() {
  editing.value = null
  form.name = ''
  form.email = ''
  dialogVisible.value = true
}

function openEdit(row) {
  editing.value = row
  form.name = row.name || ''
  form.email = row.email
  dialogVisible.value = true
}

async function save() {
  const email = String(form.email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    ElMessage({ message: t('contactInvalidEmail'), type: 'warning', plain: true })
    return
  }
  saving.value = true
  try {
    if (editing.value) {
      await contactUpdate({ contactId: editing.value.contactId, name: form.name.trim(), email })
    } else {
      await contactAdd({ name: form.name.trim(), email })
    }
    dialogVisible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(t('contactDeleteConfirm', { name: row.name || row.email }), t('contact'), {
      type: 'warning', confirmButtonText: t('clear'), cancelButtonText: t('cancel')
    })
  } catch (e) {
    return
  }
  await contactDelete(row.contactId)
  await load()
}

function viewThread(row) {
  emailStore.threadMode = true
  emailStore.setSearchParams({ text: row.email, type: 'contactAddress', startDate: '', endDate: '', currentAccountOnly: false })
  router.push({ name: 'email' })
}

function onCommand(cmd, row) {
  if (cmd === 'thread') viewThread(row)
  else if (cmd === 'edit') openEdit(row)
  else if (cmd === 'delete') remove(row)
}

async function importRecent() {
  const list = writerStore.sendRecipientRecord || []
  if (!list.length) {
    // 原来复用 contactEmpty（暂无联系人）会被误解为页面没数据，改用独立文案
    ElMessage({ message: t('contactImportNone'), type: 'info', plain: true })
    return
  }
  const exist = new Set(rows.value.map(item => item.email))
  const newCount = [...new Set(list)].filter(email => !exist.has(email)).length
  if (contactLimit.value > 0 && rows.value.length + newCount > contactLimit.value) {
    ElMessage({ message: csvOverText.value, type: 'warning', plain: true })
    return
  }
  const data = await contactBatchAdd(list)
  await load()
  ElMessage({
    message: t('contactImported', { added: data?.added || 0, skipped: data?.skipped || 0 }),
    type: 'success', plain: true
  })
}

function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '')
  const lines = []
  let row = [], cell = '', inQuote = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (ch === '"') {
      if (inQuote && src[i + 1] === '"') { cell += '"'; i++ }
      else inQuote = !inQuote
    } else if (ch === ',' && !inQuote) {
      row.push(cell); cell = ''
    } else if ((ch === '\n' || ch === '\r') && !inQuote) {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell); lines.push(row); row = []; cell = ''
    } else {
      cell += ch
    }
  }
  if (cell !== '' || row.length) { row.push(cell); lines.push(row) }
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const first = lines[0] || []
  const emailIdx = first.findIndex(col => /email|邮箱/i.test(col))
  const nameIdx = first.findIndex(col => /name|姓名/i.test(col))
  const hasHeader = emailIdx > -1
  const map = new Map()
  for (const cols of (hasHeader ? lines.slice(1) : lines)) {
    let email = '', name = ''
    if (hasHeader) {
      email = String(cols[emailIdx] || '').trim().toLowerCase()
      name = nameIdx > -1 ? String(cols[nameIdx] || '').trim().slice(0, 50) : ''
    } else {
      const cells = cols.map(col => String(col || '').trim()).filter(Boolean)
      const idx = cells.findIndex(col => EMAIL_RE.test(col.toLowerCase()))
      if (idx > -1) {
        email = cells[idx].toLowerCase()
        name = cells.filter((_, i) => i !== idx).join(' ').slice(0, 50)
      }
    }
    if (!EMAIL_RE.test(email)) continue
    if (!map.has(email) || (!map.get(email).name && name)) map.set(email, { email, name })
  }
  return [...map.values()].slice(0, 500)
}

function openCsvImport() {
  csvItems.value = []
  csvDialogShow.value = true
}

function pickCsvFile() {
  csvFileInput.value?.click()
}

async function onCsvFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  csvItems.value = parseCsv(await file.text())
  if (!csvItems.value.length) {
    ElMessage({ message: t('contactCsvEmpty'), type: 'warning', plain: true })
  }
}

async function confirmCsvImport() {
  if (csvOverLimit.value || !csvNewItems.value.length) return
  csvSaving.value = true
  try {
    const data = await contactBatchAdd({ items: csvNewItems.value })
    csvDialogShow.value = false
    csvItems.value = []
    await load()
    ElMessage({
      message: t('contactImported', { added: data?.added || 0, skipped: data?.skipped || 0 }),
      type: 'success', plain: true
    })
  } finally {
    csvSaving.value = false
  }
}

onMounted(() => {
  userStore.refreshUserInfo()
  load()
})
</script>

<style scoped>
.contact-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  min-width: 0;
  background: var(--el-bg-color);
}

.contact-toolbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.contact-search {
  width: 320px;
  max-width: 60%;
}

.contact-actions {
  display: flex;
  gap: 8px;
  flex: none;
}

.contact-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 8px 18px 18px;
}

/* [S67] 首次加载骨架：中性灰条，不闪烁、不做动画 */
.contact-skeleton {
  padding-top: 4px;
}

.sk-row {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 52px;
  border-bottom: 0.5px solid var(--el-border-color-lighter);
}

.sk-bar {
  height: 12px;
  border-radius: 4px;
  background: var(--el-fill-color);
}

.sk-check {
  width: 14px;
  flex: none;
}

.sk-name {
  width: 120px;
  flex: none;
}

.sk-mail {
  flex: 1;
  max-width: 280px;
}

.sk-time {
  width: 110px;
  flex: none;
}

.c-email {
  color: var(--el-text-color-regular);
}

.c-time {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

/* [S66] 宽屏操作按钮常显（不用悬停、不用省略点）；窄屏走卡片里的 … 菜单 */
.row-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  opacity: 1;
}

.row-actions .el-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0;
  font-size: 12px;
}

.contact-cards,
.card-more,
.card-check {
  display: none;
}

.contact-empty {
  display: flex;
  justify-content: center;
  padding-top: 12vh;
}

.empty-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

:deep(.el-dialog) {
  border-radius: 10px;
}

.csv-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 10px;
}

.csv-summary {
  font-size: 13px;
  color: var(--el-text-color-primary);
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
  &.csv-over {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
  }
}

.csv-error {
  font-size: 12px;
  color: var(--el-color-danger);
  margin-top: 8px;
}

@media (max-width: 767px) {
  .contact-toolbar {
    padding: 10px 12px;
  }
  .contact-search {
    width: auto;
    flex: 1;
    max-width: none;
  }
  .contact-actions :deep(.el-button) {
    padding: 7px 8px;
    font-size: 12px;
  }
  .contact-body {
    padding: 0 12px 12px;
  }
  .contact-table-wrap {
    display: none;
  }
  .contact-cards {
    display: block;
  }
  .contact-card {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 4px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }
  .card-main {
    flex: 1;
    min-width: 0;
  }
  .card-name {
    font-size: 14px;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-email {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-check {
    display: block;
    flex: none;
  }
  .card-more {
    display: block;
    flex: none;
    width: 28px;
    height: 28px;
    line-height: 24px;
    text-align: center;
    border-radius: 4px;
    color: var(--el-text-color-secondary);
    cursor: pointer;
  }
  :deep(.el-dialog) {
    width: 90vw !important;
    margin-top: 15vh !important;
    max-height: calc(85vh - 24px);
  }
}
</style>
