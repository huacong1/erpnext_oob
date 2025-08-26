frappe.ui.form.ControlTable = class ControlTable extends frappe.ui.form.ControlTable {
	make() {
		super.make();
		this.$wrapper.off('paste', ':text');
		this.$wrapper.on('paste', ':text', async e => {
			const { grid, frm, df } = this;
			const { grid_pagination, grid_rows, doctype } = grid;
			const table_field = df.fieldname;
			const row_docname = $(e.target).closest('.grid-row').data('name');
			const in_grid_form = $(e.target).closest('.form-in-grid').length;
			const table_field_event_handler = frm.events[`${table_field}_batch_copy`];
			const pasted_data = frappe.utils.get_clipboard_data(e);

			if (!pasted_data || in_grid_form) return;

			let data = frappe.utils.csv_to_array(pasted_data, '\t');
			if (data.length === 1 && data[0].length === 1) return;

			let fieldnames = [];
			let fieldnamesOverride = {};

			if (frm.events && frm.events[`get_${table_field}_fields_from_mapping_table`]) {
				try {
					fieldnamesOverride = await this.get_fields_from_mapping_table(table_field);
				} catch (error) {
					console.error("Error getting item fields:", error);
				}
			}

			if (this.get_field(data[0][0], fieldnamesOverride)) {
				fieldnames = data.shift().map(column => this.get_field(column, fieldnamesOverride));
			} else {
				const visible_columns = grid.visible_columns;
				let target_column_matched = false;
				visible_columns.forEach(column => {
					if (target_column_matched || column[0].fieldname === $(e.target).data('fieldname')) {
						fieldnames.push(column[0].fieldname);
						target_column_matched = true;
					}
				});
			}

			const start_row_idx = locals[doctype][row_docname].idx;
			const processed_rows = [];

			data.forEach(row => {
				const is_blank_row = !row.filter(Boolean).length;
				if (is_blank_row) return;

				const child_row = {};
				row.forEach((value, data_index) => {
					const fieldname = fieldnames[data_index];
					if (!fieldname) return;

					// Normalize value based on field type
					if (value) {
						const fieldtype = frappe.meta.get_field(doctype, fieldname)?.fieldtype;
						if (fieldtype) {
							if (fieldtype === 'Text Editor') {
								value = value.replace(/[\n\r]/g, '<br>');
							} else if (['Float', 'Currency'].includes(fieldtype)) {
								value = parseFloat(value);
							} else if (fieldtype === 'Int') {
								value = parseInt(value);
							}
						}
					}
					child_row[fieldname] = value;
				});
				processed_rows.push(child_row);
			});

			if (table_field_event_handler) {
				table_field_event_handler(frm, processed_rows, start_row_idx);
			} else {
				let row_idx = start_row_idx;
				processed_rows.forEach((row, i) => {
					setTimeout(() => {
						if (row_idx > frm.doc[table_field].length) {
							grid.add_new_row();
						}

						if (row_idx > 1 && (row_idx - 1) % grid_pagination.page_length === 0) {
							grid_pagination.go_to_page(grid_pagination.page_index + 1);
						}

						const row_name = grid_rows[row_idx - 1].doc.name;
						for (const fieldname in row) {
							frappe.model.set_value(doctype, row_name, fieldname, row[fieldname]);
						}

						row_idx++;

						if (processed_rows.length >= 10) {
							frappe.show_progress(__('Processing'), i + 1, processed_rows.length, null, true);
						}
					}, 0);
				});
			}

			return false; // Prevent the default handler from running.
		});
	}

	get_field(searchTerm, fieldnamesOverride) {
		// 基于excel列标题按字段名，标签，翻译后的标签匹配系统字段
		// 优先取用户在字段对照表定义的匹配关系

		if (fieldnamesOverride && fieldnamesOverride.hasOwnProperty(searchTerm)) {
			return fieldnamesOverride[searchTerm];
		}

		searchTerm = searchTerm.toLowerCase();
		//剔除非数据库字段，避免段、栏标签与实际字段相同时误匹配;
		const fields_map = Object.fromEntries(
			Object.entries(this.grid.fields_map).filter(([fieldname, field]) => {
				const non_value_fieldtypes = ['Section Break', 'Column Break', 'HTML', 'Button'];
				return !non_value_fieldtypes.includes(field.fieldtype);
			})
		);		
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