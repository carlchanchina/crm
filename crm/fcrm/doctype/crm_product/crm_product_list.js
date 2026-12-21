frappe.listview_settings["CRM Product"] = {
  onload(listview) {
    listview.page.set_primary_action(__("Add CRM Product"), async () => {
      const [enabled, result] = await Promise.all([
        frappe.db.get_single_value("ERPNext CRM Settings", "enabled"),
        frappe.call({
          method:
            "crm.fcrm.doctype.crm_product.crm_product.products_owned_by_crm",
        }),
      ]);
      if (enabled && !result?.message) {
        frappe.show_alert({
          message: __("Create products as Items in ERPNext"),
          indicator: "blue",
        });
        frappe.set_route("Form", "Item", "new");
      } else {
        frappe.new_doc("CRM Product");
      }
    });
  },
};
