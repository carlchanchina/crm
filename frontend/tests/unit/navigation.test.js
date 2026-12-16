import { afterEach, describe, expect, it, vi } from 'vitest'

import { getNavigationItems, navigationItems } from '@/utils/navigation'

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
    const { getNavigationItems: getItemsWithExtensions } = await import(
      '@/utils/navigation'
    )

    const route = router
      .getRoutes()
      .find((candidate) => candidate.name === 'WekonaVisits')
    expect(route?.path).toBe('/wekona-crm/visits')

    const items = getItemsWithExtensions()
    const visit = items.find((item) => item.route === 'WekonaVisits')
    expect(visit?.label).toBe('拜访记录')
    expect(visit?.keywords).toBe('visit visits call 拜访')
    expect(items.some((item) => item.route === 'NotRegistered')).toBe(false)
  })
})
