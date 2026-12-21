import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildExtensionRoute, isSameOriginEmbedUrl } from '@/router'
import {
  EMBED_BRIDGE_FLAG,
  EMBED_MESSAGE,
  buildEmbedSrcForRoute,
  normalizeCrmNavigatePath,
  normalizeEmbedRouteUrl,
  parseEmbedMessage,
  routerLocationFromEmbedUrl,
} from '@/utils/embedBridge'
import {
  DEFAULT_EXTENSION_ICON,
  DEFAULT_EXTENSION_ICON_NAME,
  EXTENSION_ICON_MAP,
  getNavigationItems,
  navigationItems,
  resolveExtensionIcon,
  resolveExtensionIconName,
} from '@/utils/navigation'

describe('navigationItems', () => {
  afterEach(() => {
    delete window.crm_extensions
    vi.resetModules()
  })

  it('uses unique route names', () => {
    const routes = navigationItems.map((item) => item.route)
    expect(new Set(routes).size).toBe(routes.length)
  })

  it('omits desktop-only destinations on mobile', () => {
    const mobileRoutes = getNavigationItems({ mobile: true }).map(
      (item) => item.route,
    )
    expect(mobileRoutes).not.toContain('Home')
    expect(mobileRoutes).not.toContain('Dashboard')
    expect(mobileRoutes).not.toContain('Calendar')
    expect(mobileRoutes).toContain('Leads')
  })

  it('hides Call Logs when configured by label without affecting others', () => {
    window.crm_extensions = { hiddenNavigation: ['Call Logs'] }
    const routes = getNavigationItems().map((item) => item.route)
    expect(routes).not.toContain('Call Logs')
    expect(routes).toContain('Leads')
    expect(routes).toContain('Home')
  })

  it('hides items by route name and keeps raw navigationItems unchanged', () => {
    const rawRoutes = navigationItems.map((item) => item.route)
    window.crm_extensions = { hiddenNavigation: ['Deals'] }
    const desktopRoutes = getNavigationItems().map((item) => item.route)
    const mobileRoutes = getNavigationItems({ mobile: true }).map(
      (item) => item.route,
    )
    expect(desktopRoutes).not.toContain('Deals')
    expect(mobileRoutes).not.toContain('Deals')
    expect(desktopRoutes).toContain('Leads')
    expect(navigationItems.map((item) => item.route)).toEqual(rawRoutes)
  })

  it('ignores empty, non-array, invalid and unknown hiddenNavigation values', () => {
    for (const hiddenNavigation of [
      undefined,
      [],
      null,
      'Call Logs',
      {},
      ['', '  ', null, 42, 'Unknown'],
    ]) {
      delete window.crm_extensions
      if (hiddenNavigation !== undefined) {
        window.crm_extensions = { hiddenNavigation }
      }
      expect(getNavigationItems().map((item) => item.route)).toEqual(
        navigationItems.map((item) => item.route),
      )
    }
  })

  it('ignores invalid entries while applying valid hiddenNavigation values', () => {
    window.crm_extensions = {
      hiddenNavigation: ['Call Logs', null, 42, '', '  ', 'Unknown'],
    }
    const routes = getNavigationItems().map((item) => item.route)
    expect(routes).not.toContain('Call Logs')
    expect(routes).toHaveLength(navigationItems.length - 1)
  })

  it('hides extension navigation entries by route or label', async () => {
    for (const hiddenNavigation of [['WekonaVisits'], ['拜访记录']]) {
      window.crm_extensions = {
        routes: [
          {
            name: 'WekonaVisits',
            path: '/wekona-crm/visits',
            url: '/wekona-crm/visits',
          },
        ],
        navigation: [{ label: '拜访记录', route: 'WekonaVisits' }],
        hiddenNavigation,
      }
      vi.resetModules()
      const nav = await import('@/utils/navigation')
      const routes = nav.getNavigationItems().map((item) => item.route)
      expect(routes).not.toContain('WekonaVisits')
      expect(routes).toContain('Call Logs')
    }
  })

  it('keeps the upstream Call Logs entry without fork business pages', () => {
    const labels = navigationItems.map((item) => item.label)
    expect(labels).toContain('Call Logs')
    expect(labels).not.toContain('拜访记录')
  })

  it('appends L3 extension entries whose routes are registered', async () => {
    window.crm_extensions = {
      routes: [
        {
          name: 'WekonaVisits',
          path: '/wekona-crm/visits',
          url: '/wekona-crm/visits',
        },
      ],
      navigation: [
        {
          label: '拜访记录',
          route: 'WekonaVisits',
          keywords: 'visit visits call 拜访',
        },
        { label: 'Unregistered', route: 'NotRegistered' },
      ],
    }
    vi.resetModules()
    const { default: router } = await import('@/router')
    const nav = await import('@/utils/navigation')
    const getItemsWithExtensions = nav.getNavigationItems

    const route = router
      .getRoutes()
      .find((candidate) => candidate.name === 'WekonaVisits')
    expect(route?.path).toBe('/wekona-crm/visits')

    const items = getItemsWithExtensions()
    const visit = items.find((item) => item.route === 'WekonaVisits')
    expect(visit?.label).toBe('拜访记录')
    expect(visit?.keywords).toBe('visit visits call 拜访')
    expect(visit?.icon).toBe(nav.DEFAULT_EXTENSION_ICON)
    expect(items.some((item) => item.route === 'NotRegistered')).toBe(false)
  })
})

