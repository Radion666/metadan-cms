// SQL Trainer — основная логика
(function() {
    // Глобальные переменные
    let db = null;
    let currentTables = [];
    let initPromise = null;

    const SQL = window.SQL;

    function initSQLite() {
        if (initPromise) return initPromise;
        initPromise = new Promise((resolve, reject) => {
            if (db) {
                resolve(db);
                return;
            }
            SQL().then(sqlModule => {
                db = new sqlModule.Database();
                db.run("PRAGMA foreign_keys = ON;");
                resolve(db);
            }).catch(reject);
        });
        return initPromise;
    }

    // Парсер DBML (упрощённый)
    function parseDBML(dbmlText) {
        const tables = [];
        const refs = [];
        const tableRegex = /Table\s+(\w+)\s*\{([^}]*)\}/gis;
        let match;
        while ((match = tableRegex.exec(dbmlText)) !== null) {
            const tableName = match[1];
            const body = match[2];
            const lines = body.split(/\r?\n/);
            const columns = [];
            for (let line of lines) {
                line = line.trim();
                if (line === "" || line.startsWith("//")) continue;
                const colMatch = line.match(/^(\w+)\s+(\w+(?:\(\d+\))?)\s*(.*)$/i);
                if (colMatch) {
                    let colName = colMatch[1];
                    let colType = colMatch[2].toLowerCase();
                    let opts = colMatch[3];
                    let isPrimaryKey = opts.includes("[primary key]");
                    let sqlType = "TEXT";
                    if (colType.startsWith("int")) sqlType = "INTEGER";
                    if (colType === "text") sqlType = "TEXT";
                    columns.push({
                        name: colName,
                        type: sqlType,
                        isPrimaryKey: isPrimaryKey
                    });
                }
            }
            if (columns.length) tables.push({ name: tableName, columns });
        }
        const refRegex = /Ref:\s*(\w+)\.(\w+)\s*>\s*(\w+)\.(\w+)/gi;
        let refMatch;
        while ((refMatch = refRegex.exec(dbmlText)) !== null) {
            refs.push({
                fromTable: refMatch[1],
                fromColumn: refMatch[2],
                toTable: refMatch[3],
                toColumn: refMatch[4]
            });
        }
        return { tables, refs };
    }

    async function applyDatabaseSchema(dbmlText) {
        await initSQLite();
        const { tables, refs } = parseDBML(dbmlText);
        if (!tables.length) throw new Error("No tables found in DBML");

        db.run("BEGIN TRANSACTION;");
        try {
            const existing = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';");
            if (existing.length && existing[0].values) {
                for (let row of existing[0].values) {
                    db.run(`DROP TABLE IF EXISTS "${row[0]}";`);
                }
            }
            for (const table of tables) {
                const colDefs = table.columns.map(col => {
                    let def = `"${col.name}" ${col.type}`;
                    if (col.isPrimaryKey) def += " PRIMARY KEY";
                    return def;
                });
                db.run(`CREATE TABLE "${table.name}" (${colDefs.join(", ")});`);
            }
            for (const ref of refs) {
                const fkName = `fk_${ref.fromTable}_${ref.fromColumn}`;
                const alterSQL = `ALTER TABLE "${ref.fromTable}" ADD CONSTRAINT "${fkName}" FOREIGN KEY ("${ref.fromColumn}") REFERENCES "${ref.toTable}"("${ref.toColumn}") ON DELETE SET NULL ON UPDATE CASCADE;`;
                try { db.run(alterSQL); } catch(e) { console.warn(e); }
            }
            db.run("COMMIT;");
            return { tables, refs };
        } catch (err) {
            db.run("ROLLBACK;");
            throw err;
        }
    }

    async function insertDemoData() {
        await initSQLite();
        try {
            db.run("DELETE FROM users;");
            db.run("DELETE FROM posts;");
            db.run("INSERT INTO users (id, username, role, age) VALUES (1, 'alex_admin', 'admin', 28);");
            db.run("INSERT INTO users (id, username, role, age) VALUES (2, 'maria_analyst', 'analyst', 34);");
            db.run("INSERT INTO users (id, username, role, age) VALUES (3, 'dev_ivan', 'developer', 25);");
            db.run("INSERT INTO posts (id, title, body, user_id, status) VALUES (1, 'SQL performance', 'Talk about indexes', 1, 'published');");
            db.run("INSERT INTO posts (id, title, body, user_id, status) VALUES (2, 'Data modeling', 'DBML is awesome', 2, 'draft');");
            db.run("INSERT INTO posts (id, title, body, user_id, status) VALUES (3, 'Learning SQL', 'Practice daily', 1, 'published');");
            db.run("INSERT INTO posts (id, title, body, user_id, status) VALUES (4, 'Vacation plans', 'Off next week', 3, 'private');");
        } catch(e) {
            throw new Error("Tables not ready for demo data, apply schema first.");
        }
    }

    // Рендер редактируемых таблиц
    async function renderDataEditors() {
        const container = document.getElementById("dataTablesContainer");
        if (!db) {
            container.innerHTML = "<div class='text-red-400 p-4'>⚠️ Database not ready, apply schema first.</div>";
            return;
        }
        const res = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;");
        if (!res.length || !res[0].values.length) {
            container.innerHTML = "<div class='text-gray-400 p-4 text-center'>📭 No tables yet. Define structure and click Apply Schema.</div>";
            return;
        }
        const tableNames = res[0].values.map(row => row[0]);
        let html = "";
        for (const tblName of tableNames) {
            const pragma = db.exec(`PRAGMA table_info("${tblName}");`);
            if (!pragma.length) continue;
            const columns = pragma[0].values.map(col => ({ name: col[1], type: col[2] }));
            let rows = [];
            try {
                const dataRes = db.exec(`SELECT * FROM "${tblName}" LIMIT 200;`);
                if (dataRes.length && dataRes[0].values) rows = dataRes[0].values;
            } catch(e) {}
            html += `
                <div class="table-card" id="table_editor_${tblName}">
                    <div class="flex justify-between items-center mb-2">
                        <div class="table-title">📌 ${tblName}</div>
                        <div class="flex gap-2">
                            <button class="btn-sql secondary small" onclick="window.addRowToTable('${tblName}')">➕ Add row</button>
                            <button class="btn-sql small" style="background:#10b981;" onclick="window.saveTableData('${tblName}')">💾 Save table</button>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="data-table" id="grid_${tblName}">
                            <thead><tr><th style="width:30px">🗑️</th>${columns.map(c => `<th>${c.name}<span class="font-normal text-gray-400"> (${c.type})</span></th>`).join('')}</tr></thead>
                            <tbody id="tbody_${tblName}">
                                ${generateTableRows(tblName, columns, rows)}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }
        container.innerHTML = html;
    }

    function generateTableRows(tableName, columns, rows) {
        if (!rows.length) {
            return `<tr><td><button class="btn-sql secondary small" onclick="window.addRowToTable('${tableName}')" style="padding:2px 8px;">+</button></td>${columns.map(() => '<td><input placeholder="NULL" class="edit-input"></td>').join('')}</tr>`;
        }
        let html = "";
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            html += `<tr data-rowidx="${i}">
                <td><button class="btn-sql secondary small" onclick="window.deleteTableRow('${tableName}', ${i})" style="background:#ef4444;">✖</button></td>
                ${columns.map((col, idx) => `<td><input class="edit-input" data-col="${idx}" value="${escapeHtml(String(row[idx] === null ? '' : row[idx]))}"></td>`).join('')}
            </tr>`;
        }
        return html;
    }

    function escapeHtml(str) {
        return str.replace(/[&<>]/g, function(m) {
            if(m === '&') return '&amp;';
            if(m === '<') return '&lt;';
            if(m === '>') return '&gt;';
            return m;
        });
    }

    // Глобальные функции для таблиц
    window.addRowToTable = function(tableName) {
        const tbody = document.getElementById(`tbody_${tableName}`);
        if (!tbody) return;
        const pragma = db.exec(`PRAGMA table_info("${tableName}");`);
        if (!pragma.length) return;
        const columns = pragma[0].values.map(c => c[1]);
        const newRow = document.createElement('tr');
        newRow.innerHTML = `<td><button class="btn-sql secondary small" onclick="window.deleteTableRow('${tableName}', -1)" style="background:#ef4444;">✖</button></td>
                            ${columns.map(() => '<td><input class="edit-input" placeholder="NULL"></td>').join('')}`;
        tbody.appendChild(newRow);
    };

    window.deleteTableRow = function(tableName, rowIndex) {
        const tbody = document.getElementById(`tbody_${tableName}`);
        if (!tbody) return;
        const rows = tbody.querySelectorAll('tr');
        if (rowIndex === -1) {
            if (rows.length) rows[rows.length-1].remove();
        } else if (rows[rowIndex]) {
            rows[rowIndex].remove();
        }
    };

    window.saveTableData = async function(tableName) {
        await initSQLite();
        const tbody = document.getElementById(`tbody_${tableName}`);
        if (!tbody) return;
        const pragma = db.exec(`PRAGMA table_info("${tableName}");`);
        if (!pragma.length) return;
        const columns = pragma[0].values.map(col => ({ name: col[1], type: col[2] }));
        const rowsData = [];
        const rows = tbody.querySelectorAll('tr');
        for (let row of rows) {
            const inputs = row.querySelectorAll('.edit-input');
            if (!inputs.length) continue;
            const rowValues = [];
            let allEmpty = true;
            for (let i = 0; i < inputs.length; i++) {
                let rawVal = inputs[i].value.trim();
                if (rawVal === "") rawVal = null;
                else allEmpty = false;
                const colType = columns[i].type.toUpperCase();
                if (rawVal !== null && colType === 'INTEGER') {
                    const num = Number(rawVal);
                    if (!isNaN(num)) rawVal = num;
                }
                rowValues.push(rawVal);
            }
            if (!allEmpty || rowValues.some(v => v !== null)) rowsData.push(rowValues);
        }
        try {
            db.run(`DELETE FROM "${tableName}";`);
            if (rowsData.length) {
                const placeholders = rowsData.map(() => `(${columns.map(() => '?').join(',')})`).join(',');
                const flatValues = rowsData.flat();
                const insertSql = `INSERT INTO "${tableName}" (${columns.map(c => `"${c.name}"`).join(',')}) VALUES ${placeholders};`;
                db.run(insertSql, flatValues);
            }
            await renderDataEditors();
            const statusSpan = document.getElementById("dataStatus");
            if (statusSpan) {
                statusSpan.innerText = "✅ data saved";
                setTimeout(() => statusSpan.innerText = "📝 editable tables", 1500);
            }
        } catch (err) {
            alert(`Error saving ${tableName}: ${err.message}`);
        }
    };

    // Выполнение SQL
    async function executeSQL(sqlText) {
        if (!db) throw new Error("Database not initialized");
        const start = performance.now();
        try {
            const results = db.exec(sqlText);
            const elapsed = (performance.now() - start).toFixed(2);
            return { success: true, results, elapsed };
        } catch (err) {
            const elapsed = (performance.now() - start).toFixed(2);
            return { success: false, error: err.message, elapsed };
        }
    }

    async function runQueryAndDisplay() {
        const sql = document.getElementById("sqlQueryEditor").value;
        const statusDiv = document.getElementById("queryStatus");
        const timeSpan = document.getElementById("queryTime");
        const resultContainer = document.getElementById("queryResultContainer");
        statusDiv.innerHTML = "⏳ Executing...";
        try {
            const res = await executeSQL(sql);
            timeSpan.innerText = `${res.elapsed} ms`;
            if (!res.success) {
                statusDiv.innerHTML = `❌ Error: ${res.error}`;
                resultContainer.innerHTML = `<div class="text-red-500 bg-red-50 p-4 rounded-xl">⚠️ SQL Error:<br><pre class="mt-2 text-xs">${escapeHtml(res.error)}</pre></div>`;
                return;
            }
            statusDiv.innerHTML = "✅ Query executed successfully";
            if (!res.results || res.results.length === 0) {
                resultContainer.innerHTML = `<div class="bg-gray-100 dark:bg-gray-800 p-4 rounded-xl text-center">✔️ Query returned no results (maybe INSERT/UPDATE/DELETE).</div>`;
                return;
            }
            const result = res.results[0];
            const columns = result.columns;
            const values = result.values;
            let html = `<div class="overflow-x-auto"><table class="result-table"><thead><tr>${columns.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>`;
            for (let row of values) {
                html += `<tr>${row.map(cell => `<td>${cell === null ? '<i>NULL</i>' : escapeHtml(String(cell))}</td>`).join('')}</tr>`;
            }
            html += `</tbody></table><div class="text-xs text-gray-500 mt-2">📊 ${values.length} row(s)</div></div>`;
            resultContainer.innerHTML = html;
        } catch (err) {
            statusDiv.innerHTML = `🔥 Runtime error: ${err.message}`;
            resultContainer.innerHTML = `<div class="text-red-500">${escapeHtml(err.message)}</div>`;
        }
    }

    async function applySchemaAndRefresh() {
        const dbml = document.getElementById("dbmlEditor").value;
        const statusSpan = document.getElementById("dataStatus");
        statusSpan.innerHTML = "🔄 applying schema...";
        try {
            await initSQLite();
            await applyDatabaseSchema(dbml);
            await renderDataEditors();
            statusSpan.innerHTML = "✅ schema applied";
            setTimeout(() => statusSpan.innerHTML = "📝 editable tables", 1500);
        } catch (err) {
            statusSpan.innerHTML = "❌ schema error";
            alert(`DBML Error: ${err.message}`);
        }
    }

    async function loadDemoDataAndRefresh() {
        try {
            await insertDemoData();
            await renderDataEditors();
            const statusSpan = document.getElementById("dataStatus");
            statusSpan.innerHTML = "🎉 demo data loaded";
            setTimeout(() => statusSpan.innerHTML = "📝 editable tables", 1500);
        } catch (err) {
            alert("Demo error: " + err.message + " — please apply schema first.");
        }
    }

    // Инициализация при загрузке страницы
    window.addEventListener("DOMContentLoaded", async () => {
        // Привязка кнопок
        document.getElementById("applySchemaBtn").addEventListener("click", applySchemaAndRefresh);
        document.getElementById("runQueryBtn").addEventListener("click", runQueryAndDisplay);
        document.getElementById("loadDemoDataBtn").addEventListener("click", loadDemoDataAndRefresh);

        await initSQLite();
        const defaultDBML = document.getElementById("dbmlEditor").value;
        try {
            await applyDatabaseSchema(defaultDBML);
            await renderDataEditors();
            await insertDemoData();
            await renderDataEditors();
        } catch(e) { console.warn("Init warning", e); }
        setTimeout(() => runQueryAndDisplay(), 200);
    });
})();