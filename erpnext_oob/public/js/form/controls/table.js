frappe.ui.form.ControlTable = class ControlTable extends frappe.ui.form.ControlTable {
	make() {
		super.make();
		this.$wrapper.off('paste', ':text');
		this.$wrapper.on('paste', ':text', async e => {
			const table_field = this.df.fieldname;
			const table_field_event_handler = this.frm.events[table_field+"_batch_copy"];
			const grid = this.grid;
			const grid_pagination = grid.grid_pagination;
			const grid_rows = grid.grid_rows;
			const doctype = grid.doctype;
			const row_docname = $(e.target).closest('.grid-row').data('name');
			const in_grid_form = $(e.target).closest('.form-in-grid').length;
			let pasted_data = frappe.utils.get_clipboard_data(e);

			if (!pasted_data || in_grid_form) return;

			let data = frappe.utils.csv_to_array(pasted_data, '\t');

			if (data.length === 1 && data[0].length === 1) return;

			let fieldnames = [];
			let fieldnamesOverride = {}
			// 表单js代码中添加一个名为get_{子表字段名}_fields_from_mapping_table空方法，取后台Excel列标题与子表字段对照表数据
			// 例如 get_items_fields_from_mapping_table(frm){},
            if (this.frm.events && this.frm.events["get_"+table_field+"_fields_from_mapping_table"]){
                try {
                    fieldnamesOverride = await this.get_fields_from_mapping_table(table_field);
                } catch (error) {
                    console.error("Error getting item fields:", error);
                }
            }
			// for raw data with column header
			if (this.get_field(data[0][0])) {								
				data[0].forEach(column => {
					fieldnames.push(this.get_field(column, fieldnamesOverride));					
				});			
				data.shift();
			} else {
				// no column header, map to the existing visible columns
				const visible_columns = grid.visible_columns;
				let target_column_matched = false;
				visible_columns.forEach(column => {
					// consider all columns after the target column.
					if (target_column_matched || column[0].fieldname === $(e.target).data('fieldname')) {
						fieldnames.push(column[0].fieldname);
						target_column_matched = true;
					}
				});
			}

			let row_idx = locals[doctype][row_docname].idx;
			let start_row_idx = row_idx
			let data_length = data.length;

			if (!table_field_event_handler){
				data.forEach((row, i) => {
					setTimeout(() => {
						let blank_row = !row.filter(Boolean).length;
						if (!blank_row) {
							if (row_idx > this.frm.doc[table_field].length) {
								this.grid.add_new_row();
							}

							if (row_idx > 1 && (row_idx - 1) % grid_pagination.page_length === 0) {
								grid_pagination.go_to_page(grid_pagination.page_index + 1);
							}

							const row_name = grid_rows[row_idx - 1].doc.name;
							row.forEach((value, data_index) => {
								const fieldname = fieldnames[data_index];
								if (fieldname) {
									//fisher 保存文本编辑器字段的回车换行
									if (value) {
										const fieldtype = frappe.meta.get_field(doctype,fieldname).fieldtype;
										if (fieldtype){
											if (fieldtype ==='Text Editor') {
												value = value.replace(/[\n\r]/g,'<br>');
											} else if (['Float', 'Currency'].includes(fieldtype)) {
												value = parseFloat(value);
											} else if (fieldtype ==='Int') {
												value = parseInt(value);
											}
										}									
									};
									frappe.model.set_value(doctype, row_name, fieldname, value);
								}
							});
							row_idx++;
						}
						//fisher 移到外面来，复制的最后空行不会导致进度条走不完
						if (data_length >= 10) {
							let progress = i + 1;
							frappe.show_progress(__('Processing'), progress, data_length, null, true);
						}
					}, 0);
				});
				return false; // Prevent the default handler from running.
			} else {
				let child_rows = []
				data.forEach((row, i) => {
					let child_row = {};				
					let blank_row = !row.filter(Boolean).length;
					if (!blank_row) {
						if (row_idx > this.frm.doc[table_field].length) {
							this.grid.add_new_row();
						}

						if (row_idx > 1 && (row_idx - 1) % grid_pagination.page_length === 0) {
							grid_pagination.go_to_page(grid_pagination.page_index + 1);
						}

						const row_name = grid_rows[row_idx - 1].doc.name;
						row.forEach((value, data_index) => {
							const fieldname = fieldnames[data_index];
							if (fieldname) {
								//fisher 保存文本编辑器字段的回车换行
								if (value) {
									const fieldtype = frappe.meta.get_field(doctype, fieldname)?.fieldtype;
									if (fieldtype){
										if (fieldtype ==='Text Editor') {
											value = value.replace(/[\n\r]/g,'<br>');
										} else if (['Float', 'Currency'].includes(fieldtype)) {
											value = parseFloat(value);
										} else if (fieldtype ==='Int') {
											value = parseInt(value);
										}
									}									
								};
								child_row[fieldname] = value;
							}
						});
						child_rows.push(child_row);
						row_idx++;
					}					
				});
				table_field_event_handler(this.frm, child_rows, start_row_idx);
				return false; // Prevent the default handler from running.
			}
		});
	}

	get_field(searchTerm, fieldnamesOverride) {
		// 基于excel列标题按字段名，标签，翻译后的标签匹配系统字段
		// 优先取用户在字段对照表定义的匹配关系

		if (fieldnamesOverride && fieldnamesOverride.hasOwnProperty(searchTerm)) {
			return fieldnamesOverride[searchTerm];
		}

		searchTerm = searchTerm.toLowerCase();
		const fields_map = this.grid.fields_map;
		if (fields_map.hasOwnProperty(searchTerm)) {
			return searchTerm;
		}
	
		for (const fieldname in fields_map) {
			if (fields_map.hasOwnProperty(fieldname)) {
				const field = fields_map[fieldname];
				if ((field.label || "").toLowerCase() === searchTerm ||
					(__(field.label, null, field.parent) || "").toLowerCase() === searchTerm
				) {
					return fieldname; // Return the fieldname if label matches
				}
			}
		}

		// If no match is found by either fieldname or label
		return null;
	}

	async get_fields_from_mapping_table(table_field) { // Make it async
		const field_map_dict = {};
		try {
		  const r = await frappe.call({ // Use await for asynchronous call
			method: "frappe.client.get_list",
			args: {
			  doctype: "Field Map",
			  filters: {
				"reference_doctype": this.frm.doctype,
				"child_field": table_field
			  },
			  fields: ["`tabField Map Item`.excel_column", "`tabField Map Item`.field_name"],
			  limit_page_length: 9999,	// 默认20条太少了
			  as_dict: 0
			}
		  });
  
		  if (!r.exc && r.message && r.message.length){
			const field_map = r.message;
			
			// Create a dictionary for faster lookup
			field_map.forEach(mapping => {
			 if (Array.isArray(mapping) && mapping.length === 2) {
			  field_map_dict[mapping[0]] = mapping[1];
			 }
			});
		  }
		} catch (error) {
		  console.error("Error fetching item fields:", error);
		}
		return field_map_dict;
	  }
};