describe('extension icon resolution', () => {
  it('maps the built-in Lucide whitelist names', () => {
    const names = [
      'clipboard-list',
      'package',
      'file-text',
      'shopping-cart',
      'receipt',
      'wallet',
      'building-2',
      'layers',
    ]
    for (const name of names) {
      expect(EXTENSION_ICON_MAP[name]).toBeTruthy()
      expect(resolveExtensionIconName(name)).toBe(name)
      expect(resolveExtensionIcon(name)).toBe(EXTENSION_ICON_MAP[name])
    }
    expect(resolveExtensionIconName(' Package ')).toBe('package')
  })

  it('falls back to the default Lucide icon for unknown or missing names', () => {
    expect(DEFAULT_EXTENSION_ICON).toBe(
      EXTENSION_ICON_MAP[DEFAULT_EXTENSION_ICON_NAME],
    )
    for (const icon of ['unknown-icon', '', '   ', undefined, null, 42]) {
      expect(resolveExtensionIconName(icon)).toBe(DEFAULT_EXTENSION_ICON_NAME)
      expect(resolveExtensionIcon(icon)).toBe(DEFAULT_EXTENSION_ICON)
    }
  })

  it('keeps a component passed directly by an extension unchanged', () => {
    const CustomIcon = { name: 'CustomIcon', template: '<svg />' }
    expect(resolveExtensionIcon(CustomIcon)).toBe(CustomIcon)
    const FunctionalIcon = () => null
    expect(resolveExtensionIcon(FunctionalIcon)).toBe(FunctionalIcon)
  })

  it('resolves string icons on extension navigation entries', async () => {
    window.crm_extensions = {
      routes: [
        {
          name: 'WekonaProducts',
          path: '/wekona-crm/products',
          embedUrl: '/wekona-crm/products?embed=1',
        },
      ],
      navigation: [
        { label: '产品与价格', route: 'WekonaProducts', icon: 'package' },
      ],
    }
    vi.resetModules()
    const nav = await import('@/utils/navigation')
    const items = nav.getNavigationItems()
    const product = items.find((item) => item.route === 'WekonaProducts')
    expect(product?.icon).toBe(nav.EXTENSION_ICON_MAP.package)
  })
})

