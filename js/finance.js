/**
 * finance.js — 财务管理模块 v3
 * 功能：收支记录 / 多账户 / 转账 / 图表分析 / 净资产 / 储蓄罐
 */

App.registerModule('finance', async (container) => {
  let expenses = await App.DB.getAll(App.DB.STORES.expenses);
  let savings = await App.DB.getAll(App.DB.STORES.savings);
  let accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
  let transfers = await App.DB.getAll(App.DB.STORES.financeTransfers);

  let currentTab = 'overview';
  let viewMonth = App.getMonthStr(new Date());

  // 初始化默认账户（如果没有账户则创建）
  if (accounts.length === 0) {
    const defaultAccounts = [
      { name: 'TnG eWallet', type: 'wallet', balance: 0, color: 'mint' },
      { name: 'Bank Account', type: 'bank', balance: 0, color: 'sky' },
      { name: 'Cash', type: 'cash', balance: 0, color: 'lavender' },
    ];
    for (const a of defaultAccounts) {
      await App.DB.add(App.DB.STORES.financeAccounts, a);
    }
    accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
  }

  const accountColors = { mint: 'var(--mint)', sakura: 'var(--sakura)', vanilla: 'var(--vanilla)', lavender: 'var(--lavender)', sky: 'var(--sky)' };
  const accountTypeIcons = { wallet: '👛', bank: '🏦', card: '💳', cash: '💵', savings: '🏦' };

  function getCategories() {
    return App.DB.lsGet('financeCategories', ['餐饮', '交通', '购物', '生活', '娱乐', '医疗', '教育', '追星', '烘焙', '其他']);
  }
  function getIncomeCategories() {
    return App.DB.lsGet('financeIncomeCategories', ['工资', '兼职', '红包', '退款', '理财收益', '其他']);
  }
  function getPayments() {
    return App.DB.lsGet('financePayments', ['微信', '支付宝', '现金', '银行卡', '信用卡', '花呗']);
  }

  function render() {
    const todayStr = App.getTodayStr();
    const monthStr = viewMonth;

    // 统计
    const todayExp = expenses.filter(e => e.type !== 'income' && e.date === todayStr).reduce((s, e) => s + Number(e.amount), 0);
    const todayInc = expenses.filter(e => e.type === 'income' && e.date === todayStr).reduce((s, e) => s + Number(e.amount), 0);
    const monthExp = expenses.filter(e => e.type !== 'income' && e.date && e.date.startsWith(monthStr)).reduce((s, e) => s + Number(e.amount), 0);
    const monthInc = expenses.filter(e => e.type === 'income' && e.date && e.date.startsWith(monthStr)).reduce((s, e) => s + Number(e.amount), 0);

    // 净资产 = 所有账户余额 + 所有储蓄罐已存金额
    const totalAccountBalance = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    const totalLiability = accounts.filter(a => a.balance < 0).reduce((s, a) => s + Math.abs(a.balance), 0);
    const disposable = totalAccountBalance - totalLiability;

    container.innerHTML = `
      <div class="summary-row">
        <div class="summary-item">
          <div class="label">今日收入</div>
          <div class="value" style="color:#6FBE7E;">${App.formatMoney(todayInc)}</div>
        </div>
        <div class="summary-item">
          <div class="label">今日支出</div>
          <div class="value" style="color:#E87E9A;">${App.formatMoney(todayExp)}</div>
        </div>
        <div class="summary-item">
          <div class="label">本月结余</div>
          <div class="value" style="color:${monthInc - monthExp >= 0 ? '#6FBE7E' : '#E87E9A'};">${App.formatMoney(monthInc - monthExp)}</div>
        </div>
        <div class="summary-item">
          <div class="label">净资产</div>
          <div class="value">${App.formatMoney(disposable)}</div>
        </div>
      </div>

      <div class="tabs" id="finance-tabs">
        <div class="tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">📊 总览</div>
        <div class="tab ${currentTab === 'records' ? 'active' : ''}" data-tab="records">📝 收支记录</div>
        <div class="tab ${currentTab === 'accounts' ? 'active' : ''}" data-tab="accounts">👛 账户管理</div>
        <div class="tab ${currentTab === 'charts' ? 'active' : ''}" data-tab="charts">📈 图表分析</div>
        <div class="tab ${currentTab === 'savings' ? 'active' : ''}" data-tab="savings">🏦 储蓄罐</div>
      </div>

      <!-- 总览 -->
      <div class="tab-content ${currentTab === 'overview' ? 'active' : ''}" id="tab-overview">
        <div class="grid-2">
          <div class="card">
            <div class="card-title">💰 账户余额总览</div>
            ${accounts.length === 0 ? '<p style="color:var(--text-light);">还没有账户</p>' : accounts.map(a => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
                <span>${accountTypeIcons[a.type] || '💰'} ${a.name}</span>
                <span style="font-weight:700;color:${a.balance >= 0 ? 'var(--text)' : '#E87E9A'};">${App.formatMoney(a.balance)}</span>
              </div>
            `).join('')}
            <div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--border);display:flex;justify-content:space-between;font-weight:800;">
              <span>总资产</span>
              <span>${App.formatMoney(totalAccountBalance)}</span>
            </div>
            ${totalLiability > 0 ? `<div style="display:flex;justify-content:space-between;color:#E87E9A;font-size:13px;margin-top:4px;"><span>负债</span><span>- ${App.formatMoney(totalLiability)}</span></div>` : ''}
            <div style="display:flex;justify-content:space-between;font-weight:700;margin-top:6px;color:#6FBE7E;">
              <span>可支配净值</span>
              <span>${App.formatMoney(disposable)}</span>
            </div>
          </div>
          <div class="card">
            <div class="card-title">📅 本月收支趋势</div>
            ${renderMonthChart(monthStr)}
          </div>
        </div>
        <div class="card">
          <div class="card-title">📋 最近交易</div>
          ${renderRecentTransactions(8)}
        </div>
      </div>

      <!-- 收支记录 -->
      <div class="tab-content ${currentTab === 'records' ? 'active' : ''}" id="tab-records">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" id="add-expense-btn">+ 记支出</button>
          <button class="btn btn-success btn-sm" id="add-income-btn">+ 记收入</button>
          <button class="btn btn-secondary btn-sm" id="finance-settings-btn">⚙️ 自定义</button>
        </div>
        <div class="card">
          <table class="table" id="expense-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>类型</th>
                <th>分类</th>
                <th>账户</th>
                <th>明细</th>
                <th class="num-right">金额</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="expense-list"></tbody>
          </table>
        </div>
      </div>

      <!-- 账户管理 -->
      <div class="tab-content ${currentTab === 'accounts' ? 'active' : ''}" id="tab-accounts">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" id="add-account-btn">+ 新建账户</button>
          <button class="btn btn-secondary btn-sm" id="transfer-btn">💸 账户转账</button>
        </div>
        <div class="grid-3" id="accounts-grid"></div>
        ${transfers.length > 0 ? `
          <div class="card">
            <div class="card-title">💸 转账记录</div>
            <table class="table">
              <thead><tr><th>日期</th><th>转出</th><th>转入</th><th class="num-right">金额</th><th>备注</th></tr></thead>
              <tbody>
                ${transfers.sort((a,b)=>b.createdAt-a.createdAt).map(t => {
                  const from = accounts.find(a => a.id === t.fromAccountId);
                  const to = accounts.find(a => a.id === t.toAccountId);
                  return `<tr>
                    <td>${App.formatDate(t.date)}</td>
                    <td>${from ? from.name : '?'}</td>
                    <td>${to ? to.name : '?'}</td>
                    <td class="num-right" style="font-weight:700;">${App.formatMoney(t.amount)}</td>
                    <td>${t.notes || '-'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>

      <!-- 图表分析 -->
      <div class="tab-content ${currentTab === 'charts' ? 'active' : ''}" id="tab-charts">
        <div class="month-selector" style="margin-bottom:16px;">
          <button class="btn btn-secondary btn-sm" id="prev-month">◀ 上月</button>
          <span class="month-label" id="charts-month-label"></span>
          <button class="btn btn-secondary btn-sm" id="next-month">下月 ▶</button>
        </div>
        <div id="charts-content"></div>
      </div>

      <!-- 储蓄罐 -->
      <div class="tab-content ${currentTab === 'savings' ? 'active' : ''}" id="tab-savings">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" id="add-savings-btn">+ 新建储蓄目标</button>
        </div>
        <div id="savings-list"></div>
      </div>
    `;

    // Tab switching
    document.querySelectorAll('#finance-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        document.querySelectorAll('#finance-tabs .tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('#tab-overview, #tab-records, #tab-accounts, #tab-charts, #tab-savings').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`#tab-${tab.dataset.tab}`).classList.add('active');
        if (tab.dataset.tab === 'charts') renderCharts();
      });
    });

    renderExpenseList();
    renderAccountsGrid();
    renderSavings(savings);
    if (currentTab === 'charts') renderCharts();

    // Event listeners
    document.querySelector('#add-expense-btn')?.addEventListener('click', () => openTransactionModal('expense'));
    document.querySelector('#add-income-btn')?.addEventListener('click', () => openTransactionModal('income'));
    document.querySelector('#finance-settings-btn')?.addEventListener('click', () => openSettingsModal());
    document.querySelector('#add-account-btn')?.addEventListener('click', () => openAccountModal());
    document.querySelector('#transfer-btn')?.addEventListener('click', () => openTransferModal());
    document.querySelector('#add-savings-btn')?.addEventListener('click', () => openSavingsModal());
    document.querySelector('#prev-month')?.addEventListener('click', () => { viewMonth = shiftMonth(viewMonth, -1); renderCharts(); });
    document.querySelector('#next-month')?.addEventListener('click', () => { viewMonth = shiftMonth(viewMonth, 1); renderCharts(); });
  }

  // ====== Helper: Month chart (mini bar chart) ======
  function renderMonthChart(monthStr) {
    const monthExpenses = expenses.filter(e => e.type !== 'income' && e.date && e.date.startsWith(monthStr));
    const monthIncome = expenses.filter(e => e.type === 'income' && e.date && e.date.startsWith(monthStr));
    const daysInMonth = new Date(parseInt(monthStr.split('-')[0]), parseInt(monthStr.split('-')[1]), 0).getDate();
    const byDay = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${monthStr}-${String(d).padStart(2,'0')}`;
      byDay[ds] = { exp: 0, inc: 0 };
    }
    monthExpenses.forEach(e => { if (byDay[e.date]) byDay[e.date].exp += Number(e.amount); });
    monthIncome.forEach(e => { if (byDay[e.date]) byDay[e.date].inc += Number(e.amount); });
    const maxVal = Math.max(...Object.values(byDay).map(v => Math.max(v.exp, v.inc)), 1);
    const dayEntries = Object.entries(byDay);
    // Show every 2nd day label to avoid crowding
    return `
      <div class="chart-container" style="height:120px;">
        ${dayEntries.map(([day, val], i) => {
          const expH = (val.exp / maxVal) * 100;
          const incH = (val.inc / maxVal) * 100;
          return `<div class="chart-bar" style="display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:6px;">
            ${incH > 0 ? `<div style="width:100%;height:${incH * 0.4}%;background:var(--mint);border-radius:2px 2px 0 0;"></div>` : ''}
            ${expH > 0 ? `<div style="width:100%;height:${expH * 0.4}%;background:var(--sakura);border-radius:2px 2px 0 0;"></div>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div style="display:flex;gap:12px;margin-top:10px;font-size:11px;color:var(--text-light);">
        <span><span style="display:inline-block;width:8px;height:8px;background:var(--mint);border-radius:2px;margin-right:4px;"></span>收入</span>
        <span><span style="display:inline-block;width:8px;height:8px;background:var(--sakura);border-radius:2px;margin-right:4px;"></span>支出</span>
      </div>
    `;
  }

  // ====== Helper: Recent transactions ======
  function renderRecentTransactions(limit) {
    const sorted = expenses.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, limit);
    if (sorted.length === 0) return '<p style="color:var(--text-light);text-align:center;padding:20px;">还没有交易记录</p>';
    return `<table class="table">
      <thead><tr><th>日期</th><th>类型</th><th>分类</th><th class="num-right">金额</th></tr></thead>
      <tbody>
        ${sorted.map(e => `<tr>
          <td>${App.formatDate(e.date)}</td>
          <td>${e.type === 'income' ? '<span class="tag tag-green">收入</span>' : '<span class="tag tag-red">支出</span>'}</td>
          <td>${e.category}</td>
          <td class="num-right" style="font-weight:700;color:${e.type === 'income' ? '#6FBE7E' : '#E87E9A'};">${e.type === 'income' ? '+' : '-'}${App.formatMoney(e.amount)}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }

  // ====== Expense list ======
  function renderExpenseList() {
    const tbody = document.querySelector('#expense-list');
    if (!tbody) return;
    const sorted = expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (sorted.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">💰</div><p>还没有记录，点击上方按钮记一笔吧</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = sorted.map(e => {
      const account = accounts.find(a => a.id === e.accountId);
      return `<tr>
        <td>${App.formatDate(e.date)}</td>
        <td>${e.type === 'income' ? '<span class="tag tag-green">收入</span>' : '<span class="tag tag-red">支出</span>'}</td>
        <td><span class="tag ${e.type === 'income' ? 'tag-green' : 'tag-blue'}">${e.category}</span></td>
        <td>${account ? account.name : e.paymentMethod || '-'}</td>
        <td>${e.details || '-'}</td>
        <td class="num-right" style="font-weight:700;color:${e.type === 'income' ? '#6FBE7E' : '#E87E9A'};">${e.type === 'income' ? '+' : '-'}${App.formatMoney(e.amount)}</td>
        <td><button class="action-btn" onclick="Finance.deleteExpense('${e.id}')">🗑️</button></td>
      </tr>`;
    }).join('');
  }

  // ====== Accounts grid ======
  function renderAccountsGrid() {
    const grid = document.querySelector('#accounts-grid');
    if (!grid) return;
    if (accounts.length === 0) {
      grid.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">👛</div><p>还没有账户，新建一个开始管理吧</p></div></div>`;
      return;
    }
    grid.innerHTML = accounts.map(a => `
      <div class="card" style="background:${accountColors[a.color] || 'var(--card-solid)'};">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;">
          <div>
            <div style="font-size:28px;">${accountTypeIcons[a.type] || '💰'}</div>
            <div style="font-size:15px;font-weight:700;margin-top:4px;">${a.name}</div>
            <div style="font-size:11px;color:var(--text-secondary);">${a.type === 'wallet' ? '电子钱包' : a.type === 'bank' ? '银行卡' : a.type === 'card' ? '信用卡' : a.type === 'cash' ? '现金' : '储蓄账户'}</div>
          </div>
          <div>
            <button class="action-btn" onclick="Finance.editAccount('${a.id}')">✏️</button>
            <button class="action-btn" onclick="Finance.deleteAccount('${a.id}')">🗑️</button>
          </div>
        </div>
        <div style="font-size:22px;font-weight:800;margin-top:12px;color:${a.balance >= 0 ? 'var(--text)' : '#E87E9A'};">
          ${App.formatMoney(a.balance)}
        </div>
      </div>
    `).join('');
  }

  // ====== Charts tab ======
  function renderCharts() {
    const label = document.querySelector('#charts-month-label');
    const content = document.querySelector('#charts-content');
    if (!label || !content) return;
    label.textContent = App.getMonthLabel(viewMonth);

    const monthExpenses = expenses.filter(e => e.type !== 'income' && e.date && e.date.startsWith(viewMonth));
    const monthIncome = expenses.filter(e => e.type === 'income' && e.date && e.date.startsWith(viewMonth));
    const totalExp = monthExpenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalInc = monthIncome.reduce((s, e) => s + Number(e.amount), 0);

    if (monthExpenses.length === 0 && monthIncome.length === 0) {
      content.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">📈</div><p>${App.getMonthLabel(viewMonth)} 暂无收支记录</p></div></div>`;
      return;
    }

    // 按日趋势
    const daysInMonth = new Date(parseInt(viewMonth.split('-')[0]), parseInt(viewMonth.split('-')[1]), 0).getDate();
    const byDay = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${viewMonth}-${String(d).padStart(2,'0')}`;
      byDay[d] = { exp: 0, inc: 0 };
    }
    monthExpenses.forEach(e => { const d = parseInt(e.date.split('-')[2]); if (byDay[d]) byDay[d].exp += Number(e.amount); });
    monthIncome.forEach(e => { const d = parseInt(e.date.split('-')[2]); if (byDay[d]) byDay[d].inc += Number(e.amount); });
    const maxVal = Math.max(...Object.values(byDay).map(v => Math.max(v.exp, v.inc)), 1);

    // 按分类
    const expByCat = {};
    monthExpenses.forEach(e => { expByCat[e.category] = (expByCat[e.category] || 0) + Number(e.amount); });
    const incByCat = {};
    monthIncome.forEach(e => { incByCat[e.category] = (incByCat[e.category] || 0) + Number(e.amount); });

    content.innerHTML = `
      <div class="summary-row">
        <div class="summary-item"><div class="label">月度收入</div><div class="value" style="color:#6FBE7E;">${App.formatMoney(totalInc)}</div></div>
        <div class="summary-item"><div class="label">月度支出</div><div class="value" style="color:#E87E9A;">${App.formatMoney(totalExp)}</div></div>
        <div class="summary-item"><div class="label">月度结余</div><div class="value" style="color:${totalInc - totalExp >= 0 ? '#6FBE7E' : '#E87E9A'};">${App.formatMoney(totalInc - totalExp)}</div></div>
      </div>

      <div class="card">
        <div class="card-title">📊 每日收支趋势</div>
        <div class="chart-container" style="height:180px;">
          ${Object.entries(byDay).map(([day, val]) => {
            const expH = (val.exp / maxVal) * 100;
            const incH = (val.inc / maxVal) * 100;
            return `<div class="chart-bar" style="display:flex;flex-direction:column;justify-content:flex-end;height:100%;">
              ${incH > 0 ? `<div style="width:60%;height:${incH * 0.45}%;background:var(--mint);border-radius:3px 3px 0 0;margin:0 auto;"></div>` : ''}
              ${expH > 0 ? `<div style="width:60%;height:${expH * 0.45}%;background:var(--sakura);border-radius:3px 3px 0 0;margin:0 auto;"></div>` : ''}
              <div class="bar-label">${day}</div>
            </div>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:16px;margin-top:30px;font-size:12px;color:var(--text-secondary);">
          <span><span style="display:inline-block;width:10px;height:10px;background:var(--mint);border-radius:3px;margin-right:4px;"></span>收入</span>
          <span><span style="display:inline-block;width:10px;height:10px;background:var(--sakura);border-radius:3px;margin-right:4px;"></span>支出</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📋 支出分类分析</div>
          ${Object.entries(expByCat).sort((a,b) => b[1]-a[1]).map(([cat, amt]) => {
            const pct = totalExp > 0 ? (amt / totalExp) * 100 : 0;
            return `<div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                <span style="font-size:13px;font-weight:600;">${cat}</span>
                <span style="font-size:13px;font-weight:700;">${App.formatMoney(amt)} <span style="color:var(--text-light);font-weight:400;">${pct.toFixed(1)}%</span></span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:var(--sakura);"></div></div>
            </div>`;
          }).join('')}
        </div>
        <div class="card">
          <div class="card-title">💰 收入分类分析</div>
          ${Object.keys(incByCat).length === 0 ? '<p style="color:var(--text-light);">本月暂无收入</p>' : Object.entries(incByCat).sort((a,b) => b[1]-a[1]).map(([cat, amt]) => {
            const pct = totalInc > 0 ? (amt / totalInc) * 100 : 0;
            return `<div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                <span style="font-size:13px;font-weight:600;">${cat}</span>
                <span style="font-size:13px;font-weight:700;">${App.formatMoney(amt)} <span style="color:var(--text-light);font-weight:400;">${pct.toFixed(1)}%</span></span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:var(--mint);"></div></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ====== Savings rendering ======
  async function renderSavings(allSavings) {
    const wrap = document.querySelector('#savings-list');
    if (!wrap) return;
    if (allSavings.length === 0) {
      wrap.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">🏦</div><p>还没有储蓄目标，新建一个开始攒钱吧</p></div></div>`;
      return;
    }
    const records = await App.DB.getAll(App.DB.STORES.savingsRecords);
    wrap.innerHTML = allSavings.map(s => {
      const sRecords = records.filter(r => r.savingsId === s.id);
      const actualSaved = sRecords.reduce((sum, r) => sum + (r.type === 'deposit' ? Number(r.amount) : -Number(r.amount)), 0);
      const pct = s.targetAmount > 0 ? Math.min(100, (actualSaved / s.targetAmount) * 100) : 0;
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
            <div>
              <span style="font-size:18px;">${s.icon || '🏦'}</span>
              <span style="font-size:16px;font-weight:700;margin-left:8px;">${s.name}</span>
            </div>
            <div>
              <button class="btn btn-success btn-sm" onclick="Finance.addDeposit('${s.id}')">存入</button>
              <button class="btn btn-secondary btn-sm" onclick="Finance.editSavings('${s.id}')">编辑</button>
              <button class="action-btn" onclick="Finance.deleteSavings('${s.id}')">🗑️</button>
            </div>
          </div>
          <div class="grid-3" style="margin-bottom:12px;">
            <div class="summary-item"><div class="label">目标</div><div class="value">${App.formatMoney(s.targetAmount)}</div></div>
            <div class="summary-item"><div class="label">已存</div><div class="value" style="color:#6FBE7E;">${App.formatMoney(actualSaved)}</div></div>
            <div class="summary-item"><div class="label">还需</div><div class="value" style="color:#E8B856;">${App.formatMoney(Math.max(0, s.targetAmount - actualSaved))}</div></div>
          </div>
          <div class="progress-wrap">
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${pct >= 100 ? '#6FBE7E' : 'var(--accent)'};"></div></div>
            <div class="progress-text">进度 ${pct.toFixed(1)}% ${pct >= 100 ? '🎉 目标达成！' : ''}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ====== Transaction modal ======
  function openTransactionModal(type) {
    const isIncome = type === 'income';
    const categories = isIncome ? getIncomeCategories() : getCategories();
    const title = isIncome ? '记一笔收入' : '记一笔支出';

    App.openModal(title, `
      <div class="form-group">
        <label class="form-label">日期</label>
        <input type="date" class="input" id="exp-date" value="${App.getTodayStr()}">
      </div>
      <div class="form-group">
        <label class="form-label">${isIncome ? '收入' : '支出'}金额</label>
        <input type="number" class="input" id="exp-amount" placeholder="0.00" step="0.01" min="0">
      </div>
      <div class="form-group">
        <label class="form-label">分类</label>
        <select class="select" id="exp-category">
          ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">账户</label>
        <select class="select" id="exp-account">
          ${accounts.map(a => `<option value="${a.id}">${accountTypeIcons[a.type] || '💰'} ${a.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">明细</label>
        <textarea class="textarea" id="exp-details" placeholder="简单写一下..."></textarea>
      </div>
    `, async () => {
      const date = document.querySelector('#exp-date').value;
      const amount = parseFloat(document.querySelector('#exp-amount').value);
      const category = document.querySelector('#exp-category').value;
      const accountId = document.querySelector('#exp-account').value;
      const details = document.querySelector('#exp-details').value;

      if (!amount || amount <= 0) { App.toast('请输入有效金额', 'error'); return; }

      await App.DB.add(App.DB.STORES.expenses, { date, amount, category, accountId, details, type: isIncome ? 'income' : 'expense' });

      // Update account balance
      const account = accounts.find(a => a.id === accountId);
      if (account) {
        account.balance = Number(account.balance || 0) + (isIncome ? amount : -amount);
        await App.DB.update(App.DB.STORES.financeAccounts, account);
      }

      App.closeModal();
      App.toast(isIncome ? '收入已记录' : '支出已记录', 'success');
      expenses = await App.DB.getAll(App.DB.STORES.expenses);
      accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
      render();
    });
  }

  // ====== Account modal ======
  function openAccountModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? accounts.find(a => a.id === id) : null;
    const types = [
      { v: 'wallet', label: '👛 电子钱包' },
      { v: 'bank', label: '🏦 银行卡' },
      { v: 'card', label: '💳 信用卡' },
      { v: 'cash', label: '💵 现金' },
      { v: 'savings', label: '🏦 储蓄账户' },
    ];
    const colors = [
      { v: 'mint', label: '薄荷绿' },
      { v: 'sakura', label: '樱花粉' },
      { v: 'vanilla', label: '香草黄' },
      { v: 'lavender', label: '薰衣草紫' },
      { v: 'sky', label: '天空蓝' },
    ];

    App.openModal(isEdit ? '编辑账户' : '新建账户', `
      <div class="form-group">
        <label class="form-label">账户名称</label>
        <input type="text" class="input" id="acc-name" placeholder="如：微信钱包、招行储蓄卡..." value="${existing ? existing.name : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">账户类型</label>
        <select class="select" id="acc-type">
          ${types.map(t => `<option value="${t.v}" ${existing && existing.type === t.v ? 'selected' : ''}>${t.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">卡片颜色</label>
        <select class="select" id="acc-color">
          ${colors.map(c => `<option value="${c.v}" ${existing && existing.color === c.v ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">初始余额</label>
        <input type="number" class="input" id="acc-balance" placeholder="0.00" step="0.01" value="${existing ? existing.balance || 0 : 0}">
      </div>
    `, async () => {
      const name = document.querySelector('#acc-name').value.trim();
      const type = document.querySelector('#acc-type').value;
      const color = document.querySelector('#acc-color').value;
      const balance = parseFloat(document.querySelector('#acc-balance').value) || 0;
      if (!name) { App.toast('请输入账户名称', 'error'); return; }
      if (isEdit) {
        existing.name = name; existing.type = type; existing.color = color; existing.balance = balance;
        await App.DB.update(App.DB.STORES.financeAccounts, existing);
        App.toast('账户已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.financeAccounts, { name, type, color, balance });
        App.toast('账户已创建', 'success');
      }
      App.closeModal();
      accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
      render();
    });
  }

  // ====== Transfer modal ======
  function openTransferModal() {
    if (accounts.length < 2) { App.toast('至少需要2个账户才能转账', 'error'); return; }
    App.openModal('账户转账', `
      <div class="form-group">
        <label class="form-label">日期</label>
        <input type="date" class="input" id="tr-date" value="${App.getTodayStr()}">
      </div>
      <div class="form-group">
        <label class="form-label">转出账户</label>
        <select class="select" id="tr-from">
          ${accounts.map(a => `<option value="${a.id}">${accountTypeIcons[a.type] || '💰'} ${a.name} (${App.formatMoney(a.balance)})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">转入账户</label>
        <select class="select" id="tr-to">
          ${accounts.map(a => `<option value="${a.id}">${accountTypeIcons[a.type] || '💰'} ${a.name} (${App.formatMoney(a.balance)})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">转账金额</label>
        <input type="number" class="input" id="tr-amount" placeholder="0.00" step="0.01" min="0">
      </div>
      <div class="form-group">
        <label class="form-label">备注</label>
        <input type="text" class="input" id="tr-notes" placeholder="（可选）">
      </div>
    `, async () => {
      const date = document.querySelector('#tr-date').value;
      const fromId = document.querySelector('#tr-from').value;
      const toId = document.querySelector('#tr-to').value;
      const amount = parseFloat(document.querySelector('#tr-amount').value);
      const notes = document.querySelector('#tr-notes').value.trim();
      if (fromId === toId) { App.toast('转出和转入不能是同一个账户', 'error'); return; }
      if (!amount || amount <= 0) { App.toast('请输入有效金额', 'error'); return; }

      const fromAcc = accounts.find(a => a.id === fromId);
      const toAcc = accounts.find(a => a.id === toId);
      fromAcc.balance = Number(fromAcc.balance) - amount;
      toAcc.balance = Number(toAcc.balance) + amount;
      await App.DB.update(App.DB.STORES.financeAccounts, fromAcc);
      await App.DB.update(App.DB.STORES.financeAccounts, toAcc);
      await App.DB.add(App.DB.STORES.financeTransfers, { date, fromAccountId: fromId, toAccountId: toId, amount, notes });

      App.closeModal();
      App.toast('转账成功', 'success');
      accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
      transfers = await App.DB.getAll(App.DB.STORES.financeTransfers);
      render();
    });
  }

  // ====== Settings modal ======
  function openSettingsModal() {
    const cats = getCategories();
    const incCats = getIncomeCategories();
    App.openModal('自定义分类', `
      <div class="form-group">
        <label class="form-label">支出分类（每行一个）</label>
        <textarea class="textarea" id="settings-categories" style="min-height:100px;">${cats.join('\n')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">收入分类（每行一个）</label>
        <textarea class="textarea" id="settings-income-categories" style="min-height:80px;">${incCats.join('\n')}</textarea>
      </div>
    `, async () => {
      const newCats = document.querySelector('#settings-categories').value.split('\n').map(s => s.trim()).filter(Boolean);
      const newIncCats = document.querySelector('#settings-income-categories').value.split('\n').map(s => s.trim()).filter(Boolean);
      App.DB.lsSet('financeCategories', newCats);
      App.DB.lsSet('financeIncomeCategories', newIncCats);
      App.closeModal();
      App.toast('设置已保存', 'success');
    });
  }

  // ====== Savings modal ======
  function openSavingsModal(id) {
    const isEdit = !!id;
    let existing = null;
    if (isEdit) existing = savings.find(s => s.id === id);
    const icons = ['🏦', '✈️', '📱', '💻', '🏠', '🚗', '💍', '🎓', '🎁', '💰'];

    App.openModal(isEdit ? '编辑储蓄目标' : '新建储蓄目标', `
      <div class="form-group">
        <label class="form-label">图标</label>
        <select class="select" id="sav-icon">${icons.map(ic => `<option value="${ic}" ${existing && existing.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label class="form-label">储蓄名称</label>
        <input type="text" class="input" id="sav-name" placeholder="换新手机、旅行基金..." value="${existing ? existing.name : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">目标金额</label>
        <input type="number" class="input" id="sav-target" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.targetAmount : ''}">
      </div>
    `, async () => {
      const icon = document.querySelector('#sav-icon').value;
      const name = document.querySelector('#sav-name').value.trim();
      const targetAmount = parseFloat(document.querySelector('#sav-target').value);
      if (!name) { App.toast('请输入储蓄名称', 'error'); return; }
      if (!targetAmount || targetAmount <= 0) { App.toast('请输入有效金额', 'error'); return; }
      if (isEdit) {
        existing.icon = icon; existing.name = name; existing.targetAmount = targetAmount;
        await App.DB.update(App.DB.STORES.savings, existing);
        App.toast('储蓄目标已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.savings, { icon, name, targetAmount });
        App.toast('储蓄目标已创建', 'success');
      }
      App.closeModal();
      savings = await App.DB.getAll(App.DB.STORES.savings);
      render();
    });
  }

  // Month shift
  function shiftMonth(monthStr, delta) {
    let [y, m] = monthStr.split('-').map(Number);
    m += delta;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    return `${y}-${String(m).padStart(2, '0')}`;
  }

  render();

  // Expose for inline events
  window.Finance = {
    async deleteExpense(id) {
      if (!confirm('确定删除这条记录？')) return;
      // Reverse account balance change
      const exp = expenses.find(e => e.id === id);
      if (exp && exp.accountId) {
        const acc = accounts.find(a => a.id === exp.accountId);
        if (acc) {
          acc.balance = Number(acc.balance) + (exp.type === 'income' ? -exp.amount : exp.amount);
          await App.DB.update(App.DB.STORES.financeAccounts, acc);
        }
      }
      await App.DB.delete(App.DB.STORES.expenses, id);
      App.toast('已删除', 'success');
      expenses = await App.DB.getAll(App.DB.STORES.expenses);
      accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
      render();
    },
    editAccount(id) { openAccountModal(id); },
    async deleteAccount(id) {
      if (!confirm('确定删除这个账户？关联的交易记录中的账户信息会被清空。')) return;
      await App.DB.delete(App.DB.STORES.financeAccounts, id);
      App.toast('账户已删除', 'success');
      accounts = await App.DB.getAll(App.DB.STORES.financeAccounts);
      render();
    },
    editSavings(id) { openSavingsModal(id); },
    async deleteSavings(id) {
      if (!confirm('确定删除这个储蓄目标？')) return;
      await App.DB.delete(App.DB.STORES.savings, id);
      const records = await App.DB.getAll(App.DB.STORES.savingsRecords);
      for (const r of records.filter(r => r.savingsId === id)) {
        await App.DB.delete(App.DB.STORES.savingsRecords, r.id);
      }
      App.toast('已删除', 'success');
      savings = await App.DB.getAll(App.DB.STORES.savings);
      render();
    },
    async addDeposit(id) {
      App.openModal('存入金额', `
        <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="dep-date" value="${App.getTodayStr()}"></div>
        <div class="form-group"><label class="form-label">存入金额</label><input type="number" class="input" id="dep-amount" placeholder="0.00" step="0.01" min="0"></div>
        <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="dep-note" placeholder="（可选）"></div>
      `, async () => {
        const date = document.querySelector('#dep-date').value;
        const amount = parseFloat(document.querySelector('#dep-amount').value);
        const note = document.querySelector('#dep-note').value;
        if (!amount || amount <= 0) { App.toast('请输入有效金额', 'error'); return; }
        await App.DB.add(App.DB.STORES.savingsRecords, { savingsId: id, date, amount, type: 'deposit', note });
        App.closeModal();
        App.toast('已存入', 'success');
        render();
      });
    }
  };
});
