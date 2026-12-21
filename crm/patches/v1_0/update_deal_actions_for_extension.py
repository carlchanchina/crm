import frappe

from crm.fcrm.doctype.erpnext_crm_settings.erpnext_crm_settings import get_crm_form_script


def execute():
	"""Refresh the standard CRM Deal form script so extension-owned actions apply.

	Existing sites keep the Form Script document from install time; updating
	only get_crm_form_script() would leave them on the legacy ERPNext action.
	"""
	try:
		if frappe.db.exists("CRM Form Script", "Create Quotation from CRM Deal"):
			frappe.db.set_value(
				"CRM Form Script",
				"Create Quotation from CRM Deal",
				"script",
				get_crm_form_script(),
				update_modified=False,
			)
	except Exception:
		frappe.log_error(frappe.get_traceback(), "Error while updating CRM Deal form script")
