import { fromAllDayDueDate, toAllDayDueDate } from '@/utils/task'
import { buildReferenceRedirectAction } from '@/utils/referenceRoute'

export class CRMTask {
  onRender() {
    this.setDueDateType()

    const action = buildReferenceRedirectAction(this.doc, this.router)
    if (action) {
      this.actions = [action]
    }
  }

  all_day() {
    this.doc.due_date = this.doc.all_day
      ? toAllDayDueDate(this.doc.due_date)
      : fromAllDayDueDate(this.doc.due_date)
    this.setDueDateType()
  }

  setDueDateType() {
    this.setFieldProperty(
      'due_date',
      'fieldtype',
      this.doc.all_day ? 'Date' : 'Datetime',
    )
  }
}
