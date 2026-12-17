import ContactsIcon from '@/components/Icons/ContactsIcon.vue'
import DealsIcon from '@/components/Icons/DealsIcon.vue'
import LeadsIcon from '@/components/Icons/LeadsIcon.vue'
import NoteIcon from '@/components/Icons/NoteIcon.vue'
import OrganizationsIcon from '@/components/Icons/OrganizationsIcon.vue'
import PhoneIcon from '@/components/Icons/PhoneIcon.vue'
import TaskIcon from '@/components/Icons/TaskIcon.vue'
import LucideHouse from '~icons/lucide/house'
import LucideLayoutDashboard from '~icons/lucide/layout-dashboard'
import LucideClipboardList from '~icons/lucide/clipboard-list'
import LucidePackage from '~icons/lucide/package'
import LucideFileText from '~icons/lucide/file-text'
import LucideShoppingCart from '~icons/lucide/shopping-cart'
import LucideReceipt from '~icons/lucide/receipt'
import LucideWallet from '~icons/lucide/wallet'
import LucideBuilding2 from '~icons/lucide/building-2'
import LucideLayers from '~icons/lucide/layers'
import router from '@/router'

export const navigationItems = [
  { label: 'Home', icon: LucideHouse, route: 'Home', desktopOnly: true },
  {
    label: 'Dashboard',
    icon: LucideLayoutDashboard,
    route: 'Dashboard',
    desktopOnly: true,
  },
  { label: 'Leads', icon: LeadsIcon, route: 'Leads' },
  { label: 'Deals', icon: DealsIcon, route: 'Deals' },
  { label: 'Contacts', icon: ContactsIcon, route: 'Contacts' },
  { label: 'Organizations', icon: OrganizationsIcon, route: 'Organizations' },
  { label: 'Notes', icon: NoteIcon, route: 'Notes' },
  { label: 'Tasks', icon: TaskIcon, route: 'Tasks' },
  { label: 'Call Logs', icon: PhoneIcon, route: 'Call Logs' },
]

// Generic L2 extension slot (GOV-ADR-005): an L3 app can contribute sidebar
// entries at runtime via window.crm_extensions.navigation = [{ label, icon,
// route, keywords }]; each route is registered from window.crm_extensions.routes.
// String icon names are mapped through a small Lucide whitelist so extensions
// cannot pull arbitrary icon imports into the CRM bundle.
export const EXTENSION_ICON_MAP = Object.freeze({
  'clipboard-list': LucideClipboardList,
  package: LucidePackage,
  'file-text': LucideFileText,
  'shopping-cart': LucideShoppingCart,
  receipt: LucideReceipt,
  wallet: LucideWallet,
  'building-2': LucideBuilding2,
  layers: LucideLayers,
})

export const DEFAULT_EXTENSION_ICON_NAME = 'layers'
export const DEFAULT_EXTENSION_ICON =
  EXTENSION_ICON_MAP[DEFAULT_EXTENSION_ICON_NAME]

export function resolveExtensionIconName(icon) {
  if (typeof icon !== 'string') return DEFAULT_EXTENSION_ICON_NAME
  const name = icon.trim().toLowerCase()
  return Object.prototype.hasOwnProperty.call(EXTENSION_ICON_MAP, name)
    ? name
    : DEFAULT_EXTENSION_ICON_NAME
}

export function resolveExtensionIcon(icon) {
  if (icon && (typeof icon === 'object' || typeof icon === 'function')) {
    return icon
  }
  return EXTENSION_ICON_MAP[resolveExtensionIconName(icon)]
}

export function getExtensionNavigationItems() {
  return (window.crm_extensions?.navigation || [])
    .filter((item) => item?.label && item?.route)
    .map((item) => ({
      ...item,
      icon: resolveExtensionIcon(item.icon),
    }))
}

function getHiddenNavigation() {
  const configured = window.crm_extensions?.hiddenNavigation
  if (!Array.isArray(configured)) return []
  return configured.filter(
    (entry) => typeof entry === 'string' && entry.trim().length > 0,
  )
}

export function getNavigationItems({ mobile = false } = {}) {
  const hidden = getHiddenNavigation()
  return [...navigationItems, ...getExtensionNavigationItems()].filter(
    (item) =>
      router.hasRoute(item.route) &&
      (!mobile || !item.desktopOnly) &&
      !hidden.includes(item.route) &&
      !hidden.includes(item.label),
  )
}
