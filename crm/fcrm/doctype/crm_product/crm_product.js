// Copyright (c) 2025, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.ui.form.on("CRM Product", {
  onload: function (frm) {
    if (!frm.is_new()) return;
    Promise.all([
      frappe.db.get_single_value("ERPNext CRM Settings", "enabled"),
      frappe.call({
        method:
          "crm.fcrm.doctype.crm_product.crm_product.products_owned_by_crm",
      }),
    ]).then(([enabled, result]) => {
      if (!enabled || result?.message) return;
      frappe.show_alert({
        message: __("Create products as Items in ERPNext"),
        indicator: "blue",
      });
      frappe.set_route("Form", "Item", "new");
    });
  },
  product_code: function (frm) {
    if (!frm.doc.product_name)
      frm.set_value("product_name", frm.doc.product_code);
  },
});
