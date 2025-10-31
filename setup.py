from setuptools import setup, find_packages

# 所有参数后都加逗号，避免 Python 解析错误
setup(
    name="erpnext_oob",
    version="15.0.44",
    description="ERPNext Out of Box 开箱即用插件",
    author="yuzelin",
    author_email="yuxinyong@163.com",
    packages=find_packages(include=["erpnext_oob", "erpnext_oob.*"]),
    install_requires=[
        "frappe>=15.0.0,<16.0.0",
        "erpnext>=15.0.0,<16.0.0",  # 列表内最后一项也加逗号，避免后续新增漏加
    ],
    include_package_data=True,  # 加逗号
    zip_safe=False,  # 关键：这行必须加逗号（它在 entry_points 前面）
    entry_points={
        "frappe.app": [
            "erpnext_oob = erpnext_oob",  # 列表内最后一项加逗号
        ]
    },  # 若后续新增参数，这里也要加逗号
)