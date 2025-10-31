from setuptools import setup, find_packages

# 核心配置：适配 ERPNext v15，声明依赖和应用结构
setup(
    name="erpnext_oob",  # 应用名称（需与目录名一致）
    version="1.0.0",     # 版本号（可自定义）
    description="ERPNext Out Of Box 开箱即用插件（适配 v15）",
    author="yuzelin",    # 原作者（参考 Gitee 仓库）
    # 关键1：指定应用代码目录（erpnext_oob 子目录，包含 __init__.py）
    packages=find_packages(include=["erpnext_oob", "erpnext_oob.*"]),
    # 关键2：声明依赖 frappe（必须，解决 import frappe 报错）
    install_requires=[
        "frappe>=15.0.0,<16.0.0"  # 版本范围匹配 ERPNext v15
    ],
    # 关键3：包含静态文件（如翻译文件、模板等，避免功能缺失）
    include_package_data=True,
    # 标识为 ERPNext 应用（可选，便于 bench 识别）
    entry_points={
        "frappe.app": [
            "erpnext_oob = erpnext_oob"
        ]
    }
)