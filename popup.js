document.addEventListener('DOMContentLoaded', () => {
    const entryInput = document.getElementById('entryInput');
    const dateInput  = document.getElementById('dateInput');
    const addBtn     = document.getElementById('addBtn');
    const importBtn  = document.getElementById('importBtn');
    const list       = document.getElementById('list');
    const exportBtn  = document.getElementById('exportBtn');
    const exportMenu = document.getElementById('exportMenu');
    const wipeAll    = document.getElementById('wipeAll');

    const todayISO = new Date().toISOString().slice(0, 10);
    dateInput.value = todayISO;
    dateInput.max   = todayISO;

    // ==================== SAVE & LOAD ====================
    function saveAll(data) {
        chrome.storage.local.set({ journal: data }, loadAll);
    }

    function loadAll() {
        chrome.storage.local.get(['journal'], res => {
            const data = res.journal || {};
            const dates = Object.keys(data).sort().reverse();

            list.innerHTML = '';

            if (dates.length === 0) {
                list.innerHTML = '<div class="empty">No entries yet – start writing!</div>';
                return;
            }

            dates.forEach(date => {
                [...data[date]].reverse().forEach((entry, displayIdx) => {
                    list.appendChild(createEntryElement(date, entry, displayIdx));
                });
            });
        });
    }

    // ==================== ENTRY CREATIE ====================
    function createEntryElement(date, entry, displayIdx) {
        const item = document.createElement('div');
        item.className = 'item';

        const textDiv = document.createElement('div');
        textDiv.className = 'text';
        textDiv.textContent = entry.text;
        textDiv.contentEditable = false;

        const dateField = document.createElement('input');
        dateField.type = 'date';
        dateField.value = date;
        dateField.max = todayISO;
        dateField.className = 'date-edit';

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'edit-btn';

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'delete-btn';

        let editing = false;

        editBtn.onclick = () => {
            if (editing) {
                const newText = textDiv.textContent.trim();
                if (newText === '') return deleteEntry(date, displayIdx);
                if (newText !== entry.text) {
                    chrome.storage.local.get(['journal'], res => {
                        const data = res.journal || {};
                        data[date][data[date].length - 1 - displayIdx].text = newText;
                        saveAll(data);
                    });
                }
                textDiv.contentEditable = false;
                editBtn.textContent = 'Edit';
                editing = false;
            } else {
                textDiv.contentEditable = true;
                textDiv.focus();
                placeCaretAtEnd(textDiv);
                editBtn.textContent = 'Save';
                editing = true;
            }
        };

        dateField.addEventListener('change', () => {
            const newDate = dateField.value;
            if (newDate > todayISO) return alert("Future dates not allowed");
            if (newDate === date) return;

            chrome.storage.local.get(['journal'], res => {
                const data = res.journal || {};
                if (!data[newDate]) data[newDate] = [];
                data[newDate].push({ text: textDiv.textContent.trim() });
                data[date].splice(data[date].length - 1 - displayIdx, 1);
                if (data[date].length === 0) delete data[date];
                saveAll(data);
            });
        });

        deleteBtn.onclick = () => deleteEntry(date, displayIdx);

        const controls = document.createElement('div');
        controls.className = 'controls';
        controls.append(dateField, editBtn, deleteBtn);

        item.append(textDiv, controls);
        return item;
    }

    function deleteEntry(date, displayIdx) {
        chrome.storage.local.get(['journal'], res => {
            const data = res.journal || {};
            const realIdx = data[date].length - 1 - displayIdx;
            data[date].splice(realIdx, 1);
            if (data[date].length === 0) delete data[date];
            saveAll(data);
        });
    }

    // ==================== ADD ENTRY ====================
    function addEntry() {
        const text = entryInput.value.trim();
        const date = dateInput.value || todayISO;
        if (!text) return;
        if (date > todayISO) return alert("Future dates not allowed");

        chrome.storage.local.get(['journal'], res => {
            const data = res.journal || {};
            if (!data[date]) data[date] = [];
            data[date].push({ text });
            saveAll(data);
            entryInput.value = '';
            entryInput.focus();
        });
    }

    entryInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.shiftKey) {
            e.preventDefault();
            addEntry();
        }
    });

    addBtn.onclick = addEntry;

    // ==================== IMPORT CSV ====================
    importBtn.onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';
        input.onchange = e => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = e => {
                const csv = e.target.result;
                parseCSV(csv);
            };
            reader.readAsText(file);
        };
        input.click();
    };

    function parseCSV(csv) {
        const lines = csv.split('\n').slice(1); // skip header
        chrome.storage.local.get(['journal'], res => {
            const data = res.journal || {};
            let imported = 0;

            lines.forEach(line => {
                const [dateStr, text] = line.split(',').map(s => s.replace(/"/g, '').trim());
                if (!text) return;

                let date = dateStr || todayISO;
                if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) date = todayISO;

                if (!data[date]) data[date] = [];
                // Check duplicaat
                const isDuplicate = data[date].some(e => e.text === text);
                if (!isDuplicate) {
                    data[date].push({ text });
                    imported++;
                }
            });

            if (imported > 0) {
                saveAll(data);
                alert(`${imported} entries imported!`);
            } else {
                alert('No new entries found (duplicates skipped).');
            }
        });
    }

    // ==================== EXPORT ====================
    exportBtn.onclick = e => {
        e.stopPropagation();
        exportMenu.style.display = exportMenu.style.display === 'block' ? 'none' : 'block';
    };

    document.addEventListener('click', () => {
        exportMenu.style.display = 'none';
    });

    document.querySelectorAll('.export-option').forEach(btn => {
        btn.onclick = () => {
            const format = btn.dataset.format;
            exportData(format);
            exportMenu.style.display = 'none';
        };
    });

    function exportData(format) {
        chrome.storage.local.get(['journal'], res => {
            const data = res.journal || {};
            const dates = Object.keys(data).sort().reverse();
            if (dates.length === 0) return alert("Nothing to export!");

            const filename = `journal-${todayISO}`;

            if (format === 'txt') {
                let txt = "My Journal\n" + "═".repeat(60) + "\n\n";
                dates.forEach(d => {
                    txt += new Date(d).toLocaleDateString('en-GB', {weekday:'long', year:'numeric', month:'long', day:'numeric'}) + "\n\n";
                    data[d].forEach(e => txt += e.text + "\n\n");
                });
                download(txt, `${filename}.txt`);
            } else if (format === 'csv') {
                let csv = "Date,Entry\n";
                dates.forEach(d => data[d].forEach(e => csv += `"${d}","${e.text.replace(/"/g, '""')}"\n`));
                download(csv, `${filename}.csv`, 'text/csv');
            }
        });
    }

    function download(content, filename, type = 'text/plain') {
        const blob = new Blob([content], {type});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ==================== WIPE ====================
    wipeAll.onclick = () => {
        if (confirm("Permanently delete your entire journal?")) {
            chrome.storage.local.clear(() => {
                loadAll();
            });
        }
    };

    // Helper voor cursor
    function placeCaretAtEnd(el) {
        el.focus();
        const len = el.textContent.length;
        const range = document.createRange();
        range.setStart(el.childNodes[0], len);
        range.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }

    // ==================== START ====================
    loadAll();
});