describe('extension embedUrl', () => {
  it('accepts same-origin relative paths', () => {
    expect(isSameOriginEmbedUrl('/wekona-crm/visits')).toBe(true)
    expect(isSameOriginEmbedUrl('/wekona-crm/visits?embed=1#top')).toBe(true)
    expect(isSameOriginEmbedUrl('  /wekona-crm/products  ')).toBe(true)
  })

  it('rejects external URLs, protocol-relative URLs and unsafe schemes', () => {
    for (const value of [
      'https://evil.example/x',
      'http://evil.example/x',
      '//evil.example/x',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '/\\evil.example/x',
      '/bad\npath',
      '',
      '   ',
      null,
      undefined,
      42,
    ]) {
      expect(isSameOriginEmbedUrl(value)).toBe(false)
    }
  })

  it('renders a safe embedUrl inside the CRM shell instead of redirecting', () => {
    const route = buildExtensionRoute({
      name: 'WekonaVisits',
      path: '/wekona-crm/visits',
      url: '/wekona-crm/visits',
      embedUrl: '/wekona-crm/visits?embed=1',
      meta: { title: 'Visits' },
    })
    expect(route.meta).toMatchObject({
      viewKey: 'WekonaVisits',
      embedUrl: '/wekona-crm/visits?embed=1',
      title: 'Visits',
    })
    expect(route.beforeEnter).toBeUndefined()
    expect(route.component?.name).toBe('CRMEmbedView')
  })

  it('rejects an unsafe embedUrl and keeps existing url/component behavior', () => {
    const redirectRoute = buildExtensionRoute({
      name: 'UnsafeRedirect',
      path: '/unsafe-redirect',
      url: '/fallback',
      embedUrl: 'https://evil.example/x',
    })
    expect(redirectRoute.meta).toBeUndefined()
    expect(redirectRoute.beforeEnter).toBeTypeOf('function')

    const CustomComponent = { name: 'CustomComponent' }
    const componentRoute = buildExtensionRoute({
      name: 'UnsafeComponent',
      path: '/unsafe-component',
      embedUrl: 'javascript:alert(1)',
      component: CustomComponent,
    })
    expect(componentRoute.meta).toEqual({ viewKey: 'UnsafeComponent' })
    expect(componentRoute.component).toBe(CustomComponent)
    expect(componentRoute.beforeEnter).toBeUndefined()
  })

  it('registers an extension route with embedUrl from window.crm_extensions', async () => {
    window.crm_extensions = {
      routes: [
        {
          name: 'WekonaOrders',
          path: '/wekona-crm/orders',
          embedUrl: '/wekona-crm/orders?embed=1',
        },
      ],
      navigation: [{ label: '销售订单', route: 'WekonaOrders' }],
    }
    vi.resetModules()
    const { default: router } = await import('@/router')
    const route = router
      .getRoutes()
      .find((candidate) => candidate.name === 'WekonaOrders')
    expect(route?.path).toBe('/wekona-crm/orders/:embedRest(.*)*')
    expect(route?.meta?.embedUrl).toBe('/wekona-crm/orders?embed=1')
    expect(route?.components?.default?.name ?? route?.component?.name).toBe(
      'CRMEmbedView',
    )
    expect(window[EMBED_BRIDGE_FLAG]).toBe(1)

    // Exact menu path and embedded sub-routes keep the same route record so
    // the sidebar highlight stays on WekonaOrders.
    expect(router.resolve('/wekona-crm/orders').name).toBe('WekonaOrders')
    const nested = router.resolve('/wekona-crm/orders/abc?tab=items')
    expect(nested.name).toBe('WekonaOrders')
    expect(nested.params.embedRest).toEqual(['abc'])
    expect(nested.query.tab).toBe('items')
  })

  it('matches embedded sub-routes on their owning extension route instead of the fallback', async () => {
    window.crm_extensions = {
      routes: [
        {
          name: 'WekonaCustomers',
          path: '/wekona-crm/customers',
          embedUrl: '/wekona-crm/customers?embed=1',
        },
        {
          name: 'WekonaQuotations',
          path: '/wekona-crm/quotations',
          embedUrl: '/wekona-crm/quotations?embed=1',
        },
      ],
      navigation: [{ label: '客户 360', route: 'WekonaCustomers' }],
    }
    vi.resetModules()
    const { default: router } = await import('@/router')
    expect(router.resolve('/wekona-crm/customers/abc').name).toBe(
      'WekonaCustomers',
    )
    expect(router.resolve('/wekona-crm/quotations').name).toBe(
      'WekonaQuotations',
    )
    // Inner pages without a sidebar entry still render in the embedded canvas.
    const fallback = router.resolve('/wekona-crm/settings')
    expect(fallback.name).toBe('WekonaEmbedFallback')
    expect(fallback.meta.embedUrl).toBe('')
  })
})

