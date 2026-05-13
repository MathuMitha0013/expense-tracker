/* ── Configuration ────────────────────────────────────── */
const CATEGORY_EMOJI = {
  Food: '🍔', Transport: '🚗', Health: '💊', Shopping: '🛍️',
  Entertainment: '🎬', Utilities: '💡', Other: '📦'
};

const CATEGORY_COLORS = {
  Food: '#22c55e', Transport: '#3b82f6', Health: '#ef4444',
  Shopping: '#a855f7', Entertainment: '#f59e0b', Utilities: '#0ea5e9', Other: '#9ca3af'
};

/* ── State ─────────────────────────────────────────────── */
let allExpenses = [];
let filteredExpenses = [];
let currentPeriod = 'month';

/* ── DOM References ────────────────────────────────────── */
const dom = {
  // Views
  views: document.querySelectorAll('.view'),
  navItems: document.querySelectorAll('.nav-item'),
  
  // Dashboard elements
  statTotal: document.getElementById('stat-total'),
  statMonthly: document.getElementById('stat-monthly'),
  statToday: document.getElementById('stat-today'),
  statCategories: document.getElementById('stat-categories'),
  recentExpenses: document.getElementById('recent-expenses'),
  categoryBreakdown: document.getElementById('category-breakdown'),
  
  // Quick form
  quickForm: document.getElementById('quick-expense-form'),
  quickTitle: document.getElementById('quick-title'),
  quickAmount: document.getElementById('quick-amount'),
  quickCategory: document.getElementById('quick-category'),
  
  // Expenses table
  expenseTbody: document.getElementById('expense-tbody'),
  searchInput: document.getElementById('search-input'),
  filterDateFrom: document.getElementById('filter-date-from'),
  filterDateTo: document.getElementById('filter-date-to'),
  filterCategory: document.getElementById('filter-category'),
  applyFiltersBtn: document.getElementById('apply-filters'),
  clearFiltersBtn: document.getElementById('clear-filters'),
  selectAllCheckbox: document.getElementById('select-all'),
  deleteSelectedBtn: document.getElementById('delete-selected'),
  tableFooter: document.getElementById('table-footer'),
  resultsCount: document.getElementById('results-count'),
  filteredTotal: document.getElementById('filtered-total'),
  
  // Analytics
  periodBtns: document.querySelectorAll('.period-btn'),
  categoryChart: document.getElementById('category-chart'),
  trendChart: document.getElementById('trend-chart'),
  topExpenses: document.getElementById('top-expenses'),
  monthlySummary: document.getElementById('monthly-summary'),
  
  // Export
  exportCsvBtn: document.querySelector('#export-csv button'),
  exportJsonBtn: document.querySelector('#export-json button'),
  exportCount: document.getElementById('export-count'),
  exportRange: document.getElementById('export-range'),
  exportCategories: document.getElementById('export-categories'),
  exportTotal: document.getElementById('export-total'),
  
  // Modal
  editModal: document.getElementById('edit-modal'),
  editForm: document.getElementById('edit-expense-form'),
  editId: document.getElementById('edit-id'),
  editTitle: document.getElementById('edit-title'),
  editAmount: document.getElementById('edit-amount'),
  editCategory: document.getElementById('edit-category'),
  editDate: document.getElementById('edit-date'),
  closeEditModal: document.getElementById('close-edit-modal'),
  cancelEdit: document.getElementById('cancel-edit'),
  
  // Toast
  toastContainer: document.getElementById('toast-container'),
  
// Date
  currentDate: document.getElementById('current-date'),
  
  // Theme
  themeToggle: document.getElementById('theme-toggle')
};

/* ── Utilities ─────────────────────────────────────────── */
const fmt = n => '₹' + parseFloat(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const fmtDt = s => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric'
});

const escHtml = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&', '<': '<', '>': '>', '"': '"', "'": '&#39;' }[c])
);

const today = () => new Date().toISOString().split('T')[0];
const getMonthStart = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
const getWeekStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
};

