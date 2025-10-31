# -*- coding: utf-8 -*-
from __future__ import unicode_literals
import os
import importlib

# 全局变量：保留版本号和补丁加载状态
patches_loaded = False
__version__ = '15.0.44'


def console(*data):
    """实时推送数据到前端控制台"""
    import frappe
    frappe.publish_realtime("out_to_console", data, user=frappe.session.user)


def load_monkey_patches():
    """加载其他应用的猴子补丁"""
    global patches_loaded
    import frappe
    import traceback

    if (
        patches_loaded
        or not getattr(frappe, "conf", None)
        or not "erpnext_oob" in frappe.get_installed_apps()
    ):
        return

    for app in frappe.get_installed_apps():
        if app in ['frappe', 'erpnext']:
            continue
        try:
            folder = frappe.get_app_path(app, "monkey_patches")
            if os.path.exists(folder):
                for module_name in os.listdir(folder):
                    if not module_name.endswith(".py") or module_name == "__init__.py":
                        continue
                    importlib.import_module(f"{app}.monkey_patches.{module_name[:-3]}")
        except:
            traceback_log = frappe.get_traceback(with_context=True)
            frappe.log_error(f"Failed load app {app} monkey patches", traceback_log)            
            frappe.log(f'{app} load failed in erpnext_oob, check whether you removed the app')        

    patches_loaded = True


# -------------------------- 关键修复：提前保存原生 connect 方法 --------------------------
import frappe
# 1. 在替换前，先保存原生的 frappe.connect 到变量（这是未被修改的原始方法）
original_frappe_connect = frappe.connect

# 2. 自定义 connect 函数：调用原生方法，而非动态获取
def custom_connect(*args, **kwargs):
    # 直接调用提前保存的原生方法，避免递归
    out = original_frappe_connect(*args, **kwargs)

    # 原有逻辑不变
    if frappe.conf.auto_commit_on_many_writes:
        frappe.db.auto_commit_on_many_writes = 1

    load_monkey_patches()
    return out

# 3. 最后替换 frappe.connect 为自定义函数（此时原生方法已保存）
frappe.connect = custom_connect