describe('embed bridge protocol', () => {
  const origin = 'http://localhost:8000'

  it('builds canonical iframe src from outer route and force-enables embed=1', () => {
    expect(
      buildEmbedSrcForRoute(
        { fullPath: '/wekona-crm/customers/abc?tab=deals&embed=0' },
        '/wekona-crm/customers?embed=1',
        origin,
      ),
    ).toBe('/wekona-crm/customers/abc?tab=deals&embed=1')
    expect(
      buildEmbedSrcForRoute(
        { fullPath: '/not-wekona/abc' },
        '/wekona-crm/x?embed=1',
        origin,
      ),
    ).toBe('/wekona-crm/x?embed=1')
  })

  it('normalizes same-origin extension route messages and rejects unsafe input', () => {
    expect(
      normalizeEmbedRouteUrl('/wekona-crm/customers/abc?embed=1', origin),
    ).toBe('/wekona-crm/customers/abc?embed=1')
    for (const value of [
      'https://evil.example/wekona-crm/customers',
      '//evil.example/wekona-crm/customers',
      '/evil/wekona-crm',
      '/other-app/customers',
      '',
      null,
      42,
    ]) {
      expect(normalizeEmbedRouteUrl(value, origin)).toBe('')
    }
    const location = routerLocationFromEmbedUrl(
      '/wekona-crm/customers/abc?embed=1&tab=deals&tab=notes',
      origin,
    )
    expect(location.path).toBe('/wekona-crm/customers/abc')
    expect(location.query).toEqual({ tab: ['deals', 'notes'] })
    expect(location.canonical).toBe(
      '/wekona-crm/customers/abc?tab=deals&tab=notes',
    )
  })

  it('parses route and outer CRM navigation messages', () => {
    expect(
      parseEmbedMessage(
        {
          type: EMBED_MESSAGE.ROUTE,
          url: '/wekona-crm/quotations?customer_id=C1&embed=1',
          mode: 'push',
        },
        origin,
      ),
    ).toMatchObject({
      type: EMBED_MESSAGE.ROUTE,
      path: '/wekona-crm/quotations',
      query: { customer_id: 'C1' },
      mode: 'push',
    })
    expect(
      parseEmbedMessage(
        { type: EMBED_MESSAGE.NAVIGATE, path: '/organizations/Acme%20Corp' },
        origin,
      ),
    ).toEqual({
      type: EMBED_MESSAGE.NAVIGATE,
      path: '/organizations/Acme%20Corp',
    })
    expect(parseEmbedMessage({ type: 'unknown' }, origin)).toBeNull()
    expect(
      parseEmbedMessage(
        { type: EMBED_MESSAGE.NAVIGATE, path: '/wekona-crm/x' },
        origin,
      ),
    ).toBeNull()
    expect(
      parseEmbedMessage(
        { type: EMBED_MESSAGE.NAVIGATE, path: '//evil.example' },
        origin,
      ),
    ).toBeNull()
    expect(normalizeCrmNavigatePath('/organizations/Acme', origin)).toBe(
      '/organizations/Acme',
    )
  })
})
