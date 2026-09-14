/**
 * learning.js — 学习计划模块
 * 功能：每日学习计划 / 按科目分类 / 进度追踪
 */

App.registerModule('learning', async (container) => {
  let plans = await App.DB.getAll(App.DB.STORES.learningPlans);
  let currentSubject = 'all';

  // 从 localStorage 加载自定义科目，如果没有用默认
  const defaultSubjects = [
    { id: 'math', name: '数学', icon: '🔢' },
    { id: 'chinese', name: '语文', icon: '📝' },
    { id: 'english_sub', name: '英语(学科)', icon: '📖' },
    { id: 'physics', name: '物理', icon: '⚛️' },
    { id: 'chemistry', name: '化学', icon: '🧪' },
    { id: 'biology', name: '生物', icon: '🧬' },
    { id: 'history', name: '历史', icon: '🏛️' },
    { id: 'geography', name: '地理', icon: '🗺️' },
    { id: 'politics', name: '政治', icon: '📋' },
    { id: 'other_sub', name: '其他', icon: '📌' },
  ];
  let customSubjects = App.DB.lsGet('learningSubjects', null);
  let subjects = [{ id: 'all', name: '全部', icon: '📚' }, ...(customSubjects || defaultSubjects)];

  function openSubjectSettings() {
    const lines = (customSubjects || defaultSubjects).map(s => `${s.icon} ${s.name}`).join('\n');
    App.openModal('自定义科目（每行一个，格式：图标 科目名）', `
      <div class="form-group">
        <label class="form-label">科目列表</label>
        <textarea class="textarea" id="subject-settings" style="min-height:140px;">${lines}</textarea>
        <p style="font-size:12px;color:var(--text-light);margin-top:4px;">每行一个，格式如：🎨 美术</p>
      </div>
    `, async () => {
      const text = document.querySelector('#subject-settings').value.trim();
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      const newSubs = lines.map(l => {
        const match = l.match(/^(.+?)\s+(.+)$/);
        if (match) return { id: match[2] + '_' + Date.now().toString(36), name: match[2], icon: match[1] };
        return { id: l + '_' + Date.now().toString(36), name: l, icon: '📌' };
      });
      App.DB.lsSet('learningSubjects', newSubs);
      customSubjects = newSubs;
      subjects = [{ id: 'all', name: '全部', icon: '📚' }, ...newSubs];
      currentSubject = 'all';
      App.closeModal();
      App.toast('科目已更新', 'success');
      render();
    });
  }

  function subjectName(id) {
    const s = subjects.find(x => x.id === id);
    return s ? `${s.icon} ${s.name}` : id;
  }

  function render() {
    const filtered = currentSubject === 'all' ? plans : plans.filter(p => p.subject === currentSubject);
    const sorted = filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 统计各科目完成情况
    const todayStr = App.getTodayStr();
    const todayPlans = plans.filter(p => p.date === todayStr);
    const todayDone = todayPlans.filter(p => p.status === 'done').length;

    // 各科目进度
    const subjectStats = {};
    plans.forEach(p => {
      if (!subjectStats[p.subject]) subjectStats[p.subject] = { total: 0, done: 0 };
      subjectStats[p.subject].total++;
      if (p.status === 'done') subjectStats[p.subject].done++;
    });

    container.innerHTML = `
      <div class="summary-row">
        <div class="summary-item">
          <div class="label">今日学习计划</div>
          <div class="value">${todayPlans.length}</div>
        </div>
        <div class="summary-item">
          <div class="label">今日已完成</div>
          <div class="value" style="color:#00b894;">${todayDone}</div>
        </div>
        <div class="summary-item">
          <div class="label">总计划数</div>
          <div class="value">${plans.length}</div>
        </div>
      </div>

      <div class="filter-bar" style="justify-content:space-between;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${subjects.map(s => `
            <button class="btn ${currentSubject === s.id ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="Learning.filterSubject('${s.id}')">
              ${s.icon} ${s.name}
            </button>
          `).join('')}
        </div>
        <button class="btn btn-primary btn-sm" onclick="Learning.openAdd()">+ 添加学习计划</button>
        <button class="btn btn-secondary btn-sm" onclick="Learning.openSubjectSettings()">⚙️ 自定义科目</button>
      </div>

      ${sorted.length === 0 ? `
        <div class="card"><div class="empty-state"><div class="empty-icon">📚</div><p>还没有学习计划，添加一个开始学习吧</p></div></div>
      ` : `
        <div class="card">
          <table class="table">
            <thead>
              <tr>
                <th>日期</th>
                <th>科目</th>
                <th>学习内容</th>
                <th>状态</th>
                <th>用时</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map(p => `
                <tr>
                  <td>${App.formatDate(p.date)}</td>
                  <td><span class="tag tag-purple">${subjectName(p.subject)}</span></td>
                  <td style="max-width:200px;">${p.content}</td>
                  <td>
                    <span class="status status-${p.status === 'done' ? 'done' : p.status === 'progress' ? 'progress' : 'pending'}" style="cursor:pointer;" onclick="Learning.toggleStatus('${p.id}')">
                      ${p.status === 'done' ? '✅ 完成' : p.status === 'progress' ? '🔄 进行中' : '⏳ 待开始'}
                    </span>
                  </td>
                  <td>${p.duration ? p.duration + '分钟' : '-'}</td>
                  <td>
                    <button class="action-btn" onclick="Learning.edit('${p.id}')">✏️</button>
                    <button class="action-btn" onclick="Learning.delete('${p.id}')">🗑️</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}

      ${Object.keys(subjectStats).length > 0 ? `
        <div class="card">
          <div class="card-title">📊 科目进度总览</div>
          <div class="grid-2">
            ${Object.entries(subjectStats).map(([sid, stat]) => {
              const pct = stat.total > 0 ? (stat.done / stat.total) * 100 : 0;
              return `
                <div style="padding:8px 0;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                    <span style="font-size:14px;font-weight:600;">${subjectName(sid)}</span>
                    <span style="font-size:12px;color:var(--text-light);">${stat.done}/${stat.total}</span>
                  </div>
                  <div class="progress-bar">
                    <div class="progress-fill" style="width:${pct}%;background:${pct >= 100 ? '#00b894' : 'var(--c-learning)'};"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  render();

  window.Learning = {
    filterSubject(sid) {
      currentSubject = sid;
      render();
    },

    openSubjectSettings() {
      openSubjectSettings();
    },

    async toggleStatus(id) {
      const plan = plans.find(p => p.id === id);
      if (!plan) return;
      const order = ['pending', 'progress', 'done'];
      const next = order[(order.indexOf(plan.status) + 1) % order.length];
      plan.status = next;
      await App.DB.update(App.DB.STORES.learningPlans, plan);
      App.toast('状态已更新', 'success');
      plans = await App.DB.getAll(App.DB.STORES.learningPlans);
      render();
    },

    openAdd(id) {
      const isEdit = !!id;
      const existing = isEdit ? plans.find(p => p.id === id) : null;

      App.openModal(isEdit ? '编辑学习计划' : '添加学习计划', `
        <div class="form-group">
          <label class="form-label">日期</label>
          <input type="date" class="input" id="learn-date" value="${existing ? existing.date : App.getTodayStr()}">
        </div>
        <div class="form-group">
          <label class="form-label">科目</label>
          <select class="select" id="learn-subject">
            ${subjects.filter(s => s.id !== 'all').map(s => `<option value="${s.id}" ${existing && existing.subject === s.id ? 'selected' : ''}>${s.icon} ${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">学习内容</label>
          <textarea class="textarea" id="learn-content" placeholder="比如：复习函数章节，做3道大题...">${existing ? existing.content : ''}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">计划用时（分钟）</label>
          <input type="number" class="input" id="learn-duration" placeholder="0" min="0" value="${existing ? existing.duration || '' : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">状态</label>
          <select class="select" id="learn-status">
            <option value="pending" ${existing && existing.status === 'pending' ? 'selected' : ''}>⏳ 待开始</option>
            <option value="progress" ${existing && existing.status === 'progress' ? 'selected' : ''}>🔄 进行中</option>
            <option value="done" ${existing && existing.status === 'done' ? 'selected' : ''}>✅ 完成</option>
          </select>
        </div>
      `, async () => {
        const date = document.querySelector('#learn-date').value;
        const subject = document.querySelector('#learn-subject').value;
        const content = document.querySelector('#learn-content').value.trim();
        const duration = parseInt(document.querySelector('#learn-duration').value) || 0;
        const status = document.querySelector('#learn-status').value;

        if (!content) {
          App.toast('请输入学习内容', 'error');
          return;
        }

        if (isEdit) {
          existing.date = date;
          existing.subject = subject;
          existing.content = content;
          existing.duration = duration;
          existing.status = status;
          await App.DB.update(App.DB.STORES.learningPlans, existing);
          App.toast('学习计划已更新', 'success');
        } else {
          await App.DB.add(App.DB.STORES.learningPlans, { date, subject, content, duration, status });
          App.toast('学习计划已添加', 'success');
        }

        App.closeModal();
        plans = await App.DB.getAll(App.DB.STORES.learningPlans);
        render();
      });
    },

    edit(id) {
      this.openAdd(id);
    },

    async delete(id) {
      if (!confirm('确定删除这条学习计划？')) return;
      await App.DB.delete(App.DB.STORES.learningPlans, id);
      App.toast('已删除', 'success');
      plans = await App.DB.getAll(App.DB.STORES.learningPlans);
      render();
    }
  };
});