/* ── Toast Notifications ───────────────────────────────── */
function showToast(msg, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      ${type === 'success' 
        ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
        : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'}
    </svg>
    <span>${msg}</span>
  `;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

/* ── Navigation ────────────────────────────────────────── */
function switchView(viewName) {
  dom.views.forEach(v => v.classList.remove('active'));
  dom.navItems.forEach(n => n.classList.remove('active'));
  
  const view = document.getElementById(`view-${viewName}`);
  const nav = document.querySelector(`.nav-item[data-view="${viewName}"]`);
  
  if (view) view.classList.add('active');
  if (nav) nav.classList.add('active');
  
  // Update data if switching views
  if (viewName === 'expenses') renderExpenseTable();
  if (viewName === 'analytics') renderAnalytics();
  if (viewName === 'export') updateExportSummary();
}

dom.navItems.forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    const view = item.dataset.view;
    if (view) switchView(view);
  });
});

document.querySelectorAll('.view-all').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    switchView(link.dataset.view);
  });
});

/* ── Load Expenses ──────────────────────────────────────── */
async function loadExpenses() {
  try {
    const res = await fetch('get_expenses.php');
    const data = await res.json();
    if (!data.success) throw new Error();
    
    allExpenses = data.expenses;
    filteredExpenses = [...allExpenses];
    
    updateStats();
    renderRecentExpenses();
    renderCategoryBreakdown();
    renderExpenseTable();
    renderAnalytics();
    updateExportSummary();
    
  } catch (err) {
    showToast('Failed to load expenses', 'error');
  }
}

/* ── Update Stats ──────────────────────────────────────── */
function updateStats() {
  const total = allExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const todayStr = today();
  const monthStart = getMonthStart();
  
  const monthlyTotal = allExpenses
    .filter(e => e.date_created >= monthStart)
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);
  
  const todayTotal = allExpenses
    .filter(e => e.date_created === todayStr)
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);
  
  const categories = new Set(allExpenses.map(e => e.category)).size;
  
  dom.statTotal.textContent = fmt(total);
  dom.statMonthly.textContent = fmt(monthlyTotal);
  dom.statToday.textContent = fmt(todayTotal);
  dom.statCategories.textContent = categories;
}

/* ── Render Recent Expenses ─────────────────────────────── */
function renderRecentExpenses() {
  const recent = allExpenses.slice(0, 5);
  
  if (!recent.length) {
    dom.recentExpenses.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 4H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/>
          <path d="M1 10h22"/>
        </svg>
        <p>No expenses recorded yet</p>
      </div>
    `;
    return;
  }
  
  dom.recentExpenses.innerHTML = recent.map(e => `
    <div class="expense-item">
      <div class="expense-icon" style="background: ${CATEGORY_COLORS[e.category]}20; color: ${CATEGORY_COLORS[e.category]}">
        ${CATEGORY_EMOJI[e.category] || '📦'}
      </div>
      <div class="expense-details">
        <div class="expense-title">${escHtml(e.title)}</div>
        <div class="expense-meta">${escHtml(e.category)} • ${fmtDt(e.date_created)}</div>
      </div>
      <div class="expense-amount">${fmt(e.amount)}</div>
    </div>
  `).join('');
}

