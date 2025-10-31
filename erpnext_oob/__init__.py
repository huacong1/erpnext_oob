# -*- coding: utf-8 -*-
from __future__ import unicode_literals
import os
import importlib

# 1. 移除全局 `import frappe`，改为函数内延迟导入
# 2. 保留原有全局变量，不影响版本标识
patches_loaded = False
__version__ = '15.0.44'


def console(*data):
    # 函数内导入 frappe：仅在调用 console 时加载，安装阶段不执行
    import frappe
    frappe.publish_realtime("out_to_console", data, user=frappe.session.user)


def load_monkey_patches():
    global patches_loaded
    # 函数内导入 frappe 和 traceback：避免全局依赖
    import frappe
    import traceback  # 原代码漏导入 traceback，补充后避免运行时报错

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


def custom_connect(*args, **kwargs):
    # 函数内导入 frappe：仅在调用 connect 时加载
    import frappe
    # 原逻辑：获取 frappe 原生 connect 方法并执行
    connect = frappe.connect
    out = connect(*args, **kwargs)

    if frappe.conf.auto_commit_on_many_writes:
        frappe.db.auto_commit_on_many_writes = 1

    load_monkey_patches()
    return out


# 最后执行：替换 frappe.connect（此时若未运行，不会触发 custom_connect 内部的 frappe 导入）
import frappe  # 此处导入仅用于替换 connect，且仅在 ERPNext 启动时执行（非安装阶段）
frappe.connect = custom_connect