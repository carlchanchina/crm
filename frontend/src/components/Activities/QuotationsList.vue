<template>
  <div class="flex h-full flex-col">
    <div
      v-if="quotations.loading && !quotations.fetched"
      class="flex flex-1 flex-col items-center justify-center gap-3 text-2xl-medium text-ink-gray-4"
    >
      <LoadingIndicator class="h-6 w-6" />
      <span>{{ __('Loading...') }}</span>
    </div>
    <EmptyState
      v-else-if="!rows.length"
      name="Quotations"
      :title="__('No quotations yet')"
      :description="emptyDescription"
      :on-create="showCreateAction ? createQuotation : null"
      icon="file-text"
      top="30%"
    />
    <div v-else class="flex flex-col px-3 pb-3 sm:px-10 sm:pb-5">
      <div v-for="(quotation, i) in rows" :key="quotation.name">
        <a
          :href="quotationHref(quotation)"
          :target="quotationExtension ? undefined : '_blank'"
          :rel="quotationExtension ? undefined : 'noopener noreferrer'"
          class="group -mx-3 flex cursor-pointer items-center gap-4 rounded-4 px-3 py-3 duration-300 ease-in-out hover:bg-surface-gray-1"
          @click="onQuotationClick($event, quotation)"
        >
          <div class="flex min-w-0 flex-1 flex-col gap-2 truncate text-base">
            <div class="flex items-center gap-2">
              <span class="truncate font-medium text-ink-gray-9">
                {{ quotation.name }}
              </span>
              <Badge
                :label="quotationStatusLabel(quotation.status)"
                :theme="statusTheme(quotation.status)"
                variant="subtle"
                size="sm"
              />
              <ArrowUpRightIcon
                v-if="!quotationExtension"
                class="h-4 w-4 shrink-0 text-ink-gray-4 opacity-0 duration-200 group-hover:opacity-100"
              />
            </div>
            <div class="flex items-center gap-2 text-ink-gray-6">
              <span class="tabular-nums text-ink-gray-8">
                {{
                  formatCurrency(quotation.grand_total, '', quotation.currency)
                }}
              </span>
              <span class="text-ink-gray-4">·</span>
              <span>{{ dateLabel(quotation) }}</span>
            </div>
          </div>
        </a>
        <div
          v-if="i < rows.length - 1"
          class="h-px border-t border-outline-elevation-2"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import EmptyState from '@/components/ListViews/EmptyState.vue'
import ArrowUpRightIcon from '@/components/Icons/ArrowUpRightIcon.vue'
import LoadingIndicator from '@/components/Icons/LoadingIndicator.vue'
import { getDealQuotationExtension } from '@/composables/erpnext'
import { formatDate } from '@/utils'
import { formatCurrency } from '@/utils/numberFormat.js'
import { globalStore } from '@/stores/global'
import { Badge, createResource } from 'frappe-ui'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const { $socket } = globalStore()
const router = useRouter()
const quotationExtension = getDealQuotationExtension()

const props = defineProps({
  deal: { type: String, required: true },
  organization: { type: String, default: '' },
})

const quotations = createResource({
  url:
    quotationExtension?.listMethod ||
    'crm.fcrm.doctype.erpnext_crm_settings.erpnext_crm_settings.get_deal_quotations',
  params: { crm_deal: props.deal },
  auto: true,
})

const canCreateQuotation = ref(false)
if (quotationExtension?.canCreateMethod) {
  createResource({
    url: quotationExtension.canCreateMethod,
    params: { crm_deal: props.deal },
    auto: true,
    onSuccess: (data) => {
      canCreateQuotation.value = Boolean(data)
    },
  })
}

const rows = computed(() => {
  const data = quotations.data || []
  return data.map((quotation) => ({
    ...quotation,
    name: quotation.name || quotation.id,
    status: quotation.status || 'draft',
    grand_total: quotation.grand_total ?? quotation.total ?? 0,
    currency: quotation.currency || 'CNY',
    transaction_date:
      quotation.transaction_date || quotation.quotation_date || '',
    valid_till: quotation.valid_till || quotation.valid_until || '',
  }))
})

const showCreateAction = computed(
  () => Boolean(quotationExtension) && canCreateQuotation.value,
)

const emptyDescription = computed(() =>
  quotationExtension
    ? __('Create a quotation in CRM to see it here.')
    : __('Create a quotation from this deal to see it here.'),
)

function quotationHref(quotation) {
  if (!quotationExtension) return quotation.url
  const path = quotationExtension.createPath || '/wekona-crm/quotations'
  return `/crm${path}?quotation_id=${encodeURIComponent(quotation.name)}`
}

function onQuotationClick(event, quotation) {
  if (!quotationExtension) return
  event.preventDefault()
  router.push({
    path: quotationExtension.createPath || '/wekona-crm/quotations',
    query: { quotation_id: quotation.name },
  })
}

function createQuotation() {
  if (!quotationExtension) return
  const query = { new: '1', deal_id: props.deal }
  if (props.organization) query.customer_id = props.organization
  router.push({
    path: quotationExtension.createPath || '/wekona-crm/quotations',
    query,
  })
}

// live-refresh when a quotation for this deal is created/updated/deleted
function onQuotationUpdate(data) {
  if (data?.crm_deal === props.deal) quotations.reload()
}
onMounted(() => $socket.on('crm_quotation_update', onQuotationUpdate))
onBeforeUnmount(() => $socket.off('crm_quotation_update', onQuotationUpdate))

// Quotation statuses → frappe-ui Badge themes
const STATUS_THEME = {
  Draft: 'gray',
  Open: 'amber',
  Ordered: 'green',
  Lost: 'red',
  Expired: 'gray',
  Cancelled: 'red',
  draft: 'gray',
  sent: 'amber',
  accepted: 'green',
  converted: 'green',
  expired: 'gray',
  cancelled: 'red',
}
const STATUS_LABEL = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  converted: 'Converted',
  expired: 'Expired',
  cancelled: 'Cancelled',
}
function statusTheme(status) {
  return STATUS_THEME[status] || 'gray'
}
function quotationStatusLabel(status) {
  return __(STATUS_LABEL[status] || status)
}

function dateLabel(quotation) {
  if (quotation.valid_till) {
    return __('Valid till {0}', [formatDate(quotation.valid_till, '', true)])
  }
  return formatDate(quotation.transaction_date, '', true)
}
</script>
