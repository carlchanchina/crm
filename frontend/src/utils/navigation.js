import ContactsIcon from '@/components/Icons/ContactsIcon.vue'
import DealsIcon from '@/components/Icons/DealsIcon.vue'
import LeadsIcon from '@/components/Icons/LeadsIcon.vue'
import NoteIcon from '@/components/Icons/NoteIcon.vue'
import OrganizationsIcon from '@/components/Icons/OrganizationsIcon.vue'
import PhoneIcon from '@/components/Icons/PhoneIcon.vue'
import TaskIcon from '@/components/Icons/TaskIcon.vue'
import LucideHouse from '~icons/lucide/house'
import LucideLayoutDashboard from '~icons/lucide/layout-dashboard'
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
export function getExtensionNavigationItems() {
  return (window.crm_extensions?.navigation || []).filter(
    (item) => item?.label && item?.route,
  )
}

export function getNavigationItems({ mobile = false } = {}) {
  return [...navigationItems, ...getExtensionNavigationItems()].filter(
    (item) => router.hasRoute(item.route) && (!mobile || !item.desktopOnly),
  )
}
