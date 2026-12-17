import { defineComponent, h } from 'vue'
import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { usersStore } from '@/stores/users'
import { sessionStore } from '@/stores/session'
import { viewsStore } from '@/stores/views'
import { getLandingPage, landingRoute, viewRoute } from '@/utils/landingPage'

let setupChecked = false

// sent with the page boot, so the redirect needs no request and nothing renders first
function needsSetup() {
  return Boolean(window.crm_setup_pending)
}

function getSetupRedirect(to) {
  if (to.name === 'Setup') return needsSetup() ? null : { name: 'Home' }
  if (setupChecked) return null
  setupChecked = true
  return needsSetup() ? { name: 'Setup' } : null
}

// Generic L2 extension slots (GOV-ADR-005): an L3 app registers sidebar/command
// entries and routes at runtime via window.crm_extensions = { navigation, routes }.
// A route with a safe same-origin `embedUrl` renders inside the CRM shell (the
// native sidebar stays put); a route with only `url` leaves the SPA through a
// full page load; a route with `component` keeps the normal SPA behavior.
export function isSameOriginEmbedUrl(value) {
  if (typeof value !== 'string') return false
  const raw = value.trim()
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return false
  if (raw.includes('\\')) return false
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return false
  }
  try {
    const origin = window.location?.origin
    if (!origin) return false
    return new URL(raw, origin).origin === origin
  } catch {
    return false
  }
}

function extensionEmbedComponent(src, title) {
  return defineComponent({
    name: 'CRMEmbedView',
    setup() {
      return () =>
        h(
          'div',
          {
            class:
              'flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-surface-base',
          },
          [
            h('iframe', {
              src,
              title: title || 'Embedded view',
              class: 'h-full w-full flex-1 border-0',
              style: 'display:block;width:100%;height:100%;border:0',
            }),
          ],
        )
    },
  })
}

export function buildExtensionRoute({
  name,
  path,
  url,
  embedUrl,
  component,
  meta,
} = {}) {
  const embedSrc = isSameOriginEmbedUrl(embedUrl) ? embedUrl.trim() : ''
  if (embedSrc) {
    return {
      path,
      name,
      component: extensionEmbedComponent(embedSrc, name),
      meta: { viewKey: name, embedUrl: embedSrc, ...meta },
    }
  }
  if (url) {
    return {
      path,
      name,
      component: { render: () => null },
      beforeEnter: () => {
        window.location.assign(url)
        return false
      },
    }
  }
  return { path, name, component, meta: { viewKey: name, ...meta } }
}

const extensionRoutes = (window.crm_extensions?.routes || [])
  .filter(({ name, path }) => name && path)
  .map(buildExtensionRoute)

const routes = [
  ...extensionRoutes,
  {
    path: '/',
    name: 'Home',
    component: () => import('@/pages/Home.vue'),
  },
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('@/pages/MobileNotification.vue'),
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/pages/Dashboard.vue'),
  },
  {
    alias: '/leads',
    path: '/leads/view/:viewType?',
    name: 'Leads',
    component: () => import('@/pages/Leads.vue'),
  },
  {
    path: '/leads/:leadId',
    name: 'Lead',
    component: () => import(`@/pages/${handleMobileView('Lead')}.vue`),
    props: true,
  },
  {
    alias: '/deals',
    path: '/deals/view/:viewType?',
    name: 'Deals',
    component: () => import('@/pages/Deals.vue'),
  },
  {
    path: '/deals/:dealId',
    name: 'Deal',
    component: () => import(`@/pages/${handleMobileView('Deal')}.vue`),
    props: true,
  },
  {
    alias: '/notes',
    path: '/notes/view/:viewType?',
    name: 'Notes',
    component: () => import('@/pages/Notes.vue'),
  },
  {
    alias: '/tasks',
    path: '/tasks/view/:viewType?',
    name: 'Tasks',
    component: () => import('@/pages/Tasks.vue'),
  },
  {
    alias: '/contacts',
    path: '/contacts/view/:viewType?',
    name: 'Contacts',
    component: () => import('@/pages/Contacts.vue'),
  },
  {
    path: '/contacts/:contactId',
    name: 'Contact',
    component: () => import(`@/pages/${handleMobileView('Contact')}.vue`),
    props: true,
  },
  {
    alias: '/organizations',
    path: '/organizations/view/:viewType?',
    name: 'Organizations',
    component: () => import('@/pages/Organizations.vue'),
  },
  {
    path: '/organizations/:organizationId',
    name: 'Organization',
    component: () => import(`@/pages/${handleMobileView('Organization')}.vue`),
    props: true,
  },
  {
    alias: '/call-logs',
    path: '/call-logs/view/:viewType?',
    name: 'Call Logs',
    component: () => import('@/pages/CallLogs.vue'),
  },
  {
    alias: '/data-import',
    path: '/data-import/view/:viewType?',
    name: 'Data Imports',
    component: () => import('@/pages/DataImports.vue'),
  },
  // one page across these routes, so an import stays open when its URL changes
  // after the first save
  {
    path: '/data-import/doctype/:doctype?',
    name: 'NewDataImport',
    component: () => import('@/pages/DataImport.vue'),
    meta: { viewKey: 'data-import' },
  },
  {
    path: '/data-import/:importName',
    name: 'DataImport',
    component: () => import('@/pages/DataImport.vue'),
    meta: { viewKey: 'data-import' },
  },
  {
    path: '/welcome',
    name: 'Welcome',
    component: () => import('@/pages/Welcome.vue'),
  },
  {
    path: '/setup',
    name: 'Setup',
    component: () => import('@/pages/Setup.vue'),
  },
  {
    path: '/:invalidpath',
    name: 'Invalid Page',
    component: () => import('@/pages/InvalidPage.vue'),
  },
  {
    path: '/not-permitted',
    name: 'Not Permitted',
    component: () => import('@/pages/NotPermitted.vue'),
  },
]

