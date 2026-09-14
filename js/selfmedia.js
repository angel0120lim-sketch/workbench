/**
 * selfmedia.js — 自媒体模块（开箱 + 追星方向）
 * 功能：内容计划表 / 账号数据追踪 / 素材灵感库 / 收入记录
 */

App.registerModule('selfmedia', async (container) => {
  let plans = await App.DB.getAll(App.DB.STORES.smPlans);
  let accounts = await App.DB.getAll(App.DB.STORES.smAccounts);
  let inspirations = await App.DB.getAll(App.DB.STORES.smInspirations);
  let incomes = await App.DB.getAll(App.DB.STORES.smIncome);
  let currentTab = 'plans';

  function render() {
    const totalIncome = incomes.reduce((s, i) => s + Number(i.amount), 0);
    const todayStr = App.getTodayStr();
    const pendingPlans = plans.filter(p => p.status !== 'done' && p.status !== 'published').length;
    const publishedCount = plans.filter(p => p.status === 'published').length;

    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#00cec9,#6c5ce7);margin-bottom:20px;padding:24px;">
        <h2 style="font-size:20px;margin-bottom:6px;">📱 自媒体运营中心</h2>
        <p style="font-size:13px;opacity:0.9;">开箱 · 追星内容 · 计划 · 数据 · 灵感 · 收入</p>
      </div>

      <div class="summary-row">
        <div class="summary-item"><div class="label">待发布计划</div><div class="value" style="color:#e67e22;">${pendingPlans}</div></div>
        <div class="summary-item"><div class="label">已发布</div><div class="value" style="color:#00b894;">${publishedCount}</div></div>
        <div class="summary-item"><div class="label">灵感数</div><div class="value">${inspirations.length}</div></div>
        <div class="summary-item"><div class="label">总收入</div><div class="value" style="color:var(--c-media);">${App.formatMoney(totalIncome)}</div></div>
      </div>

      <div class="tabs" id="sm-tabs">
        <div class="tab ${currentTab === 'plans' ? 'active' : ''}" data-tab="plans">📅 内容计划</div>
        <div class="tab ${currentTab === 'accounts' ? 'active' : ''}" data-tab="accounts">📊 账号数据</div>
        <div class="tab ${currentTab === 'inspirations' ? 'active' : ''}" data-tab="inspirations">💡 灵感库</div>
        <div class="tab ${currentTab === 'income' ? 'active' : ''}" data-tab="income">💵 收入记录</div>
      </div>

      <!-- 内容计划 -->
      <div class="tab-content ${currentTab === 'plans' ? 'active' : ''}" id="tab-plans">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="SelfMedia.openAddPlan()">+ 新建内容计划</button></div>
        ${plans.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">📅</div><p>还没有内容计划</p></div></div>` : `
          <div class="card">
            <table class="table">
              <thead><tr><th>主题</th><th>类型</th><th>拍摄日</th><th>发布日</th><th>平台</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${plans.sort((a,b)=>new Date(b.shootDate||0)-new Date(a.shootDate||0)).map(p => `
                  <tr>
                    <td style="font-weight:600;max-width:200px;">${p.title}</td>
                    <td><span class="tag ${p.type === 'unboxing' ? 'tag-blue' : 'tag-red'}">${p.type === 'unboxing' ? '📦 开箱' : '🌟 追星'}</span></td>
                    <td>${p.shootDate ? App.formatDate(p.shootDate) : '-'}</td>
                    <td>${p.publishDate ? App.formatDate(p.publishDate) : '-'}</td>
                    <td>${p.platform || '-'}</td>
                    <td><span class="status status-${p.status === 'published' ? 'done' : p.status === 'editing' ? 'progress' : 'pending'}" style="cursor:pointer;" onclick="SelfMedia.cyclePlanStatus('${p.id}')">${p.status === 'published' ? '✅ 已发布' : p.status === 'editing' ? '🔄 剪辑中' : p.status === 'filming' ? '🎬 拍摄中' : '⏳ 待拍摄'}</span></td>
                    <td><button class="action-btn" onclick="SelfMedia.editPlan('${p.id}')">✏️</button><button class="action-btn" onclick="SelfMedia.deletePlan('${p.id}')">🗑️</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- 账号数据 -->
      <div class="tab-content ${currentTab === 'accounts' ? 'active' : ''}" id="tab-accounts">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="SelfMedia.openAddAccount()">+ 记录数据</button></div>
        ${accounts.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">📊</div><p>还没有记录账号数据</p></div></div>` : `
          <div class="grid-2">
            ${[...new Set(accounts.map(a => a.platform))].map(platform => {
              const platformAccounts = accounts.filter(a => a.platform === platform).sort((a,b)=>new Date(b.recordDate)-new Date(a.recordDate));
              const latest = platformAccounts[0];
              const previous = platformAccounts[1];
              const followerDiff = previous ? latest.followers - previous.followers : 0;
              return `
                <div class="card">
                  <div class="card-title">${platform}</div>
                  <div style="display:flex;justify-content:space-around;text-align:center;margin-bottom:12px;">
                    <div><div style="font-size:11px;color:var(--text-light);">粉丝</div><div style="font-size:20px;font-weight:700;">${latest.followers || 0}</div>${followerDiff !== 0 ? `<div style="font-size:12px;color:${followerDiff > 0 ? '#00b894' : '#e84393'};">${followerDiff > 0 ? '+' : ''}${followerDiff}</div>` : ''}</div>
                    <div><div style="font-size:11px;color:var(--text-light);">播放</div><div style="font-size:20px;font-weight:700;">${latest.views || 0}</div></div>
                    <div><div style="font-size:11px;color:var(--text-light);">点赞</div><div style="font-size:20px;font-weight:700;">${latest.likes || 0}</div></div>
                  </div>
                  <details><summary style="cursor:pointer;font-size:12px;color:var(--text-secondary);">历史记录 (${platformAccounts.length})</summary>
                    ${platformAccounts.slice(0, 5).map(a => `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border);font-size:12px;"><span>${App.formatDate(a.recordDate)}</span><span>粉${a.followers} / 播${a.views} / 赞${a.likes}</span></div>`).join('')}
                  </details>
                  <div style="margin-top:8px;display:flex;gap:6px;">
                    ${platformAccounts.map(a => `<button class="action-btn" onclick="SelfMedia.deleteAccount('${a.id}')">🗑️</button>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- 灵感库 -->
      <div class="tab-content ${currentTab === 'inspirations' ? 'active' : ''}" id="tab-inspirations">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="SelfMedia.openAddInsp()">+ 记录灵感</button></div>
        ${inspirations.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">💡</div><p>还没有记录灵感</p></div></div>` : `
          <div class="grid-2">
            ${inspirations.sort((a,b)=>b.createdAt-a.createdAt).map(i => `
              <div class="inspiration-card" style="border-left-color:${i.type === 'unboxing' ? 'var(--c-learning)' : 'var(--c-fandom)'};">
                <div class="insp-type" style="color:${i.type === 'unboxing' ? 'var(--c-learning)' : 'var(--c-fandom)'};">${i.type === 'unboxing' ? '📦 开箱灵感' : '🌟 追星灵感'}</div>
                <div class="insp-title">${i.title}</div>
                ${i.notes ? `<div class="insp-notes">${i.notes}</div>` : ''}
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                  <span style="font-size:11px;color:var(--text-light);">${App.formatDate(i.date || App.getTodayStr())}</span>
                  <div><button class="action-btn" onclick="SelfMedia.editInsp('${i.id}')">✏️</button><button class="action-btn" onclick="SelfMedia.deleteInsp('${i.id}')">🗑️</button></div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <!-- 收入记录 -->
      <div class="tab-content ${currentTab === 'income' ? 'active' : ''}" id="tab-income">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="SelfMedia.openAddIncome()">+ 记录收入</button></div>
        ${incomes.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">💵</div><p>还没有记录收入</p></div></div>` : `
          <div class="card">
            <table class="table">
              <thead><tr><th>日期</th><th>来源</th><th>平台</th><th class="num-right">金额</th><th>备注</th><th>操作</th></tr></thead>
              <tbody>
                ${incomes.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(i => `
                  <tr>
                    <td>${App.formatDate(i.date)}</td>
                    <td style="font-weight:600;">${i.source}</td>
                    <td>${i.platform || '-'}</td>
                    <td class="num-right" style="color:#00b894;font-weight:600;">${App.formatMoney(i.amount)}</td>
                    <td>${i.notes || '-'}</td>
                    <td><button class="action-btn" onclick="SelfMedia.deleteIncome('${i.id}')">🗑️</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    // Tab切换
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`#tab-${tab.dataset.tab}`).classList.add('active');
      });
    });
  }

  render();

  // ========== 内容计划 ==========
  function openPlanModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? plans.find(p => p.id === id) : null;
    const platforms = ['小红书', '抖音', 'B站', '微博', '快手', 'YouTube', '其他'];
    const statuses = [
      { v: 'pending', label: '⏳ 待拍摄' },
      { v: 'filming', label: '🎬 拍摄中' },
      { v: 'editing', label: '🔄 剪辑中' },
      { v: 'published', label: '✅ 已发布' },
    ];

    App.openModal(isEdit ? '编辑内容计划' : '新建内容计划', `
      <div class="form-group"><label class="form-label">主题</label><input type="text" class="input" id="sm-title" placeholder="如：XX开箱测评、追星vlog..." value="${existing ? existing.title : ''}"></div>
      <div class="form-group"><label class="form-label">内容类型</label><select class="select" id="sm-type"><option value="unboxing" ${existing && existing.type === 'unboxing' ? 'selected' : ''}>📦 开箱</option><option value="fandom" ${existing && existing.type === 'fandom' ? 'selected' : ''}>🌟 追星</option></select></div>
      <div class="form-group"><label class="form-label">拍摄日期</label><input type="date" class="input" id="sm-shoot" value="${existing ? existing.shootDate || '' : ''}"></div>
      <div class="form-group"><label class="form-label">发布日期</label><input type="date" class="input" id="sm-publish" value="${existing ? existing.publishDate || '' : ''}"></div>
      <div class="form-group"><label class="form-label">发布平台</label><select class="select" id="sm-platform">${platforms.map(p=>`<option value="${p}" ${existing && existing.platform === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">状态</label><select class="select" id="sm-status">${statuses.map(s=>`<option value="${s.v}" ${existing && existing.status === s.v ? 'selected' : ''}>${s.label}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">备注</label><textarea class="textarea" id="sm-notes" placeholder="拍摄要点、素材清单等...">${existing ? existing.notes || '' : ''}</textarea></div>
    `, async () => {
      const title = document.querySelector('#sm-title').value.trim();
      const type = document.querySelector('#sm-type').value;
      const shootDate = document.querySelector('#sm-shoot').value;
      const publishDate = document.querySelector('#sm-publish').value;
      const platform = document.querySelector('#sm-platform').value;
      const status = document.querySelector('#sm-status').value;
      const notes = document.querySelector('#sm-notes').value.trim();
      if (!title) { App.toast('请输入主题', 'error'); return; }
      if (isEdit) {
        Object.assign(existing, { title, type, shootDate, publishDate, platform, status, notes });
        await App.DB.update(App.DB.STORES.smPlans, existing);
        App.toast('计划已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.smPlans, { title, type, shootDate, publishDate, platform, status, notes });
        App.toast('计划已创建', 'success');
      }
      App.closeModal();
      plans = await App.DB.getAll(App.DB.STORES.smPlans);
      render();
    });
  }

  // ========== 账号数据 ==========
  function openAccountModal() {
    const platforms = ['小红书', '抖音', 'B站', '微博', '快手', 'YouTube', '其他'];
    App.openModal('记录账号数据', `
      <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="ac-date" value="${App.getTodayStr()}"></div>
      <div class="form-group"><label class="form-label">平台</label><select class="select" id="ac-platform">${platforms.map(p=>`<option value="${p}">${p}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">粉丝数</label><input type="number" class="input" id="ac-followers" placeholder="0" min="0"></div>
      <div class="form-group"><label class="form-label">总播放量</label><input type="number" class="input" id="ac-views" placeholder="0" min="0"></div>
      <div class="form-group"><label class="form-label">总点赞数</label><input type="number" class="input" id="ac-likes" placeholder="0" min="0"></div>
    `, async () => {
      const date = document.querySelector('#ac-date').value;
      const platform = document.querySelector('#ac-platform').value;
      const followers = parseInt(document.querySelector('#ac-followers').value) || 0;
      const views = parseInt(document.querySelector('#ac-views').value) || 0;
      const likes = parseInt(document.querySelector('#ac-likes').value) || 0;
      await App.DB.add(App.DB.STORES.smAccounts, { recordDate: date, platform, followers, views, likes });
      App.closeModal();
      App.toast('数据已记录', 'success');
      accounts = await App.DB.getAll(App.DB.STORES.smAccounts);
      render();
    });
  }

  // ========== 灵感 ==========
  function openInspModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? inspirations.find(i => i.id === id) : null;
    App.openModal(isEdit ? '编辑灵感' : '记录灵感', `
      <div class="form-group"><label class="form-label">类型</label><select class="select" id="in-type"><option value="unboxing" ${existing && existing.type === 'unboxing' ? 'selected' : ''}>📦 开箱灵感</option><option value="fandom" ${existing && existing.type === 'fandom' ? 'selected' : ''}>🌟 追星灵感</option></select></div>
      <div class="form-group"><label class="form-label">标题</label><input type="text" class="input" id="in-title" placeholder="如：XX新品开箱、追星vlog创意..." value="${existing ? existing.title : ''}"></div>
      <div class="form-group"><label class="form-label">详细想法</label><textarea class="textarea" id="in-notes" placeholder="拍摄角度、内容框架、亮点想法...">${existing ? existing.notes || '' : ''}</textarea></div>
    `, async () => {
      const type = document.querySelector('#in-type').value;
      const title = document.querySelector('#in-title').value.trim();
      const notes = document.querySelector('#in-notes').value.trim();
      if (!title) { App.toast('请输入标题', 'error'); return; }
      if (isEdit) {
        existing.type = type; existing.title = title; existing.notes = notes;
        await App.DB.update(App.DB.STORES.smInspirations, existing);
        App.toast('灵感已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.smInspirations, { type, title, notes, date: App.getTodayStr() });
        App.toast('灵感已记录', 'success');
      }
      App.closeModal();
      inspirations = await App.DB.getAll(App.DB.STORES.smInspirations);
      render();
    });
  }

  // ========== 收入 ==========
  function openIncomeModal() {
    const platforms = ['小红书', '抖音', 'B站', '微博', '快手', 'YouTube', '其他'];
    const sources = ['广告合作', '带货佣金', '平台补贴', '打赏', '其他'];
    App.openModal('记录收入', `
      <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="ic-date" value="${App.getTodayStr()}"></div>
      <div class="form-group"><label class="form-label">来源</label><select class="select" id="ic-source">${sources.map(s=>`<option value="${s}">${s}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">平台</label><select class="select" id="ic-platform">${platforms.map(p=>`<option value="${p}">${p}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">金额</label><input type="number" class="input" id="ic-amount" placeholder="0.00" step="0.01" min="0"></div>
      <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="ic-notes" placeholder="（可选）"></div>
    `, async () => {
      const date = document.querySelector('#ic-date').value;
      const source = document.querySelector('#ic-source').value;
      const platform = document.querySelector('#ic-platform').value;
      const amount = parseFloat(document.querySelector('#ic-amount').value);
      const notes = document.querySelector('#ic-notes').value.trim();
      if (!amount || amount <= 0) { App.toast('请输入有效金额', 'error'); return; }
      await App.DB.add(App.DB.STORES.smIncome, { date, source, platform, amount, notes });
      App.closeModal();
      App.toast('收入已记录', 'success');
      incomes = await App.DB.getAll(App.DB.STORES.smIncome);
      render();
    });
  }

  window.SelfMedia = {
    openAddPlan: () => openPlanModal(),
    editPlan: (id) => openPlanModal(id),
    async cyclePlanStatus(id) {
      const p = plans.find(x => x.id === id);
      if (!p) return;
      const order = ['pending', 'filming', 'editing', 'published'];
      p.status = order[(order.indexOf(p.status) + 1) % order.length];
      await App.DB.update(App.DB.STORES.smPlans, p);
      plans = await App.DB.getAll(App.DB.STORES.smPlans);
      render();
    },
    async deletePlan(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.smPlans, id); App.toast('已删除','success'); plans = await App.DB.getAll(App.DB.STORES.smPlans); render(); },

    openAddAccount: () => openAccountModal(),
    async deleteAccount(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.smAccounts, id); App.toast('已删除','success'); accounts = await App.DB.getAll(App.DB.STORES.smAccounts); render(); },

    openAddInsp: () => openInspModal(),
    editInsp: (id) => openInspModal(id),
    async deleteInsp(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.smInspirations, id); App.toast('已删除','success'); inspirations = await App.DB.getAll(App.DB.STORES.smInspirations); render(); },

    openAddIncome: () => openIncomeModal(),
    async deleteIncome(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.smIncome, id); App.toast('已删除','success'); incomes = await App.DB.getAll(App.DB.STORES.smIncome); render(); }
  };
});
