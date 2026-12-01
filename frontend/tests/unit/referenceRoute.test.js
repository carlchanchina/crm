import {
  REFERENCE_ROUTES,
  buildReferenceRedirectAction,
  getReferenceRoute,
} from '@/utils/referenceRoute'
import { FCRMNote } from '@/doctypes/fcrm_note/form'

vi.mock('@/utils/task', () => ({
  toAllDayDueDate: vi.fn((d) => `${d}-all-day`),
  fromAllDayDueDate: vi.fn((d) => `${d}-timed`),
}))

import { CRMTask } from '@/doctypes/crm_task/form'

describe('referenceRoute', () => {
  it('resolves known CRM reference doctypes to their detail routes', () => {
    expect(getReferenceRoute('CRM Deal', 'DEAL-0001')).toEqual({
      name: 'Deal',
      params: { dealId: 'DEAL-0001' },
    })
    expect(getReferenceRoute('CRM Lead', 'LEAD-0001')).toEqual({
      name: 'Lead',
      params: { leadId: 'LEAD-0001' },
    })
    expect(getReferenceRoute('CRM Organization', 'ORG-0001')).toEqual({
      name: 'Organization',
      params: { organizationId: 'ORG-0001' },
    })
    expect(getReferenceRoute('CRM Contact', 'CONT-0001')).toEqual({
      name: 'Contact',
      params: { contactId: 'CONT-0001' },
    })
    expect(getReferenceRoute('Contact', 'CONT-0002')).toEqual({
      name: 'Contact',
      params: { contactId: 'CONT-0002' },
    })
  })

  it('returns null for missing or unsupported reference doctypes', () => {
    expect(getReferenceRoute('', 'ORG-0001')).toBeNull()
    expect(getReferenceRoute('CRM Organization', '')).toBeNull()
    expect(getReferenceRoute('Sales Order', 'SO-0001')).toBeNull()
    expect(REFERENCE_ROUTES['Sales Order']).toBeUndefined()
  })

  it('builds a redirect action that pushes the resolved route and closes', () => {
    const router = { push: vi.fn() }
    const close = vi.fn()
    const doc = {
      reference_doctype: 'CRM Organization',
      reference_docname: 'ORG-0001',
    }

    const action = buildReferenceRedirectAction(doc, router)
    expect(action).not.toBeNull()
    expect(action.name).toBe('Redirect Action')
    expect(action.label).toBe('Open Organization')

    action.onClick(close)
    expect(router.push).toHaveBeenCalledWith({
      name: 'Organization',
      params: { organizationId: 'ORG-0001' },
    })
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('returns null action for unsupported or incomplete references', () => {
    const router = { push: vi.fn() }
    expect(
      buildReferenceRedirectAction(
        { reference_doctype: 'Quotation', reference_docname: 'QTN-001' },
        router,
      ),
    ).toBeNull()
    expect(
      buildReferenceRedirectAction(
        { reference_doctype: 'CRM Deal', reference_docname: '' },
        router,
      ),
    ).toBeNull()
  })

  it('wires CRMTask onRender to setDueDateType and redirect action together', () => {
    const task = new CRMTask()
    task.doc = {
      all_day: 1,
      due_date: '2026-12-01 09:00:00',
      reference_doctype: 'CRM Organization',
      reference_docname: 'ORG-0001',
    }
    task.router = { push: vi.fn() }
    task.setFieldProperty = vi.fn()

    task.onRender()
    expect(task.setFieldProperty).toHaveBeenCalledWith(
      'due_date',
      'fieldtype',
      'Date',
    )
    expect(task.actions).toHaveLength(1)
    expect(task.actions[0].label).toBe('Open Organization')

    task.all_day()
    expect(task.doc.due_date).toBe('2026-12-01 09:00:00-all-day')
  })

  it('still calls setDueDateType on CRMTask when reference is missing', () => {
    const task = new CRMTask()
    task.doc = { all_day: 0 }
    task.router = { push: vi.fn() }
    task.setFieldProperty = vi.fn()

    task.onRender()
    expect(task.setFieldProperty).toHaveBeenCalledWith(
      'due_date',
      'fieldtype',
      'Datetime',
    )
    expect(task.actions).toBeUndefined()
  })

  it('wires FCRMNote onRender via shared referenceRoute helper', () => {
    const note = new FCRMNote()
    note.doc = {
      reference_doctype: 'CRM Deal',
      reference_docname: 'DEAL-0009',
    }
    note.router = { push: vi.fn() }

    note.onRender()
    expect(note.actions).toHaveLength(1)
    note.actions[0].onClick()
    expect(note.router.push).toHaveBeenCalledWith({
      name: 'Deal',
      params: { dealId: 'DEAL-0009' },
    })
  })
})
