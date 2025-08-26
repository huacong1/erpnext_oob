from . import __version__ as app_version

app_name = "erpnext_oob"
app_title = "ERPNext Out Of Box"
app_publisher = "yuzelin"
app_description = "ERPNext Out of Box"
app_icon = "octicon octicon-file-directory"
app_color = "grey"
app_email = "yuxinyong@163.com"
app_license = "MIT"


app_include_js = ["erpnext_oob.bundle.js"]
page_js = {
	"permission-manager": "public/js/hooks/page/permission_manager.js",
    "dashboard-view": "public/js/hooks/page/dashboard.js",
    "print": "public/js/hooks/page/print.js"
}
doctype_js = {
    "Company":"public/js/company.js"
}

doctype_list_js = {
    "Stock Entry":"public/js/stock_entry.js"
}


# standard_queries = {
# 	"DocType": "erpnext_oob.localize.queries.doctype_role_report_query",
# 	"Role": "erpnext_oob.localize.queries.doctype_role_report_query",
# 	"Report": "erpnext_oob.localize.queries.doctype_role_report_query"
# }
override_whitelisted_methods = {
    "frappe.desk.form.utils.update_comment": "erpnext_oob.overrides.update_comment",
    "erpnext.accounts.doctype.pricing_rule.pricing_rule.apply_pricing_rule":"erpnext_oob.utils.new_apply_pricing_rule"
}


override_doctype_class = {
	"Communication": "erpnext_oob.overrides.CustomCommunication",
    "Data Import": "erpnext_oob.overrides.CustomDataImport"
}

permission_query_conditions = {
	"Customer": "erpnext_oob.permission_query.get_permission_query_conditions_customer",
    "Sales Order": "erpnext_oob.permission_query.get_permission_query_conditions_sales_order",
    "Delivery Note": "erpnext_oob.permission_query.get_permission_query_conditions_delivery_note",
    "Sales Invoice": "erpnext_oob.permission_query.get_permission_query_conditions_sales_invoice",
    "Quotation": "erpnext_oob.permission_query.get_permission_query_conditions_quotation",
    "Opportunity": "erpnext_oob.permission_query.get_permission_query_conditions_opportunity",
}
doc_events = {
    "Sales Person": {
 		"validate": "erpnext_oob.doc_events.sync_employee_user_permission"
	}
}

