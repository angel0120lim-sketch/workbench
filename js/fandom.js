/**
 * fandom.js — 追星模块（时代峰峻四代 王撸杰）
 * 功能：每日消息记录 / 链接收藏+笔记 / 周边购买记录
 */

App.registerModule('fandom', async (container) => {
  let newsList = await App.DB.getAll(App.DB.STORES.fandomNews);
  let linkList = await App.DB.getAll(App.DB.STORES.fandomLinks);
  let merchList = await App.DB.getAll(App.DB.STORES.merchPurchases);

  let currentTab = 'news';

  function render() {
    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#fd79a8,#fdcb6e);margin-bottom:20px;padding:24px;">
        <h2 style="font-size:20px;margin-bottom:6px;">🌟 时代峰峻四代 · 王撸杰追星空间</h2>
        <p style="font-size:13px;opacity:0.9;">记录每日动态、收藏精彩内容、追踪周边花费</p>
      </div>

      <div class="tabs" id="fandom-tabs">
        <div class="tab ${currentTab === 'news' ? 'active' : ''}" data-tab="news">📰 每日消息</div>
        <div class="tab ${currentTab === 'links' ? 'active' : ''}" data-tab="links">🔗 链接收藏</div>
        <div class="tab ${currentTab === 'merch' ? 'active' : ''}" data-tab="merch">🎁 周边购买</div>
      </div>

      <div class="tab-content ${currentTab === 'news' ? 'active' : ''}" id="tab-news">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Fandom.openAddNews()">+ 记录消息</button>
        </div>
        <div id="news-content"></div>
      </div>

      <div class="tab-content ${currentTab === 'links' ? 'active' : ''}" id="tab-links">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Fandom.openAddLink()">+ 收藏链接</button>
        </div>
        <div id="links-content"></div>
      </div>

      <div class="tab-content ${currentTab === 'merch' ? 'active' : ''}" id="tab-merch">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Fandom.openAddMerch()">+ 记录周边</button>
        </div>
        <div id="merch-content"></div>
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

    renderNews();
    renderLinks();
    renderMerch();
  }

  function renderNews() {
    const sorted = newsList.sort((a, b) => new Date(b.date) - new Date(a.date));
    const el = document.querySelector('#news-content');

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">📰</div><p>还没有记录消息，看到王撸杰的新动态就来记一笔吧</p></div></div>`;
      return;
    }

    // 按日期分组
    const grouped = {};
    sorted.forEach(n => {
      if (!grouped[n.date]) grouped[n.date] = [];
      grouped[n.date].push(n);
    });

    el.innerHTML = Object.entries(grouped).map(([date, items]) => `
      <div class="card">
        <div class="card-title">📅 ${App.formatDate(date)}</div>
        ${items.map(n => `
          <div style="padding:12px 0;border-bottom:1px solid var(--border);">
            <div style="font-size:14px;line-height:1.6;white-space:pre-wrap;">${n.content}</div>
            ${n.tags ? `<div style="margin-top:6px;">${n.tags.split(',').map(t => `<span class="tag tag-red" style="margin-right:4px;">${t.trim()}</span>`).join('')}</div>` : ''}
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
              <button class="action-btn" onclick="Fandom.editNews('${n.id}')">✏️</button>
              <button class="action-btn" onclick="Fandom.deleteNews('${n.id}')">🗑️</button>
            </div>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  function renderLinks() {
    const sorted = linkList.sort((a, b) => new Date(b.date) - new Date(a.date));
    const el = document.querySelector('#links-content');

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">🔗</div><p>还没有收藏链接，看到好内容就收藏起来吧</p></div></div>`;
      return;
    }

    el.innerHTML = `
      <div class="card">
        ${sorted.map(l => `
          <div class="merch-item" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div style="display:flex;align-items:center;gap:10px;width:100%;">
              <span style="font-size:20px;">🔗</span>
              <div style="flex:1;">
                <a href="${l.url}" target="_blank" style="font-size:14px;font-weight:600;color:var(--c-fandom);text-decoration:none;">${l.title || l.url}</a>
              </div>
              <span style="font-size:12px;color:var(--text-light);">${App.formatDate(l.date)}</span>
              <button class="action-btn" onclick="Fandom.deleteLink('${l.id}')">🗑️</button>
            </div>
            ${l.notes ? `<div style="font-size:13px;color:var(--text-secondary);padding:6px 12px;background:#fafbfc;border-radius:6px;width:100%;">${l.notes}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderMerch() {
    const sorted = merchList.sort((a, b) => new Date(b.date) - new Date(a.date));
    const el = document.querySelector('#merch-content');
    const totalSpent = merchList.reduce((s, m) => s + Number(m.price), 0);

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">🎁</div><p>还没有记录周边购买，买了什么周边就来记一笔吧</p></div></div>`;
      return;
    }

    // 按类别统计
    const byCategory = {};
    merchList.forEach(m => {
      const cat = m.category || '周边';
      byCategory[cat] = (byCategory[cat] || 0) + Number(m.price);
    });
    const maxCat = Math.max(...Object.values(byCategory), 1);

    // 按月统计
    const byMonth = {};
    merchList.forEach(m => {
      if (m.date) {
        const monthKey = m.date.substring(0, 7);
        byMonth[monthKey] = (byMonth[monthKey] || 0) + Number(m.price);
      }
    });
    const sortedMonths = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));
    const maxMonth = Math.max(...Object.values(byMonth), 1);

    el.innerHTML = `
      <div class="summary-row">
        <div class="summary-item">
          <div class="label">周边总花费</div>
          <div class="value" style="color:var(--c-fandom);">${App.formatMoney(totalSpent)}</div>
        </div>
        <div class="summary-item">
          <div class="label">购买件数</div>
          <div class="value">${merchList.length}</div>
        </div>
        <div class="summary-item">
          <div class="label">平均每件</div>
          <div class="value">${App.formatMoney(totalSpent / merchList.length)}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📊 各类别花费分析</div>
          ${Object.entries(byCategory).sort((a,b) => b[1]-a[1]).map(([cat, amt]) => {
            const pct = (amt / maxCat) * 100;
            const totalPct = (amt / totalSpent) * 100;
            return `<div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                <span style="font-size:13px;font-weight:600;"><span class="tag tag-red">${cat}</span></span>
                <span style="font-size:13px;font-weight:700;">${App.formatMoney(amt)} <span style="color:var(--text-light);font-weight:400;">${totalPct.toFixed(1)}%</span></span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:var(--c-fandom);"></div></div>
            </div>`;
          }).join('')}
        </div>

        <div class="card">
          <div class="card-title">📅 月度花费趋势</div>
          ${sortedMonths.length > 0 ? `
            <div class="chart-container" style="height:140px;">
              ${sortedMonths.map(([month, amt]) => {
                const h = (amt / maxMonth) * 100;
                return `<div class="chart-bar" style="background:var(--sakura);height:${h * 0.8}%;min-width:30px;border-radius:4px 4px 0 0;position:relative;">
                  <div class="bar-val">RM ${amt.toFixed(0)}</div>
                  <div class="bar-label">${month.split('-')[1]}月</div>
                </div>`;
              }).join('')}
            </div>
          ` : '<p style="color:var(--text-light);">暂无月度数据</p>'}
        </div>
      </div>

      <div class="card">
        <div class="card-title">📋 周边明细</div>
        <table class="table">
          <thead>
            <tr><th>日期</th><th>周边名称</th><th>类别</th><th class="num-right">价格</th><th>备注</th><th>操作</th></tr>
          </thead>
          <tbody>
            ${sorted.map(m => `
              <tr>
                <td>${App.formatDate(m.date)}</td>
                <td style="font-weight:600;">${m.item}</td>
                <td><span class="tag tag-red">${m.category || '周边'}</span></td>
                <td class="num-right" style="font-weight:600;color:var(--c-fandom);">${App.formatMoney(m.price)}</td>
                <td>${m.notes || '-'}</td>
                <td>
                  <button class="action-btn" onclick="Fandom.editMerch('${m.id}')">✏️</button>
                  <button class="action-btn" onclick="Fandom.deleteMerch('${m.id}')">🗑️</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  render();

  // ========== 消息相关 ==========
  function openNewsModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? newsList.find(n => n.id === id) : null;

    App.openModal(isEdit ? '编辑消息' : '记录消息', `
      <div class="form-group">
        <label class="form-label">日期</label>
        <input type="date" class="input" id="news-date" value="${existing ? existing.date : App.getTodayStr()}">
      </div>
      <div class="form-group">
        <label class="form-label">消息内容</label>
        <textarea class="textarea" id="news-content-input" placeholder="记录王撸杰的动态、行程、发言等..." style="min-height:120px;">${existing ? existing.content : ''}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">标签（逗号分隔）</label>
        <input type="text" class="input" id="news-tags" placeholder="如：行程,直拍,舞台" value="${existing ? existing.tags || '' : ''}">
      </div>
    `, async () => {
      const date = document.querySelector('#news-date').value;
      const content = document.querySelector('#news-content-input').value.trim();
      const tags = document.querySelector('#news-tags').value.trim();

      if (!content) {
        App.toast('请输入消息内容', 'error');
        return;
      }

      if (isEdit) {
        existing.date = date;
        existing.content = content;
        existing.tags = tags;
        await App.DB.update(App.DB.STORES.fandomNews, existing);
        App.toast('消息已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.fandomNews, { date, content, tags });
        App.toast('消息已记录', 'success');
      }

      App.closeModal();
      newsList = await App.DB.getAll(App.DB.STORES.fandomNews);
      renderNews();
    });
  }

  function openLinkModal() {
    App.openModal('收藏链接', `
      <div class="form-group">
        <label class="form-label">日期</label>
        <input type="date" class="input" id="link-date" value="${App.getTodayStr()}">
      </div>
      <div class="form-group">
        <label class="form-label">链接</label>
        <input type="url" class="input" id="link-url" placeholder="粘贴微博/小红书等链接">
      </div>
      <div class="form-group">
        <label class="form-label">标题</label>
        <input type="text" class="input" id="link-title" placeholder="简单写个标题">
      </div>
      <div class="form-group">
        <label class="form-label">我的笔记</label>
        <textarea class="textarea" id="link-notes" placeholder="记录你的想法..."></textarea>
      </div>
    `, async () => {
      const date = document.querySelector('#link-date').value;
      const url = document.querySelector('#link-url').value.trim();
      const title = document.querySelector('#link-title').value.trim();
      const notes = document.querySelector('#link-notes').value.trim();

      if (!url) {
        App.toast('请输入链接', 'error');
        return;
      }

      await App.DB.add(App.DB.STORES.fandomLinks, { date, url, title, notes });
      App.closeModal();
      App.toast('链接已收藏', 'success');
      linkList = await App.DB.getAll(App.DB.STORES.fandomLinks);
      renderLinks();
    });
  }

  function openMerchModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? merchList.find(m => m.id === id) : null;
    const categories = ['小卡', '海报', '专辑', '周边服饰', '应援棒', '杂志', '票务', '其他'];

    App.openModal(isEdit ? '编辑周边' : '记录周边购买', `
      <div class="form-group">
        <label class="form-label">日期</label>
        <input type="date" class="input" id="merch-date" value="${existing ? existing.date : App.getTodayStr()}">
      </div>
      <div class="form-group">
        <label class="form-label">周边名称</label>
        <input type="text" class="input" id="merch-item" placeholder="比如：王撸杰生日小卡、应援棒..." value="${existing ? existing.item : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">类别</label>
        <select class="select" id="merch-category">
          ${categories.map(c => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">价格</label>
        <input type="number" class="input" id="merch-price" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.price : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">备注</label>
        <input type="text" class="input" id="merch-notes" placeholder="（可选）购买渠道、状态等" value="${existing ? existing.notes || '' : ''}">
      </div>
    `, async () => {
      const date = document.querySelector('#merch-date').value;
      const item = document.querySelector('#merch-item').value.trim();
      const category = document.querySelector('#merch-category').value;
      const price = parseFloat(document.querySelector('#merch-price').value);
      const notes = document.querySelector('#merch-notes').value.trim();

      if (!item) {
        App.toast('请输入周边名称', 'error');
        return;
      }
      if (!price || price <= 0) {
        App.toast('请输入有效价格', 'error');
        return;
      }

      if (isEdit) {
        existing.date = date;
        existing.item = item;
        existing.category = category;
        existing.price = price;
        existing.notes = notes;
        await App.DB.update(App.DB.STORES.merchPurchases, existing);
        App.toast('周边记录已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.merchPurchases, { date, item, category, price, notes });
        App.toast('周边已记录', 'success');
      }

      App.closeModal();
      merchList = await App.DB.getAll(App.DB.STORES.merchPurchases);
      renderMerch();
    });
  }

  window.Fandom = {
    openAddNews: () => openNewsModal(),
    editNews: (id) => openNewsModal(id),
    async deleteNews(id) {
      if (!confirm('确定删除这条消息？')) return;
      await App.DB.delete(App.DB.STORES.fandomNews, id);
      App.toast('已删除', 'success');
      newsList = await App.DB.getAll(App.DB.STORES.fandomNews);
      renderNews();
    },
    openAddLink: () => openLinkModal(),
    async deleteLink(id) {
      if (!confirm('确定删除这个链接？')) return;
      await App.DB.delete(App.DB.STORES.fandomLinks, id);
      App.toast('已删除', 'success');
      linkList = await App.DB.getAll(App.DB.STORES.fandomLinks);
      renderLinks();
    },
    openAddMerch: () => openMerchModal(),
    editMerch: (id) => openMerchModal(id),
    async deleteMerch(id) {
      if (!confirm('确定删除这条周边记录？')) return;
      await App.DB.delete(App.DB.STORES.merchPurchases, id);
      App.toast('已删除', 'success');
      merchList = await App.DB.getAll(App.DB.STORES.merchPurchases);
      renderMerch();
    }
  };
});
