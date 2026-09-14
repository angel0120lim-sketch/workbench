/**
 * outfit.js — 穿搭模块
 * 功能：衣橱管理（上传照片）/ 搭配方案 / 审美积累 / 推荐搭配
 */

App.registerModule('outfit', async (container) => {
  let items = await App.DB.getAll(App.DB.STORES.outfitItems);
  let combos = await App.DB.getAll(App.DB.STORES.outfitCombos);
  let inspirations = await App.DB.getAll(App.DB.STORES.outfitInspirations);
  let currentTab = 'wardrobe';

  const categories = [
    { id: 'top', name: '上装', icon: '👕' },
    { id: 'bottom', name: '下装', icon: '👖' },
    { id: 'dress', name: '连衣裙', icon: '👗' },
    { id: 'shoes', name: '鞋子', icon: '👟' },
    { id: 'bag', name: '包包', icon: '👜' },
    { id: 'accessory', name: '配饰', icon: '💍' },
    { id: 'outer', name: '外套', icon: '🧥' },
    { id: 'other', name: '其他', icon: '🧦' },
  ];

  const styles = ['休闲', '甜美', '酷飒', '通勤', '约会', '运动', '度假', '街头', '优雅'];
  const colors = ['黑', '白', '粉', '蓝', '紫', '绿', '黄', '红', '棕', '灰', '花色', '其他'];

  function catName(id) { const c = categories.find(x => x.id === id); return c ? `${c.icon} ${c.name}` : id; }

  function render() {
    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#D4A5E5,#FF9FB3,#7FB8F0);">
        <h2 style="font-size:20px;margin-bottom:6px;">👗 穿搭衣橱</h2>
        <p style="font-size:13px;opacity:0.9;">上传你的衣服，AI 帮你搭，审美慢慢攒 ✨</p>
      </div>

      <div class="summary-row">
        <div class="summary-item"><div class="label">衣橱单品</div><div class="value">${items.length}</div></div>
        <div class="summary-item"><div class="label">搭配方案</div><div class="value">${combos.length}</div></div>
        <div class="summary-item"><div class="label">审美收藏</div><div class="value">${inspirations.length}</div></div>
      </div>

      <div class="tabs" id="outfit-tabs">
        <div class="tab ${currentTab === 'wardrobe' ? 'active' : ''}" data-tab="wardrobe">👚 我的衣橱</div>
        <div class="tab ${currentTab === 'combos' ? 'active' : ''}" data-tab="combos">✨ 搭配方案</div>
        <div class="tab ${currentTab === 'inspire' ? 'active' : ''}" data-tab="inspire">💫 审美积累</div>
      </div>

      <!-- 衣橱 -->
      <div class="tab-content ${currentTab === 'wardrobe' ? 'active' : ''}" id="tab-wardrobe">
        <div class="filter-bar" style="justify-content:space-between;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="Outfit.openAddItem()">+ 上传单品</button>
            <select class="select" style="width:auto;" id="wardrobe-filter" onchange="Outfit.filterCategory(this.value)">
              <option value="all">全部分类</option>
              ${categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="wardrobe-grid"></div>
      </div>

      <!-- 搭配方案 -->
      <div class="tab-content ${currentTab === 'combos' ? 'active' : ''}" id="tab-combos">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Outfit.openAddCombo()">+ 创建搭配</button>
          <button class="btn btn-secondary btn-sm" onclick="Outfit.randomCombo()">🎲 随机推荐搭配</button>
        </div>
        <div id="combos-content"></div>
      </div>

      <!-- 审美积累 -->
      <div class="tab-content ${currentTab === 'inspire' ? 'active' : ''}" id="tab-inspire">
        <div class="card">
          <div class="card-title">🎬 穿搭视频教程</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">精选YouTube穿搭博主教程</p>
          <div class="grid-2">
            ${[
              { title: 'How to Make Your Outfits Better - Styling Mistakes to Avoid', url: 'https://www.youtube.com/watch?v=klKVm1FALhs', icon: '👗' },
              { title: 'How to Build Your Perfect Capsule Wardrobe', url: 'https://www.youtube.com/watch?v=N8l8BRJvz4E', icon: '✨' },
              { title: 'How to Build the BEST Capsule Wardrobe (2026 Guide)', url: 'https://www.youtube.com/watch?v=yxc7e_UYnoM', icon: '🎨' },
              { title: 'Never Struggle To Put An Outfit Together Again', url: 'https://www.youtube.com/watch?v=II0t_Vl_-GI', icon: '👕' },
            ].map(v => `
              <a href="${v.url}" target="_blank" style="display:flex;align-items:center;gap:10px;padding:10px;background:rgba(255,255,255,0.5);border-radius:var(--r-sm);text-decoration:none;color:var(--text);transition:all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.9)'" onmouseout="this.style.background='rgba(255,255,255,0.5)'">
                <span style="font-size:20px;">${v.icon}</span>
                <span style="font-size:13px;flex:1;">${v.title}</span>
                <span style="font-size:14px;opacity:0.4;">▶</span>
              </a>
            `).join('')}
          </div>
        </div>
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Outfit.openAddInsp()">+ 收藏灵感</button>
        </div>
        <div id="inspire-content"></div>
      </div>
    `;

    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`#tab-${tab.dataset.tab}`).classList.add('active');
      });
    });

    renderWardrobe('all');
    renderCombos();
    renderInspire();
  }

  function renderWardrobe(filter) {
    const filtered = filter === 'all' ? items : items.filter(i => i.category === filter);
    const sorted = filtered.sort((a, b) => b.createdAt - a.createdAt);
    const el = document.querySelector('#wardrobe-grid');

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">👗</div><p>衣橱还空着，上传你的第一件单品吧～</p></div></div>`;
      return;
    }

    el.innerHTML = `<div class="grid-3">${sorted.map(i => `
      <div class="wardrobe-card" onclick="Outfit.viewItem('${i.id}')">
        ${i.photo ? `<img src="${i.photo}" alt="${i.name}">` : `<div style="height:160px;background:var(--soft-purple);display:flex;align-items:center;justify-content:center;font-size:32px;">${(categories.find(c=>c.id===i.category)||{}).icon || '👕'}</div>`}
        <div class="wardrobe-body">
          <div style="font-size:14px;font-weight:700;">${i.name}</div>
          <div style="font-size:11px;color:var(--text-light);margin-top:2px;">${catName(i.category)}${i.color ? ' · ' + i.color : ''}</div>
          ${i.styles ? `<div style="margin-top:4px;">${i.styles.split(',').map(s=>`<span class="tag tag-purple" style="font-size:10px;padding:2px 6px;margin-right:2px;">${s.trim()}</span>`).join('')}</div>` : ''}
        </div>
      </div>
    `).join('')}</div>`;
  }

  function renderCombos() {
    const sorted = combos.sort((a, b) => b.createdAt - a.createdAt);
    const el = document.querySelector('#combos-content');

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">✨</div><p>还没有搭配方案，创建一个或试试随机推荐～</p></div></div>`;
      return;
    }

    el.innerHTML = sorted.map(c => {
      const comboItems = (c.itemIds || []).map(id => items.find(i => i.id === id)).filter(Boolean);
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <div style="font-size:16px;font-weight:700;">${c.name || '搭配方案'}</div>
              <div style="font-size:12px;color:var(--text-light);margin-top:4px;">${c.occasion || ''} · ${comboItems.length}件</div>
            </div>
            <div>
              <button class="action-btn" onclick="Outfit.deleteCombo('${c.id}')">🗑️</button>
            </div>
          </div>
          <div class="grid-4" style="margin-top:12px;">
            ${comboItems.map(i => `
              <div style="text-align:center;">
                ${i.photo ? `<img src="${i.photo}" style="width:100%;height:100px;object-fit:cover;border-radius:8px;">` : `<div style="height:100px;background:var(--soft-purple);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:28px;">${(categories.find(c=>c.id===i.category)||{}).icon || '👕'}</div>`}
                <div style="font-size:11px;margin-top:4px;">${i.name}</div>
              </div>
            `).join('')}
          </div>
          ${c.notes ? `<div style="margin-top:10px;font-size:13px;color:var(--text-secondary);padding:8px 12px;background:var(--soft-purple);border-radius:8px;">${c.notes}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderInspire() {
    const sorted = inspirations.sort((a, b) => b.createdAt - a.createdAt);
    const el = document.querySelector('#inspire-content');

    if (sorted.length === 0) {
      el.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-icon">💫</div><p>还没有收藏灵感，看到好看的穿搭就存下来吧～</p></div></div>`;
      return;
    }

    el.innerHTML = `<div class="grid-3">${sorted.map(i => `
      <div class="wardrobe-card" onclick="Outfit.viewInsp('${i.id}')">
        ${i.photo ? `<img src="${i.photo}" alt="${i.title}">` : `<div style="height:160px;background:var(--soft-purple);display:flex;align-items:center;justify-content:center;font-size:32px;">💫</div>`}
        <div class="wardrobe-body">
          <div style="font-size:14px;font-weight:700;">${i.title}</div>
          ${i.tags ? `<div style="margin-top:4px;">${i.tags.split(',').map(t=>`<span class="tag tag-pink" style="font-size:10px;padding:2px 6px;margin-right:2px;">${t.trim()}</span>`).join('')}</div>` : ''}
          ${i.sourceUrl ? `<div style="margin-top:4px;font-size:11px;"><a href="${i.sourceUrl}" target="_blank" style="color:var(--c-outfit);text-decoration:none;">🔗 来源</a></div>` : ''}
        </div>
      </div>
    `).join('')}</div>`;
  }

  render();

  window.Outfit = {
    filterCategory(cat) { renderWardrobe(cat); },

    openAddItem() {
      App.openModal('上传衣橱单品', `
        <div class="form-group">
          <label class="form-label">照片</label>
          <div class="upload-area" id="item-upload" onclick="document.getElementById('item-photo').click()">
            <div class="upload-icon">📸</div>
            <p>点击上传衣服照片</p>
          </div>
          <input type="file" id="item-photo" accept="image/*" style="display:none;" onchange="Outfit.previewPhoto(this)">
        </div>
        <div class="form-group"><label class="form-label">名称</label><input type="text" class="input" id="item-name" placeholder="如：白色棉T、碎花裙..."></div>
        <div class="form-group"><label class="form-label">分类</label><select class="select" id="item-category">${categories.map(c=>`<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">颜色</label><select class="select" id="item-color">${colors.map(c=>`<option value="${c}">${c}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">风格（逗号分隔）</label><input type="text" class="input" id="item-styles" placeholder="如：休闲,甜美" list="style-list"><datalist id="style-list">${styles.map(s=>`<option value="${s}">`).join('')}</datalist></div>
        <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="item-notes" placeholder="品牌、尺码等..."></div>
      `, async () => {
        const name = document.querySelector('#item-name').value.trim();
        const category = document.querySelector('#item-category').value;
        const color = document.querySelector('#item-color').value;
        const styles = document.querySelector('#item-styles').value.trim();
        const notes = document.querySelector('#item-notes').value.trim();
        if (!name) { App.toast('请输入名称', 'error'); return; }
        const photoData = document.querySelector('#item-upload').dataset.photo || '';
        await App.DB.add(App.DB.STORES.outfitItems, { name, category, color, styles, notes, photo: photoData });
        App.closeModal();
        App.toast('单品已加入衣橱', 'success');
        items = await App.DB.getAll(App.DB.STORES.outfitItems);
        render();
      });
    },

    async previewPhoto(input) {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { App.toast('图片需小于2MB', 'error'); return; }
      const base64 = await App.fileToBase64(file);
      const area = document.getElementById('item-upload');
      area.dataset.photo = base64;
      area.innerHTML = `<img src="${base64}" class="upload-preview"><p>点击更换</p>`;
    },

    async viewItem(id) {
      const item = items.find(i => i.id === id);
      if (!item) return;
      App.openModal(item.name, `
        ${item.photo ? `<img src="${item.photo}" style="width:100%;border-radius:12px;margin-bottom:12px;">` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <span class="tag tag-purple">${catName(item.category)}</span>
          ${item.color ? `<span class="tag tag-blue">${item.color}</span>` : ''}
          ${item.styles ? item.styles.split(',').map(s=>`<span class="tag tag-pink">${s.trim()}</span>`).join('') : ''}
        </div>
        ${item.notes ? `<p style="font-size:13px;color:var(--text-secondary);">${item.notes}</p>` : ''}
        <div class="modal-footer"><button class="btn btn-danger btn-sm" onclick="Outfit.deleteItem('${item.id}')">删除</button><button class="btn btn-secondary btn-sm" onclick="App.closeModal()">关闭</button></div>
      `);
    },

    async deleteItem(id) {
      if (!confirm('确定删除这件单品？')) return;
      await App.DB.delete(App.DB.STORES.outfitItems, id);
      App.closeModal();
      App.toast('已删除', 'success');
      items = await App.DB.getAll(App.DB.STORES.outfitItems);
      render();
    },

    openAddCombo() {
      if (items.length < 2) { App.toast('衣橱里至少需要2件单品才能搭配哦', 'error'); return; }
      App.openModal('创建搭配方案', `
        <div class="form-group"><label class="form-label">搭配名称</label><input type="text" class="input" id="combo-name" placeholder="如：周末约会风"></div>
        <div class="form-group"><label class="form-label">场合</label><select class="select" id="combo-occasion"><option value="">不选</option>${['日常','约会','通勤','聚会','度假','运动','其他'].map(o=>`<option value="${o}">${o}</option>`).join('')}</select></div>
        <div class="form-group">
          <label class="form-label">选择单品（多选）</label>
          <div style="max-height:200px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;padding:8px;">
            ${items.map(i => `<label style="display:flex;align-items:center;gap:8px;padding:4px 0;cursor:pointer;"><input type="checkbox" value="${i.id}" class="combo-item-cb" style="width:18px;height:18px;">${i.photo?`<img src="${i.photo}" style="width:32px;height:32px;object-fit:cover;border-radius:6px;">`:`<span style="width:32px;height:32px;background:var(--soft-purple);border-radius:6px;display:flex;align-items:center;justify-content:center;">👕</span>`}<span style="font-size:13px;">${i.name} (${catName(i.category)})</span></label>`).join('')}
          </div>
        </div>
        <div class="form-group"><label class="form-label">搭配笔记</label><textarea class="textarea" id="combo-notes" placeholder="搭配思路..."></textarea></div>
      `, async () => {
        const name = document.querySelector('#combo-name').value.trim();
        const occasion = document.querySelector('#combo-occasion').value;
        const notes = document.querySelector('#combo-notes').value.trim();
        const itemIds = Array.from(document.querySelectorAll('.combo-item-cb:checked')).map(cb => cb.value);
        if (!name) { App.toast('请输入搭配名称', 'error'); return; }
        if (itemIds.length < 2) { App.toast('至少选择2件单品', 'error'); return; }
        await App.DB.add(App.DB.STORES.outfitCombos, { name, occasion, itemIds, notes });
        App.closeModal();
        App.toast('搭配方案已创建', 'success');
        combos = await App.DB.getAll(App.DB.STORES.outfitCombos);
        render();
      });
    },

    async randomCombo() {
      if (items.length < 2) { App.toast('衣橱里至少需要2件单品', 'error'); return; }
      // 从不同分类中随机选
      const byCat = {};
      items.forEach(i => { if (!byCat[i.category]) byCat[i.category] = []; byCat[i.category].push(i); });
      const picked = [];
      // 优先选上装+下装 或 连衣裙
      if (byCat['top'] && byCat['bottom']) { picked.push(byCat['top'][Math.floor(Math.random()*byCat['top'].length)]); picked.push(byCat['bottom'][Math.floor(Math.random()*byCat['bottom'].length)]); }
      else if (byCat['dress']) { picked.push(byCat['dress'][Math.floor(Math.random()*byCat['dress'].length)]); }
      if (byCat['shoes']) picked.push(byCat['shoes'][Math.floor(Math.random()*byCat['shoes'].length)]);
      if (byCat['bag']) picked.push(byCat['bag'][Math.floor(Math.random()*byCat['bag'].length)]);
      if (byCat['accessory']) picked.push(byCat['accessory'][Math.floor(Math.random()*byCat['accessory'].length)]);

      if (picked.length < 2) { App.toast('衣橱单品不够多样，试试上传更多分类', 'error'); return; }

      App.openModal('🎲 随机搭配推荐', `
        <div style="text-align:center;margin-bottom:12px;font-size:14px;color:var(--text-secondary);">这是你的今日推荐搭配～</div>
        <div class="grid-3">
          ${picked.map(i => `
            <div style="text-align:center;">
              ${i.photo?`<img src="${i.photo}" style="width:100%;height:120px;object-fit:cover;border-radius:10px;">`:`<div style="height:120px;background:var(--soft-purple);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:36px;">${(categories.find(c=>c.id===i.category)||{}).icon||'👕'}</div>`}
              <div style="font-size:12px;margin-top:4px;font-weight:600;">${i.name}</div>
              <div style="font-size:10px;color:var(--text-light);">${catName(i.category)}</div>
            </div>
          `).join('')}
        </div>
        <div style="text-align:center;margin-top:12px;font-size:13px;color:var(--text-secondary);">💡 如果喜欢这个搭配，可以关闭后手动创建保存～</div>
        <div class="modal-footer"><button class="btn btn-secondary btn-sm" onclick="App.closeModal()">关闭</button><button class="btn btn-primary btn-sm" onclick="Outfit.saveRandomCombo()">保存这个搭配</button></div>
      `);
      // 临时存储选中的
      window._randomCombo = picked;
    },

    async saveRandomCombo() {
      const picked = window._randomCombo || [];
      const itemIds = picked.map(i => i.id);
      await App.DB.add(App.DB.STORES.outfitCombos, { name: '随机搭配 ' + App.formatDate(App.getTodayStr()), occasion: '日常', itemIds, notes: '🎲 随机生成的搭配' });
      App.closeModal();
      App.toast('搭配已保存', 'success');
      combos = await App.DB.getAll(App.DB.STORES.outfitCombos);
      render();
    },

    async deleteCombo(id) {
      if (!confirm('确定删除这个搭配？')) return;
      await App.DB.delete(App.DB.STORES.outfitCombos, id);
      App.toast('已删除', 'success');
      combos = await App.DB.getAll(App.DB.STORES.outfitCombos);
      render();
    },

    openAddInsp() {
      App.openModal('收藏穿搭灵感', `
        <div class="form-group">
          <label class="form-label">照片（可选）</label>
          <div class="upload-area" id="insp-upload" onclick="document.getElementById('insp-photo').click()">
            <div class="upload-icon">📸</div><p>点击上传穿搭参考图</p>
          </div>
          <input type="file" id="insp-photo" accept="image/*" style="display:none;" onchange="Outfit.previewInspPhoto(this)">
        </div>
        <div class="form-group"><label class="form-label">标题</label><input type="text" class="input" id="insp-title" placeholder="如：法式慵懒风、韩系甜美..."></div>
        <div class="form-group"><label class="form-label">链接</label><input type="url" class="input" id="insp-url" placeholder="小红书/微博等链接"></div>
        <div class="form-group"><label class="form-label">标签</label><input type="text" class="input" id="insp-tags" placeholder="如：法式,秋冬,叠穿"></div>
        <div class="form-group"><label class="form-label">笔记</label><textarea class="textarea" id="insp-notes" placeholder="搭配亮点、学习要点..."></textarea></div>
      `, async () => {
        const title = document.querySelector('#insp-title').value.trim();
        const sourceUrl = document.querySelector('#insp-url').value.trim();
        const tags = document.querySelector('#insp-tags').value.trim();
        const notes = document.querySelector('#insp-notes').value.trim();
        const photoData = document.querySelector('#insp-upload').dataset.photo || '';
        if (!title) { App.toast('请输入标题', 'error'); return; }
        await App.DB.add(App.DB.STORES.outfitInspirations, { title, sourceUrl, tags, notes, photo: photoData, date: App.getTodayStr() });
        App.closeModal();
        App.toast('灵感已收藏', 'success');
        inspirations = await App.DB.getAll(App.DB.STORES.outfitInspirations);
        render();
      });
    },

    async previewInspPhoto(input) {
      const file = input.files[0]; if (!file) return;
      if (file.size > 2*1024*1024) { App.toast('图片需小于2MB','error'); return; }
      const base64 = await App.fileToBase64(file);
      const area = document.getElementById('insp-upload');
      area.dataset.photo = base64;
      area.innerHTML = `<img src="${base64}" class="upload-preview"><p>点击更换</p>`;
    },

    async viewInsp(id) {
      const insp = inspirations.find(i => i.id === id);
      if (!insp) return;
      App.openModal(insp.title, `
        ${insp.photo?`<img src="${insp.photo}" style="width:100%;border-radius:12px;margin-bottom:12px;">`:''}
        ${insp.tags?`<div style="margin-bottom:8px;">${insp.tags.split(',').map(t=>`<span class="tag tag-pink" style="margin-right:4px;">${t.trim()}</span>`).join('')}</div>`:''}
        ${insp.notes?`<p style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">${insp.notes}</p>`:''}
        ${insp.sourceUrl?`<a href="${insp.sourceUrl}" target="_blank" style="font-size:13px;color:var(--c-outfit);">🔗 查看原文</a>`:''}
        <div class="modal-footer"><button class="btn btn-danger btn-sm" onclick="Outfit.deleteInsp('${insp.id}')">删除</button><button class="btn btn-secondary btn-sm" onclick="App.closeModal()">关闭</button></div>
      `);
    },

    async deleteInsp(id) {
      if (!confirm('确定删除？')) return;
      await App.DB.delete(App.DB.STORES.outfitInspirations, id);
      App.closeModal();
      App.toast('已删除','success');
      inspirations = await App.DB.getAll(App.DB.STORES.outfitInspirations);
      render();
    }
  };
});