const isMobileView = () => window.innerWidth < 768

const handleMobileView = (componentName) => {
  return isMobileView() ? `Mobile${componentName}` : componentName
}

async function mobileHomeRoute() {
  const { views, getDefaultView } = viewsStore()
  await views.promise

  const defaultView = getDefaultView()
  return defaultView ? viewRoute(defaultView) : { name: 'Leads' }
}

async function landingPageRoute() {
  const page = getLandingPage()
  if (page === 'Home') return null

  const { views } = viewsStore()
  await views.promise
  return landingRoute(page, views.data, (name) => router.hasRoute(name))
}

let router = createRouter({
  history: createWebHistory('/crm'),
  routes,
})

router.beforeEach(async (to, from, next) => {
  router.previousRoute = from

  const { isLoggedIn } = sessionStore()
  const { users, isCrmUser } = usersStore()

  if (isLoggedIn) {
    const redirect = getSetupRedirect(to)
    if (redirect) return next(redirect)
  }

  if (isLoggedIn && !users.fetched) {
    try {
      await users.promise
    } catch (error) {
      console.error('Error loading users', error)
      if (error?.exc_type !== 'PermissionError') {
        return next(false)
      }
    }
  }

  if (isLoggedIn && to.name !== 'Not Permitted' && !isCrmUser()) {
    next({ name: 'Not Permitted' })
  } else if (to.name === 'Not Permitted' && isLoggedIn && isCrmUser()) {
    next({ name: 'Home' })
  } else if (to.name === 'Home' && isLoggedIn && isMobileView()) {
    next(await mobileHomeRoute())
  } else if (to.name === 'Home' && isLoggedIn && from === START_LOCATION) {
    const landing = await landingPageRoute()
    if (landing) next(landing)
    else next()
  } else if (!isLoggedIn) {
    window.location.href = '/login?redirect-to=/crm'
  } else if (to.matched.length === 0) {
    next({ name: 'Invalid Page' })
  } else if (['Deal', 'Lead'].includes(to.name) && !to.hash) {
    let storageKey = to.name === 'Deal' ? 'lastDealTab' : 'lastLeadTab'
    const activeTab = localStorage.getItem(storageKey) || 'activity'
    const hash = '#' + activeTab
    next({ ...to, hash })
  } else if (
    [
      'Leads',
      'Deals',
      'Contacts',
      'Organizations',
      'Notes',
      'Tasks',
      'Call Logs',
      'Data Imports',
    ].includes(to.name) &&
    !to.query?.view
  ) {
    const { views, standardViews, getDefaultView } = viewsStore()
    await views.promise

    const viewType = to.params?.viewType ?? ''
    const standardViewTypes = ['list', 'kanban', 'group_by']

    if (!viewType) {
      const doctypeMap = {
        Leads: 'CRM Lead',
        Deals: 'CRM Deal',
        Contacts: 'Contact',
        Organizations: 'CRM Organization',
        Notes: 'FCRM Note',
        Tasks: 'CRM Task',
        'Call Logs': 'CRM Call Log',
        'Data Imports': 'Data Import',
      }

      const doctype = doctypeMap[to.name]
      let defaultViewType = 'list'

      let globalDefault = getDefaultView(to.name)
      if (globalDefault) {
        defaultViewType = globalDefault.type || 'list'
        if (globalDefault.name && !globalDefault.is_standard) {
          next({
            name: to.name,
            params: { viewType: defaultViewType },
            query: { ...to.query, view: globalDefault.name },
          })
          return
        }
      }

      for (const viewType of standardViewTypes) {
        const standardView = standardViews.value?.[doctype + ' ' + viewType]
        if (standardView?.is_default) {
          defaultViewType = viewType
          break
        }
      }

      next({
        name: to.name,
        params: { viewType: defaultViewType },
        query: to.query,
      })
    } else if (!standardViewTypes.includes(viewType)) {
      const viewNameOrLabel = viewType

      let view = views.data?.find(
        (v) => v.name == viewNameOrLabel || v.label === viewNameOrLabel,
      )

      if (view) {
        next({
          name: to.name,
          params: { viewType: view.type || 'list' },
          query: { ...to.query, view: view.name },
        })
      } else {
        next({
          name: to.name,
          params: { viewType: 'list' },
          query: to.query,
        })
      }
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
