(function(){
  function parseCSV(text){
    const rows = [];
    let current = '';
    let row = [];
    let inQuotes = false;
    for (let i = 0; i < text.length; i++){
      const c = text[i];
      if (inQuotes){
        if (c === '"'){
          if (text[i+1] === '"') { current += '"'; i++; }
          else { inQuotes = false; }
        } else {
          current += c;
        }
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(current); current=''; }
        else if (c === '\n') { row.push(current); rows.push(row); row=[]; current=''; }
        else if (c === '\r') { /* ignore */ }
        else { current += c; }
      }
    }
    if (current.length>0 || row.length>0) { row.push(current); rows.push(row); }
    return rows;
  }

  function compareValues(a, b){
    const na = a !== null && a !== undefined ? String(a).trim() : '';
    const nb = b !== null && b !== undefined ? String(b).trim() : '';
    const an = Number(na);
    const bn = Number(nb);
    const aNum = !isNaN(an) && na !== '';
    const bNum = !isNaN(bn) && nb !== '';
    if (aNum && bNum) return an - bn;
    return na.localeCompare(nb, undefined, { numeric: true, sensitivity: 'base' });
  }

  function buildAndRender(container, header, data, state){
    container.innerHTML = '';

    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = '筛选...';
    input.value = state.filter;
    input.addEventListener('input', function(){
      state.filter = this.value || '';
      buildAndRender(container, header, data, state);
    });
    toolbar.appendChild(input);

    const table = document.createElement('table');
    table.className = 'csv-table';
    const thead = document.createElement('thead');
    const tbody = document.createElement('tbody');

    const headTr = document.createElement('tr');
    // 行号列表头
    const thIndex = document.createElement('th');
    thIndex.textContent = '#';
    headTr.appendChild(thIndex);
    header.forEach(function(h, idx){
      const th = document.createElement('th');
      th.textContent = h;
      th.className = 'sortable';
      th.addEventListener('click', function(){
        if (state.sortCol === idx) { state.sortDir = -state.sortDir; }
        else { state.sortCol = idx; state.sortDir = 1; }
        buildAndRender(container, header, data, state);
      });
      if (state.sortCol === idx) {
        const indicator = document.createElement('span');
        indicator.className = 'sort-ind';
        indicator.textContent = state.sortDir > 0 ? ' ▲' : ' ▼';
        th.appendChild(indicator);
      }
      headTr.appendChild(th);
    });
    thead.appendChild(headTr);

    const filterLower = (state.filter || '').toLowerCase();
    const filtered = !filterLower ? data : data.filter(function(row){
      for (var i=0;i<row.length;i++){
        if ((row[i]||'').toString().toLowerCase().indexOf(filterLower) !== -1) return true;
      }
      return false;
    });

    const sorted = state.sortCol == null ? filtered.slice() : filtered.slice().sort(function(a,b){
      const cmp = compareValues(a[state.sortCol] || '', b[state.sortCol] || '');
      return state.sortDir * cmp;
    });

    for (var r=0;r<sorted.length;r++){
      const tr = document.createElement('tr');
      const row = sorted[r];
      // 行号单元格
      const tdIndex = document.createElement('td');
      tdIndex.textContent = String(r + 1);
      tdIndex.className = 'row-index';
      tr.appendChild(tdIndex);
      for (var c=0;c<header.length;c++){
        const td = document.createElement('td');
        td.textContent = (row[c] != null ? row[c] : '');
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    table.appendChild(thead);
    table.appendChild(tbody);

    if (!header.length && !data.length){
      container.innerHTML = '<div class="empty">CSV 内容为空</div>';
      return;
    }

    // 包装滚动容器，便于内容宽度自适应且可横向滚动
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    wrap.appendChild(table);
    container.appendChild(toolbar);
    container.appendChild(wrap);
  }

  const csvText = window.__CSV__ || '';
  const rows = parseCSV(csvText);
  const container = document.getElementById('app');
  if (!rows || rows.length === 0){
    container.innerHTML = '<div class="empty">CSV 内容为空</div>';
    return;
  }
  const header = rows[0] || [];
  const data = rows.slice(1);
  const state = { sortCol: null, sortDir: 1, filter: '' };
  buildAndRender(container, header, data, state);
})();


