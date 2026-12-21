import { createResource } from 'frappe-ui'
import { ref } from 'vue'

export function getDealQuotationExtension() {
  if (typeof window === 'undefined') return null
  return window.crm_extensions?.deal?.quotations || null
}

// whoever can read quotations sees the deal Quotations tab
export const canViewQuotations = ref(false)

const quotationExtension = getDealQuotationExtension()

if (quotationExtension?.canViewMethod) {
  createResource({
    url: quotationExtension.canViewMethod,
    cache: 'Can View Quotations',
    auto: true,
    onSuccess: (data) => {
      canViewQuotations.value = Boolean(data)
    },
  })
} else {
  createResource({
    url: 'crm.fcrm.doctype.erpnext_crm_settings.erpnext_crm_settings.can_view_quotations',
    cache: 'Can View Quotations',
    auto: true,
    onSuccess: (data) => {
      canViewQuotations.value = Boolean(data)
    },
  })
}
