import { buildReferenceRedirectAction } from '@/utils/referenceRoute'

export class FCRMNote {
  onRender() {
    const action = buildReferenceRedirectAction(this.doc, this.router)
    if (action) {
      this.actions = [action]
    }
  }
}