/* ── Render Category Breakdown ─────────────────────────── */
function renderCategoryBreakdown() {
  if (!allExpenses.length) {
    dom.categoryBreakdown.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>
          <path d="M22 12A10 10 0 0 0 12 2v10z"/>
        </svg>
        <p>Add expenses to see breakdown</p>
      </div>
    `;
    return;
  }
  
  const total = allExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const categories = {};
  
  allExpenses.forEach(e => {
    if (!categories[e.category]) categories[e.category] = 0;
    categories[e.category] += parseFloat(e.amount);
  });
  
  const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  
  dom.categoryBreakdown.innerHTML = sorted.map(([cat, amount]) => {
    const percent = ((amount / total) * 100).toFixed(1);
    const color = CATEGORY_COLORS[cat] || '#9ca3af';
    return `
      <div class="category-row">
        <div class="category-info">
          <span class="category-emoji">${CATEGORY_EMOJI[cat] || '📦'}</span>
          <span class="category-name">${escHtml(cat)}</span>
        </div>
        <span class="category-amount">${fmt(amount)}</span>
        <div class="category-bar-container">
          <div class="category-bar" style="width: ${percent}%; background: ${color}"></div>
        </div>
        <span class="category-percent">${percent}%</span>
      </div>
    `;
  }).join('');
}

/* ── Render Expense Table ──────────────────────────────── */
function renderExpenseTable() {
  dom.resultsCount.textContent = filteredExpenses.length;
  dom.filteredTotal.textContent = fmt(filteredExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0));
  
  if (!filteredExpenses.length) {
    dom.expenseTbody.innerHTML = '<tr class="empty-row"><td colspan="6">No expenses found</td></tr>';
    dom.tableFooter.style.display = 'none';
    return;
  }
  
  dom.expenseTbody.innerHTML = filteredExpenses.map((e, i) => `
    <tr data-id="${e.id}">
      <td><input type="checkbox" class="row-checkbox" value="${e.id}"></td>
      <td>${escHtml(e.title)}</td>
      <td><span class="badge badge-${e.category.toLowerCase()}">${CATEGORY_EMOJI[e.category]} ${escHtml(e.category)}</span></td>
      <td>${fmtDt(e.date_created)}</td>
      <td style="font-weight:600;color:#ef4444">${fmt(e.amount)}</td>
      <td>
        <button class="btn-edit" data-id="${e.id}" title="Edit">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="btn-del" data-id="${e.id}" title="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </td>
    </tr>
  `).join('');
  
  // Add event listeners
  dom.expenseTbody.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });
  
  dom.expenseTbody.querySelectorAll('.btn-del').forEach(btn => {
    btn.addEventListener('click', () => deleteExpense(btn.dataset.id));
  });
  
  // Checkbox handling
  updateTableFooter();
}

function updateTableFooter() {
  const checked = dom.expenseTbody.querySelectorAll('.row-checkbox:checked').length;
  dom.tableFooter.style.display = checked > 0 ? 'flex' : 'none';
}

/* ── Filters ───────────────────────────────────────────── */
function applyFilters() {
  const search = dom.searchInput.value.toLowerCase().trim();
  const dateFrom = dom.filterDateFrom.value;
  const dateTo = dom.filterDateTo.value;
  const category = dom.filterCategory.value;
  
  filteredExpenses = allExpenses.filter(e => {
    if (search && !e.title.toLowerCase().includes(search)) return false;
    if (dateFrom && e.date_created < dateFrom) return false;
    if (dateTo && e.date_created > dateTo) return false;
    if (category && e.category !== category) return false;
    return true;
  });
  
  renderExpenseTable();
}

function clearFilters() {
  dom.searchInput.value = '';
  dom.filterDateFrom.value = '';
  dom.filterDateTo.value = '';
  dom.filterCategory.value = '';
  filteredExpenses = [...allExpenses];
  renderExpenseTable();
}

dom.applyFiltersBtn.addEventListener('click', applyFilters);
dom.clearFiltersBtn.addEventListener('click', clearFilters);
dom.searchInput.addEventListener('input', debounce(applyFilters, 300));

dom.selectAllCheckbox.addEventListener('change', () => {
  const checked = dom.selectAllCheckbox.checked;
  dom.expenseTbody.querySelectorAll('.row-checkbox').forEach(cb => cb.checked = checked);
  updateTableFooter();
});

dom.expenseTbody.addEventListener('change', e => {
  if (e.target.classList.contains('row-checkbox')) updateTableFooter();
});

dom.deleteSelectedBtn.addEventListener('click', () => {
  const selected = [...dom.expenseTbody.querySelectorAll('.row-checkbox:checked')].map(cb => cb.value);
  if (selected.length && confirm(`Delete ${selected.length} expense(s)?`)) {
    deleteExpenses(selected);
  }
});

/* ── Add Expense ───────────────────────────────────────── */
dom.quickForm.addEventListener('submit', async e => {
  e.preventDefault();
  
  const title = dom.quickTitle.value.trim();
  const amount = parseFloat(dom.quickAmount.value);
  const category = dom.quickCategory.value;
  const date = today();
  
  if (!title || !amount || !category) {
    showToast('Please fill all fields', 'error');
    return;
  }
  
  const btn = dom.quickForm.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  
  try {
    const res = await fetch('actions.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ title, amount, category, date })
    });
    const data = await res.json();
    
    if (data.success) {
      showToast('Expense added successfully!');
      dom.quickForm.reset();
      loadExpenses();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add';
  }
});

/* ── Edit Expense ──────────────────────────────────────── */
function openEditModal(id) {
  const expense = allExpenses.find(e => e.id == id);
  if (!expense) return;
  
  dom.editId.value = expense.id;
  dom.editTitle.value = expense.title;
  dom.editAmount.value = expense.amount;
  dom.editCategory.value = expense.category;
  dom.editDate.value = expense.date_created;
  
  dom.editModal.classList.add('active');
}

function closeEditModal() {
  dom.editModal.classList.remove('active');
  dom.editForm.reset();
}

dom.closeEditModal.addEventListener('click', closeEditModal);
dom.cancelEdit.addEventListener('click', closeEditModal);
dom.editModal.addEventListener('click', e => {
  if (e.target === dom.editModal) closeEditModal();
});

dom.editForm.addEventListener('submit', async e => {
  e.preventDefault();
  
  const id = dom.editId.value;
  const title = dom.editTitle.value.trim();
  const amount = parseFloat(dom.editAmount.value);
  const category = dom.editCategory.value;
  const date = dom.editDate.value;
  
  try {
    const res = await fetch('actions.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ id, title, amount, category, date })
    });
    const data = await res.json();
    
    if (data.success) {
      showToast('Expense updated!');
      closeEditModal();
      loadExpenses();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Network error', 'error');
  }
});

/* ── Delete Expense ────────────────────────────────────── */
async function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  
  try {
    const res = await fetch(`actions.php?delete_id=${id}`);
    const data = await res.json();
    
    if (data.success) {
      showToast('Expense deleted');
      loadExpenses();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Network error', 'error');
  }
}

async function deleteExpenses(ids) {
  let deleted = 0;
  for (const id of ids) {
    try {
      const res = await fetch(`actions.php?delete_id=${id}`);
      const data = await res.json();
      if (data.success) deleted++;
    } catch {}
  }
  
  showToast(`${deleted} expense(s) deleted`);
  dom.selectAllCheckbox.checked = false;
  loadExpenses();
}

/* ── Analytics ─────────────────────────────────────────── */
function renderAnalytics() {
  renderCategoryChart();
  renderTrendChart();
  renderTopExpenses();
  renderMonthlySummary();
}

function renderCategoryChart() {
  if (!allExpenses.length) {
    dom.categoryChart.innerHTML = `
      <div class="chart-placeholder">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>
          <path d="M22 12A10 10 0 0 0 12 2v10z"/>
        </svg>
        <p>Add expenses to see chart</p>
      </div>
    `;
    return;
  }
  
  const total = allExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const categories = {};
  
  allExpenses.forEach(e => {
    if (!categories[e.category]) categories[e.category] = 0;
    categories[e.category] += parseFloat(e.amount);
  });
  
  const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  
  // Create simple CSS-based pie chart
  let gradientStops = [];
  let currentAngle = 0;
  
  sorted.forEach(([cat, amount]) => {
    const percent = (amount / total) * 100;
    const color = CATEGORY_COLORS[cat] || '#9ca3af';
    gradientStops.push(`${color} ${currentAngle}% ${currentAngle + percent}%`);
    currentAngle += percent;
  });
  
  dom.categoryChart.innerHTML = `
    <div style="display: flex; align-items: center; gap: 2rem; width: 100%;">
      <div class="pie-chart" style="
        width: 150px;
        height: 150px;
        border-radius: 50%;
        background: conic-gradient(${gradientStops.join(', ')});
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      "></div>
      <div class="chart-legend" style="display: flex; flex-direction: column; gap: 0.5rem;">
        ${sorted.map(([cat, amount]) => `
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <div style="width: 12px; height: 12px; border-radius: 3px; background: ${CATEGORY_COLORS[cat]}"></div>
            <span style="font-size: 0.85rem;">${escHtml(cat)}</span>
            <span style="font-size: 0.85rem; color: var(--text-muted); margin-left: auto;">${fmt(amount)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderTrendChart() {
  const days = 7;
  const labels = [];
  const values = [];
  
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    labels.push(d.toLocaleDateString('en-IN', { weekday: 'short' }));
    
    const dayTotal = allExpenses
      .filter(e => e.date_created === dateStr)
      .reduce((sum, e) => sum + parseFloat(e.amount), 0);
    values.push(dayTotal);
  }
  
  const maxVal = Math.max(...values, 1);
  
  dom.trendChart.innerHTML = `
    <div class="bar-chart" style="display: flex; align-items: flex-end; justify-content: space-around; height: 200px; width: 100%; padding: 1rem 0;">
      ${values.map((val, i) => {
        const height = (val / maxVal) * 100;
        return `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
            <div style="font-size: 0.75rem; color: var(--text-muted);">${val > 0 ? fmt(val) : ''}</div>
            <div style="width: 40px; height: ${height}%; background: linear-gradient(to top, var(--primary), var(--primary-hover)); border-radius: 6px 6px 0 0; min-height: 4px; transition: height 0.5s ease;"></div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${labels[i]}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderTopExpenses() {
  const sorted = [...allExpenses].sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount)).slice(0, 5);
  
  if (!sorted.length) {
    dom.topExpenses.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
        <p>No expenses to rank yet</p>
      </div>
    `;
    return;
  }
  
  dom.topExpenses.innerHTML = sorted.map((e, i) => {
    const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    return `
      <div class="top-expense-item">
        <div class="top-rank ${rankClass}">${i + 1}</div>
        <div class="expense-details" style="flex: 1;">
          <div class="expense-title">${escHtml(e.title)}</div>
          <div class="expense-meta">${escHtml(e.category)} • ${fmtDt(e.date_created)}</div>
        </div>
        <div class="expense-amount">${fmt(e.amount)}</div>
      </div>
    `;
  }).join('');
}

function renderMonthlySummary() {
  const months = 6;
  const summaries = [];
  
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
    
    const total = allExpenses
      .filter(e => e.date_created >= monthStart && e.date_created <= monthEnd)
      .reduce((sum, e) => sum + parseFloat(e.amount), 0);
    
    summaries.push({
      name: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      total
    });
  }
  
  dom.monthlySummary.innerHTML = summaries.map(s => `
    <div class="month-card">
      <div class="month-name">${s.name}</div>
      <div class="month-amount">${fmt(s.total)}</div>
    </div>
  `).join('');
}

/* ── Export ────────────────────────────────────────────── */
function updateExportSummary() {
  dom.exportCount.textContent = allExpenses.length;
  
  if (allExpenses.length) {
    const dates = allExpenses.map(e => e.date_created).sort();
    dom.exportRange.textContent = `${fmtDt(dates[0])} - ${fmtDt(dates[dates.length - 1])}`;
    dom.exportCategories.textContent = new Set(allExpenses.map(e => e.category)).size;
    dom.exportTotal.textContent = fmt(allExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0));
  }
}

dom.exportCsvBtn.addEventListener('click', () => {
  if (!allExpenses.length) {
    showToast('No expenses to export', 'error');
    return;
  }
  
  const headers = ['ID', 'Title', 'Category', 'Amount', 'Date'];
  const rows = allExpenses.map(e => [e.id, `"${e.title}"`, e.category, e.amount, e.date_created]);
  
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  downloadFile(csv, 'expenses.csv', 'text/csv');
  showToast('CSV downloaded!');
});

dom.exportJsonBtn.addEventListener('click', () => {
  if (!allExpenses.length) {
    showToast('No expenses to export', 'error');
    return;
  }
  
  const json = JSON.stringify({ expenses: allExpenses, exported: new Date().toISOString() }, null, 2);
  downloadFile(json, 'expenses.json', 'application/json');
  showToast('JSON downloaded!');
});

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Period Selection ──────────────────────────────────── */
dom.periodBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    dom.periodBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentPeriod = btn.dataset.period;
    renderAnalytics();
  });
});

/* ── Utility Functions ─────────────────────────────────── */
function debounce(fn, delay) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

/* ── Theme Toggle ──────────────────────────────────────── */
function initTheme() {
  console.log('Initializing theme...');
  const savedTheme = localStorage.getItem('theme') || 'light';
  console.log('Saved theme:', savedTheme);
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
}

function toggleTheme() {
  console.log('Toggling theme...');
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  console.log('Is currently dark:', isDark);
  if (isDark) {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
    console.log('Set to light theme');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
    console.log('Set to dark theme');
  }
}

// More reliable event binding
document.getElementById('theme-toggle').addEventListener('click', function(e) {
  e.preventDefault();
  console.log('Theme toggle button clicked!');
  toggleTheme();
});

/* ── Initialize ────────────────────────────────────────── */
function init() {
  // Set current date in sidebar
  dom.currentDate.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  
  // Initialize theme
  initTheme();
  
  // Load data
  loadExpenses();
}

// Run on DOM ready
document.addEventListener('DOMContentLoaded', init);
