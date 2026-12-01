// Routes that actually exist in the CRM front-end. A reference type that is
// missing here (e.g. 'CRM Organization' used to fall through to 'Lead') must
// not be guessed: the note/task then simply offers no "Open" action.
export const REFERENCE_ROUTES = {
  'CRM Deal': { name: 'Deal', param: 'dealId' },
  'CRM Lead': { name: 'Lead', param: 'leadId' },
  'CRM Organization': { name: 'Organization', param: 'organizationId' },
  'CRM Contact': { name: 'Contact', param: 'contactId' },
  Contact: { name: 'Contact', param: 'contactId' },
}

export function getReferenceRoute(doctype, docname) {
  if (!doctype || !docname) return null
  const route = REFERENCE_ROUTES[doctype]
  if (!route) return null
  return {
    name: route.name,
    params: { [route.param]: docname },
  }
}

export function buildReferenceRedirectAction(doc, router) {
  if (!getReferenceRoute(doc?.reference_doctype, doc?.reference_docname)) {
    return null
  }

  const label = doc.reference_doctype.replace(/^CRM /, '')
  return {
    name: 'Redirect Action',
    label: __('Open {0}', [__(label)]),
    onClick: (close) => {
      const target = getReferenceRoute(
        doc?.reference_doctype,
        doc?.reference_docname,
      )
      if (!target) return
      router.push(target)
      close?.()
    },
  }
}
