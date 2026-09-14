/**
 * daily-plan.js — 每日计划模块 v2
 * 拆分为两个完全独立的区域：
 *   1. 今日待办事项 (To-Dos) — 可爱勾号样式
 *   2. 工作时长追踪 (Work Hours Tracker) — 独立自由记录
 */

App.registerModule('daily', async (container) => {
  let tasks = await App.DB.getAll(App.DB.STORES.dailyTasks);
  let workEntries = await App.DB.getAll(App.DB.STORES.workEntries);
  let currentTab = 'todos';
  let filterDate = 'all';
  let filterTag = 'all';
  let filterStatus = 'all';

  // 可爱勾号样式
  const checkSymbols = ['🌸', '💖', '⭐', '🌟', '💫', '🎀', '🦋', '🌷', '🍀', '🌈'];
  const doneSymbols = ['🌺', '💕', '✨', '🌟', '💫', '🎀', '🦋', '🌷', '🍀', '🌈'];

  // 从所有任务中提取标签
  function getAllTags() {
    const tags = new Set();
    tasks.forEach(t => { if (t.tag) tags.add(t.tag); });
    return Array.from(tags);
  }

  function getSymbolForTask(task) {
    if (!task.symbolIdx) {
      task.symbolIdx = Math.floor(Math.random() * checkSymbols.length);
    }
    return task.status === 'done' ? doneSymbols[task.symbolIdx] : checkSymbols[task.symbolIdx];
  }

  function render() {
    const todayStr = App.getTodayStr();
    const allTags = getAllTags();

    // 过滤待办
    let filtered = tasks;
    if (filterDate !== 'all') {
      if (filterDate === 'today') {
        filtered = filtered.filter(t => t.date === todayStr);
      } else {
        filtered = filtered.filter(t => t.date === filterDate);
      }
    }
    if (filterTag !== 'all') {
      filtered = filtered.filter(t => t.tag === filterTag);
    }
    if (filterStatus !== 'all') {
      filtered = filtered.filter(t => t.status === filterStatus);
    }

    const sorted = filtered.sort((a, b) => {
      if (a.status !== 'done' && b.status === 'done') return -1;
      if (a.status === 'done' && b.status !== 'done') return 1;
      return new Date(b.date) - new Date(a.date);
    });

    // 统计 - 待办
    const todayTasks = tasks.filter(t => t.date === todayStr);
    const todayDone = todayTasks.filter(t => t.status === 'done').length;

    // 统计 - 工作时长
    const todayWork = workEntries.filter(w => w.date === todayStr);
    const todayWorkMin = todayWork.reduce((s, w) => s + Number(w.duration || 0), 0);
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    const weekStr = `${weekStart.getFullYear()}-${String(weekStart.getMonth()+1).padStart(2,'0')}-${String(weekStart.getDate()).padStart(2,'0')}`;
    const weekWork = workEntries.filter(w => w.date >= weekStr);
    const weekWorkMin = weekWork.reduce((s, w) => s + Number(w.duration || 0), 0);

    container.innerHTML = `
      <div class="summary-row">
        <div class="summary-item">
          <div class="label">今日待办</div>
          <div class="value">${todayTasks.length}</div>
        </div>
        <div class="summary-item">
          <div class="label">今日已完成</div>
          <div class="value" style="color:#5BA873;">${todayDone} 🌸</div>
        </div>
        <div class="summary-item">
          <div class="label">今日工作时长</div>
          <div class="value">${Math.floor(todayWorkMin / 60)}h ${todayWorkMin % 60}m</div>
        </div>
        <div class="summary-item">
          <div class="label">本周工作时长</div>
          <div class="value" style="color:var(--c-daily);">${Math.floor(weekWorkMin / 60)}h ${weekWorkMin % 60}m</div>
        </div>
      </div>

      <div class="tabs" id="daily-tabs">
        <div class="tab ${currentTab === 'todos' ? 'active' : ''}" data-tab="todos">🌸 待办事项</div>
        <div class="tab ${currentTab === 'work' ? 'active' : ''}" data-tab="work">⏱ 工作时长</div>
      </div>

      <!-- ========== 待办事项 ========== -->
      <div class="tab-content ${currentTab === 'todos' ? 'active' : ''}" id="tab-todos">
        <div class="filter-bar" style="justify-content:space-between;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select class="select" style="width:auto;" onchange="DailyPlan.setFilter('date', this.value)">
              <option value="all">所有日期</option>
              <option value="today" ${filterDate === 'today' ? 'selected' : ''}>今天</option>
              ${[...new Set(tasks.map(t => t.date))].sort().reverse().map(d => `<option value="${d}" ${filterDate === d ? 'selected' : ''}>${App.formatDate(d)}</option>`).join('')}
            </select>
            <select class="select" style="width:auto;" onchange="DailyPlan.setFilter('tag', this.value)">
              <option value="all">所有标签</option>
              ${allTags.map(t => `<option value="${t}" ${filterTag === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
            <select class="select" style="width:auto;" onchange="DailyPlan.setFilter('status', this.value)">
              <option value="all">所有状态</option>
              <option value="pending" ${filterStatus === 'pending' ? 'selected' : ''}>🌷 待开始</option>
              <option value="progress" ${filterStatus === 'progress' ? 'selected' : ''}>💫 进行中</option>
              <option value="done" ${filterStatus === 'done' ? 'selected' : ''}>🌸 已完成</option>
            </select>
          </div>
          <button class="btn btn-primary btn-sm" onclick="DailyPlan.openAdd()">+ 新建待办</button>
        </div>

        ${sorted.length === 0 ? `
          <div class="card"><div class="empty-state"><div class="empty-icon">🌸</div><p>没有符合条件的待办事项 🌷</p></div></div>
        ` : `
          <div class="card">
            ${sorted.map(t => {
              const isToday = t.date === todayStr;
              const isDone = t.status === 'done';
              const symbol = getSymbolForTask(t);
              return `
                <div class="task-item" style="display:flex;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid var(--border);">
                  <div class="todo-check ${isDone ? 'checked' : ''}" onclick="DailyPlan.toggleStatus('${t.id}')" style="font-size:22px;">
                    ${symbol}
                  </div>
                  <div style="flex:1;">
                    <div style="font-size:15px;font-weight:${isDone ? '400' : '600'};text-decoration:${isDone ? 'line-through' : 'none'};color:${isDone ? 'var(--text-light)' : 'var(--text)'};">
                      ${t.name}
                    </div>
                    <div style="display:flex;gap:10px;margin-top:4px;font-size:12px;color:var(--text-light);">
                      <span>${isToday ? '今天' : App.formatDate(t.date)}</span>
                      ${t.tag ? `<span class="tag tag-purple">${t.tag}</span>` : ''}
                      ${t.status === 'progress' ? '<span class="tag tag-blue">💫 进行中</span>' : ''}
                    </div>
                  </div>
                  <div>
                    <button class="action-btn" onclick="DailyPlan.edit('${t.id}')">✏️</button>
                    <button class="action-btn" onclick="DailyPlan.delete('${t.id}')">🗑️</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- ========== 工作时长追踪 ========== -->
      <div class="tab-content ${currentTab === 'work' ? 'active' : ''}" id="tab-work">
        <div class="card">
          <div class="card-title">⏱ 工作时长记录</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">
            独立记录每天的工作时长，不限于待办事项。可自由添加任意日期的工作记录 🌟
          </p>
          <div class="filter-bar">
            <button class="btn btn-primary btn-sm" onclick="DailyPlan.openAddWork()">+ 记录工作时长</button>
            <button class="btn btn-secondary btn-sm" onclick="DailyPlan.quickClock()">⚡ 快速记录30分钟</button>
          </div>
          ${workEntries.length === 0 ? `
            <div class="empty-state"><div class="empty-icon">⏱</div><p>还没有工作时长记录，开始记录吧～ 💫</p></div>
          ` : `
            <table class="table">
              <thead><tr><th>日期</th><th>工作内容</th><th class="num-right">时长</th><th>操作</th></tr></thead>
              <tbody>
                ${workEntries.sort((a,b) => new Date(b.date) - new Date(a.date)).map(w => {
                  const isToday = w.date === todayStr;
                  return `<tr>
                    <td>${isToday ? '<span style="color:var(--c-daily);font-weight:700;">今天</span>' : App.formatDate(w.date)}</td>
                    <td>${w.description || '-'}</td>
                    <td class="num-right" style="font-weight:700;color:var(--c-daily);">
                      ${Math.floor(Number(w.duration) / 60) > 0 ? Math.floor(Number(w.duration) / 60) + 'h ' : ''}${Number(w.duration) % 60 > 0 ? (Number(w.duration) % 60) + 'm' : ''}
                    </td>
                    <td>
                      <button class="action-btn" onclick="DailyPlan.editWork('${w.id}')">✏️</button>
                      <button class="action-btn" onclick="DailyPlan.deleteWork('${w.id}')">🗑️</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
            <div style="margin-top:14px;padding:14px;background:var(--lavender);border-radius:var(--r-sm);text-align:center;">
              <span style="font-size:14px;color:var(--text-secondary);">总计工作时长</span>
              <span style="font-size:22px;font-weight:800;color:var(--c-daily);margin-left:8px;">
                ${Math.floor(workEntries.reduce((s,w) => s + Number(w.duration||0), 0) / 60)}h ${workEntries.reduce((s,w) => s + Number(w.duration||0), 0) % 60}m
              </span>
            </div>
          `}
        </div>
      </div>
    `;

    // Tab switching
    document.querySelectorAll('#daily-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        document.querySelectorAll('#daily-tabs .tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`#tab-${tab.dataset.tab}`).classList.add('active');
      });
    });
  }

  render();

  window.DailyPlan = {
    setFilter(type, val) {
      if (type === 'date') filterDate = val;
      if (type === 'tag') filterTag = val;
      if (type === 'status') filterStatus = val;
      render();
    },

    async toggleStatus(id) {
      const task = tasks.find(t => t.id === id);
      if (!task) return;
      const order = ['pending', 'progress', 'done'];
      task.status = order[(order.indexOf(task.status) + 1) % order.length];
      await App.DB.update(App.DB.STORES.dailyTasks, task);
      tasks = await App.DB.getAll(App.DB.STORES.dailyTasks);
      render();
    },

    openAdd(id) {
      const isEdit = !!id;
      const existing = isEdit ? tasks.find(t => t.id === id) : null;
      const allTags = getAllTags();

      App.openModal(isEdit ? '编辑待办' : '新建待办', `
        <div class="form-group">
          <label class="form-label">事项名称</label>
          <input type="text" class="input" id="task-name" placeholder="比如：完成报告、买菜..." value="${existing ? existing.name : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">执行日期</label>
          <input type="date" class="input" id="task-date" value="${existing ? existing.date : App.getTodayStr()}">
        </div>
        <div class="form-group">
          <label class="form-label">分类标签</label>
          <input type="text" class="input" id="task-tag" list="tag-list" placeholder="输入或选择标签" value="${existing ? existing.tag : ''}">
          <datalist id="tag-list">
            ${allTags.map(t => `<option value="${t}">`).join('')}
          </datalist>
        </div>
        <div class="form-group">
          <label class="form-label">状态</label>
          <select class="select" id="task-status">
            <option value="pending" ${existing && existing.status === 'pending' ? 'selected' : ''}>🌷 待开始</option>
            <option value="progress" ${existing && existing.status === 'progress' ? 'selected' : ''}>💫 进行中</option>
            <option value="done" ${existing && existing.status === 'done' ? 'selected' : ''}>🌸 已完成</option>
          </select>
        </div>
      `, async () => {
        const name = document.querySelector('#task-name').value.trim();
        const date = document.querySelector('#task-date').value;
        const tag = document.querySelector('#task-tag').value.trim();
        const status = document.querySelector('#task-status').value;

        if (!name) {
          App.toast('请输入事项名称', 'error');
          return;
        }

        if (isEdit) {
          existing.name = name;
          existing.date = date;
          existing.tag = tag;
          existing.status = status;
          await App.DB.update(App.DB.STORES.dailyTasks, existing);
          App.toast('待办已更新 🌸', 'success');
        } else {
          await App.DB.add(App.DB.STORES.dailyTasks, { name, date, tag, status });
          App.toast('待办已创建 🌷', 'success');
        }

        App.closeModal();
        tasks = await App.DB.getAll(App.DB.STORES.dailyTasks);
        render();
      });
    },

    edit(id) {
      this.openAdd(id);
    },

    async delete(id) {
      if (!confirm('确定删除这条待办？')) return;
      await App.DB.delete(App.DB.STORES.dailyTasks, id);
      App.toast('已删除', 'success');
      tasks = await App.DB.getAll(App.DB.STORES.dailyTasks);
      render();
    },

    // ====== 工作时长方法 ======
    openAddWork(id) {
      const isEdit = !!id;
      const existing = isEdit ? workEntries.find(w => w.id === id) : null;
      App.openModal(isEdit ? '编辑工作时长' : '记录工作时长', `
        <div class="form-group">
          <label class="form-label">日期</label>
          <input type="date" class="input" id="work-date" value="${existing ? existing.date : App.getTodayStr()}">
        </div>
        <div class="form-group">
          <label class="form-label">工作内容</label>
          <input type="text" class="input" id="work-desc" placeholder="比如：写报告、备课、整理资料..." value="${existing ? existing.description || '' : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">工作时长（分钟）</label>
          <input type="number" class="input" id="work-duration" placeholder="30" min="1" value="${existing ? existing.duration || '' : ''}">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('work-duration').value=30">⚡ 30min</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('work-duration').value=60">⏰ 1h</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('work-duration').value=90">🌟 1.5h</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('work-duration').value=120">💪 2h</button>
        </div>
      `, async () => {
        const date = document.querySelector('#work-date').value;
        const description = document.querySelector('#work-desc').value.trim();
        const duration = parseInt(document.querySelector('#work-duration').value) || 0;

        if (!duration || duration <= 0) { App.toast('请输入有效时长', 'error'); return; }

        if (isEdit) {
          existing.date = date;
          existing.description = description;
          existing.duration = duration;
          await App.DB.update(App.DB.STORES.workEntries, existing);
          App.toast('工作时长已更新 ⏱', 'success');
        } else {
          await App.DB.add(App.DB.STORES.workEntries, { date, description, duration });
          App.toast('工作时长已记录 ⏱', 'success');
        }

        App.closeModal();
        workEntries = await App.DB.getAll(App.DB.STORES.workEntries);
        render();
      });
    },

    editWork(id) {
      this.openAddWork(id);
    },

    async deleteWork(id) {
      if (!confirm('确定删除这条工作记录？')) return;
      await App.DB.delete(App.DB.STORES.workEntries, id);
      App.toast('已删除', 'success');
      workEntries = await App.DB.getAll(App.DB.STORES.workEntries);
      render();
    },

    async quickClock() {
      const todayStr = App.getTodayStr();
      await App.DB.add(App.DB.STORES.workEntries, { date: todayStr, description: '快速记录', duration: 30 });
      App.toast('已记录30分钟 ⚡', 'success');
      workEntries = await App.DB.getAll(App.DB.STORES.workEntries);
      render();
    }
  };
});
