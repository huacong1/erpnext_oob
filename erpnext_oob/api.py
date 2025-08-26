import frappe
import json
from frappe.utils import cint
from frappe.utils.xlsxutils import build_xlsx_response
from erpnext_oob.monkey_patches.data import money_in_words_zh


@frappe.whitelist()
def money_in_words(number, main_currency = None, fraction_currency=None):
    return money_in_words_zh(number = number, main_currency = main_currency, fraction_currency = fraction_currency)

@frappe.whitelist()
def money_in_words_english(number):    
    from num2words import num2words

    return num2words(number)

@frappe.whitelist()
def export_excel(data, filename):
    data = json.loads(data)
    build_xlsx_response(data, filename)

def get_cached_value(key, settings='Out Of Box Settings'):
    def get_value():
        return cint(frappe.db.get_single_value(settings, key))

    return frappe.cache().get_value(key, get_value)