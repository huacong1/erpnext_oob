frappe.provide("frappe.ui.form");

frappe.ui.form.ContactAddressQuickEntryForm = class ContactAddressQuickEntryForm extends frappe.ui.form.ContactAddressQuickEntryForm {
    get_variant_fields() {
        const variant_fields = super.get_variant_fields(); // Get the original fields
        // Find the "State" field and modify its label
        const stateField = variant_fields.find(field => field.fieldname === "state");
        if (stateField) {
            stateField.label = __("Province");
        }
        return variant_fields;
    }
};