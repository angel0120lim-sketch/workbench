/**
 * business.js — 生意经营模块（私人烘焙）v2
 * 功能：成本记录 / 蛋糕食谱(自动算成本) / 售价计算器 / 蛋糕造型 / 订单利润 / 材料售价表 / 购买清单
 */

App.registerModule('business', async (container) => {
  let costs = await App.DB.getAll(App.DB.STORES.businessCosts);
  let cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes);
  let cakeDesigns = await App.DB.getAll(App.DB.STORES.cakeDesigns);
  let orders = await App.DB.getAll(App.DB.STORES.businessOrders);
  let materials = await App.DB.getAll(App.DB.STORES.materialPrices);
  let shopping = await App.DB.getAll(App.DB.STORES.shoppingList);
  let currentTab = 'overview';

  // 材料分类
  const MAT_CATEGORIES = ['粉类', '奶制品', '糖类', '油脂', '鸡蛋', '水果', '装饰', '包装', '工具', '其他'];
  const MAT_UNITS = ['g', 'kg', 'ml', 'L', '个', '包', '盒', '瓶', '袋', '打'];

  function render() {
    const totalCost = costs.reduce((s, c) => s + Number(c.amount), 0);
    const totalRevenue = orders.reduce((s, o) => s + Number(o.price), 0);
    const totalOrderCost = orders.reduce((s, o) => s + Number(o.cost), 0);
    const totalProfit = totalRevenue - totalOrderCost;

    // 购买清单统计
    const shopBought = shopping.filter(s => s.bought).length;
    const shopTotal = shopping.reduce((s, item) => s + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);

    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#55a5ff,#00cec9);margin-bottom:20px;padding:24px;">
        <h2 style="font-size:20px;margin-bottom:6px;">🧁 私人烘焙工作室</h2>
        <p style="font-size:13px;opacity:0.9;">成本 · 食谱 · 售价 · 造型 · 利润 · 材料 · 清单，一站管理</p>
      </div>

      <div class="tabs" id="biz-tabs">
        <div class="tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">📊 经营概览</div>
        <div class="tab ${currentTab === 'costs' ? 'active' : ''}" data-tab="costs">💸 成本记录</div>
        <div class="tab ${currentTab === 'recipes' ? 'active' : ''}" data-tab="recipes">🍰 蛋糕食谱</div>
        <div class="tab ${currentTab === 'calc' ? 'active' : ''}" data-tab="calc">🧮 售价计算</div>
        <div class="tab ${currentTab === 'designs' ? 'active' : ''}" data-tab="designs">🎨 蛋糕造型</div>
        <div class="tab ${currentTab === 'orders' ? 'active' : ''}" data-tab="orders">📦 订单利润</div>
        <div class="tab ${currentTab === 'materials' ? 'active' : ''}" data-tab="materials">📏 材料售价</div>
        <div class="tab ${currentTab === 'shopping' ? 'active' : ''}" data-tab="shopping">🛒 购买清单</div>
      </div>

      <!-- 经营概览 -->
      <div class="tab-content ${currentTab === 'overview' ? 'active' : ''}" id="tab-overview">
        <div class="summary-row">
          <div class="summary-item">
            <div class="label">总收入</div>
            <div class="value" style="color:#00b894;">${App.formatMoney(totalRevenue)}</div>
          </div>
          <div class="summary-item">
            <div class="label">总成本（订单+日常）</div>
            <div class="value" style="color:#e84393;">${App.formatMoney(totalOrderCost + totalCost)}</div>
          </div>
          <div class="summary-item">
            <div class="label">净利润</div>
            <div class="value" style="color:${totalProfit - totalCost >= 0 ? '#00b894' : '#e84393'};">${App.formatMoney(totalProfit - totalCost)}</div>
          </div>
          <div class="summary-item">
            <div class="label">订单数</div>
            <div class="value">${orders.length}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">📈 近期订单</div>
          ${orders.length === 0 ? '<div class="empty-state"><p>还没有订单记录</p></div>' : `
            <table class="table">
              <thead><tr><th>日期</th><th>客户</th><th>产品</th><th class="num-right">售价</th><th class="num-right">利润</th></tr></thead>
              <tbody>
                ${orders.sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5).map(o => `
                  <tr>
                    <td>${App.formatDate(o.date)}</td>
                    <td>${o.customer || '-'}</td>
                    <td>${o.product}</td>
                    <td class="num-right">${App.formatMoney(o.price)}</td>
                    <td class="num-right" style="color:#00b894;font-weight:600;">${App.formatMoney(o.price - o.cost)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>

      <!-- 成本记录 -->
      <div class="tab-content ${currentTab === 'costs' ? 'active' : ''}" id="tab-costs">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddCost()">+ 记一笔成本</button>
        </div>
        <div class="card">
          ${costs.length === 0 ? '<div class="empty-state"><div class="empty-icon">💸</div><p>还没有记录成本</p></div>' : `
            <table class="table">
              <thead><tr><th>日期</th><th>项目</th><th>类别</th><th class="num-right">金额</th><th>备注</th><th>操作</th></tr></thead>
              <tbody>
                ${costs.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(c => `
                  <tr>
                    <td>${App.formatDate(c.date)}</td>
                    <td style="font-weight:600;">${c.item}</td>
                    <td><span class="tag tag-blue">${c.category}</span></td>
                    <td class="num-right" style="color:#e84393;font-weight:600;">${App.formatMoney(c.amount)}</td>
                    <td>${c.notes || '-'}</td>
                    <td><button class="action-btn" onclick="Business.deleteCost('${c.id}')">🗑️</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>

      <!-- 蛋糕食谱 -->
      <div class="tab-content ${currentTab === 'recipes' ? 'active' : ''}" id="tab-recipes">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddRecipe()">+ 添加蛋糕食谱</button>
          ${materials.length === 0 ? '<span style="font-size:13px;color:var(--text-light);margin-left:8px;">💡 请先在「材料售价」添加材料，食谱可自动计算成本</span>' : ''}
        </div>
        ${cakeRecipes.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🍰</div><p>还没有蛋糕食谱</p></div></div>` : `
          <div class="grid-2">
            ${cakeRecipes.map(r => {
              const totalMatCost = (r.materials && Array.isArray(r.materials))
                ? r.materials.reduce((s, m) => s + (Number(m.totalPrice) || 0), 0)
                : (r.cost || 0);
              return `
              <div class="card" id="recipe-${r.id}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <div style="font-size:16px;font-weight:700;">${r.name}</div>
                    <div style="font-size:12px;color:var(--text-light);margin-top:4px;">约 ${r.servings || 1} 人份</div>
                  </div>
                  <div>
                    <button class="action-btn" onclick="Business.editRecipe('${r.id}')">✏️</button>
                    <button class="action-btn" onclick="Business.deleteRecipe('${r.id}')">🗑️</button>
                  </div>
                </div>
                ${r.materials && r.materials.length > 0 ? `
                  <div style="margin-top:12px;">
                    <div style="font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">🥘 材料（自动算成本）</div>
                    ${r.materials.map(m => `<div style="font-size:13px;padding:3px 0;display:flex;justify-content:space-between;"><span>• ${m.name} ${m.qty}${m.unit}</span><span style="color:var(--text-light);">${App.formatMoney(m.totalPrice)}</span></div>`).join('')}
                  </div>
                ` : (r.ingredients && r.ingredients.length > 0 ? `
                  <div style="margin-top:12px;">
                    <div style="font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">🥘 食材</div>
                    ${r.ingredients.map(i => `<div style="font-size:13px;padding:3px 0;">• ${i}</div>`).join('')}
                  </div>
                ` : '')}
                <div style="margin-top:12px;padding:8px 12px;background:#f8f9fb;border-radius:6px;">
                  <span style="font-size:13px;color:var(--text-secondary);">材料成本参考：</span>
                  <span style="font-size:15px;font-weight:700;color:var(--c-business);">${App.formatMoney(totalMatCost)}</span>
                </div>
                ${r.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-secondary);">${r.notes}</div>` : ''}
              </div>
            `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- 售价计算 -->
      <div class="tab-content ${currentTab === 'calc' ? 'active' : ''}" id="tab-calc">
        <div class="calc-box">
          <div class="card-title">🧮 售价计算器</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">输入成本和期望利润率，自动算出建议售价</p>
          <div class="calc-row">
            <span class="calc-label">材料成本</span>
            <input type="number" class="input" id="calc-cost" placeholder="0.00" step="0.01" min="0" style="flex:1;" oninput="Business.calcPrice()">
          </div>
          <div class="calc-row">
            <span class="calc-label">其他成本</span>
            <input type="number" class="input" id="calc-other" placeholder="0.00" step="0.01" min="0" style="flex:1;" oninput="Business.calcPrice()">
          </div>
          <div class="calc-row">
            <span class="calc-label">利润率</span>
            <select class="select" id="calc-margin" style="flex:1;" onchange="Business.calcPrice()">
              <option value="50">50%</option>
              <option value="80">80%</option>
              <option value="100" selected>100%</option>
              <option value="150">150%</option>
              <option value="200">200%</option>
              <option value="300">300%</option>
            </select>
          </div>
          <hr style="border:none;border-top:1px dashed var(--border);margin:16px 0;">
          <div class="calc-row">
            <span class="calc-label">总成本</span>
            <span class="calc-value" style="color:#e84393;" id="calc-total-cost">RM 0.00</span>
          </div>
          <div class="calc-row">
            <span class="calc-label">利润</span>
            <span class="calc-value" style="color:#00b894;" id="calc-profit">RM 0.00</span>
          </div>
          <div class="calc-row">
            <span class="calc-label">建议售价</span>
            <span class="calc-value" style="color:var(--c-business);font-size:24px;" id="calc-price">RM 0.00</span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">📋 已保存的食谱成本参考</div>
          ${cakeRecipes.length === 0 ? '<p style="color:var(--text-light);font-size:13px;">暂无食谱</p>' : `
            <table class="table">
              <thead><tr><th>食谱名</th><th class="num-right">成本</th><th class="num-right">建议售价(100%)</th><th></th></tr></thead>
              <tbody>
                ${cakeRecipes.map(r => {
                  const c = (r.materials && Array.isArray(r.materials))
                    ? r.materials.reduce((s, m) => s + (Number(m.totalPrice) || 0), 0)
                    : (r.cost || 0);
                  return `
                  <tr>
                    <td style="font-weight:600;">${r.name}</td>
                    <td class="num-right">${App.formatMoney(c)}</td>
                    <td class="num-right" style="color:var(--c-business);font-weight:600;">${App.formatMoney(c * 2)}</td>
                    <td><button class="btn btn-secondary btn-sm" onclick="Business.useRecipeCost('${r.id}')">填入计算器</button></td>
                  </tr>
                `}).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>

      <!-- 蛋糕造型 -->
      <div class="tab-content ${currentTab === 'designs' ? 'active' : ''}" id="tab-designs">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddDesign()">+ 记录造型</button>
        </div>
        ${cakeDesigns.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🎨</div><p>还没有记录蛋糕造型</p></div></div>` : `
          <div class="grid-3">
            ${cakeDesigns.map(d => {
              const recipe = cakeRecipes.find(r => r.id === d.recipeId);
              return `
                <div class="card" id="design-${d.id}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div style="font-size:16px;font-weight:700;">${d.name}</div>
                    <div>
                      <button class="action-btn" onclick="Business.editDesign('${d.id}')">✏️</button>
                      <button class="action-btn" onclick="Business.deleteDesign('${d.id}')">🗑️</button>
                    </div>
                  </div>
                  ${recipe ? `<div style="margin-top:4px;"><span class="tag tag-blue">📖 ${recipe.name}</span></div>` : ''}
                  ${d.description ? `<div style="margin-top:10px;font-size:13px;color:var(--text-secondary);line-height:1.6;">${d.description}</div>` : ''}
                  ${d.tags ? `<div style="margin-top:8px;">${d.tags.split(',').map(t=>`<span class="tag tag-purple" style="margin-right:4px;">${t.trim()}</span>`).join('')}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- 订单利润 -->
      <div class="tab-content ${currentTab === 'orders' ? 'active' : ''}" id="tab-orders">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddOrder()">+ 记录订单</button>
        </div>
        ${orders.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">📦</div><p>还没有订单记录</p></div></div>` : `
          <div class="summary-row">
            <div class="summary-item">
              <div class="label">总利润</div>
              <div class="value" style="color:#00b894;">${App.formatMoney(totalProfit)}</div>
            </div>
            <div class="summary-item">
              <div class="label">总收入</div>
              <div class="value">${App.formatMoney(totalRevenue)}</div>
            </div>
            <div class="summary-item">
              <div class="label">平均利润/单</div>
              <div class="value">${App.formatMoney(totalProfit / orders.length)}</div>
            </div>
          </div>
          <div class="card">
            <table class="table">
              <thead><tr><th>日期</th><th>客户</th><th>产品</th><th class="num-right">成本</th><th class="num-right">售价</th><th class="num-right">利润</th><th>操作</th></tr></thead>
              <tbody>
                ${orders.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(o => `
                  <tr>
                    <td>${App.formatDate(o.date)}</td>
                    <td>${o.customer || '-'}</td>
                    <td style="font-weight:600;">${o.product}</td>
                    <td class="num-right">${App.formatMoney(o.cost)}</td>
                    <td class="num-right">${App.formatMoney(o.price)}</td>
                    <td class="num-right" style="color:#00b894;font-weight:600;">${App.formatMoney(o.price - o.cost)}</td>
                    <td>
                      <button class="action-btn" onclick="Business.editOrder('${o.id}')">✏️</button>
                      <button class="action-btn" onclick="Business.deleteOrder('${o.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- 材料售价表 -->
      <div class="tab-content ${currentTab === 'materials' ? 'active' : ''}" id="tab-materials">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddMaterial()">+ 添加材料</button>
          <span style="font-size:12px;color:var(--text-light);margin-left:8px;">共 ${materials.length} 种材料</span>
        </div>
        ${materials.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">📏</div><p>还没有添加材料售价</p><p style="font-size:12px;margin-top:8px;">添加后，蛋糕食谱可自动计算成本</p></div></div>` : `
          <div class="card">
            <table class="table">
              <thead><tr><th>材料名</th><th>分类</th><th class="num-right">规格</th><th class="num-right">购买价</th><th class="num-right">每单位</th><th>渠道</th><th>备注</th><th>操作</th></tr></thead>
              <tbody>
                ${materials.sort((a,b) => {
                  const ca = MAT_CATEGORIES.indexOf(a.category), cb = MAT_CATEGORIES.indexOf(b.category);
                  return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb) || a.name.localeCompare(b.name);
                }).map(m => {
                  const up = m.unitPrice || (m.price ? m.price : 0);
                  return `
                  <tr>
                    <td style="font-weight:600;">${m.name}</td>
                    <td><span class="tag tag-blue">${m.category}</span></td>
                    <td class="num-right">${m.buySize || '-'}${m.unit}</td>
                    <td class="num-right">${App.formatMoney(m.buyPrice || m.price || 0)}</td>
                    <td class="num-right" style="color:var(--c-business);font-weight:600;">${App.formatMoney(up)}</td>
                    <td style="font-size:12px;">${m.channel || '-'}</td>
                    <td style="font-size:12px;">${m.notes || '-'}</td>
                    <td>
                      <button class="action-btn" onclick="Business.editMaterial('${m.id}')">✏️</button>
                      <button class="action-btn" onclick="Business.deleteMaterial('${m.id}')">🗑️</button>
                    </td>
                  </tr>
                `}).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- 购买清单 -->
      <div class="tab-content ${currentTab === 'shopping' ? 'active' : ''}" id="tab-shopping">
        <div class="filter-bar">
          <button class="btn btn-primary btn-sm" onclick="Business.openAddShopping()">+ 添加购买项</button>
        </div>
        ${shopping.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🛒</div><p>还没有购买清单</p></div></div>` : `
          <div class="summary-row">
            <div class="summary-item">
              <div class="label">总项数</div>
              <div class="value">${shopping.length}</div>
            </div>
            <div class="summary-item">
              <div class="label">已购买</div>
              <div class="value" style="color:#00b894;">${shopBought}</div>
            </div>
            <div class="summary-item">
              <div class="label">预计总花费</div>
              <div class="value" style="color:var(--c-business);">${App.formatMoney(shopTotal)}</div>
            </div>
          </div>
          <div class="card">
            <table class="table">
              <thead><tr><th style="width:40px;">✓</th><th>物品名</th><th class="num-right">数量</th><th class="num-right">单价</th><th class="num-right">小计</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${shopping.map(s => `
                  <tr style="${s.bought ? 'opacity:0.5;' : ''}">
                    <td style="text-align:center;">
                      <input type="checkbox" ${s.bought ? 'checked' : ''} onchange="Business.toggleShopping('${s.id}')">
                    </td>
                    <td style="font-weight:600;${s.bought ? 'text-decoration:line-through;' : ''}">${s.name}</td>
                    <td class="num-right">${s.qty || 1}</td>
                    <td class="num-right">${App.formatMoney(s.price || 0)}</td>
                    <td class="num-right" style="font-weight:600;">${App.formatMoney((Number(s.price) || 0) * (Number(s.qty) || 1))}</td>
                    <td>${s.bought ? '<span class="tag" style="background:#d4ecd5;color:#2d7a3e;">已买</span>' : '<span class="tag tag-purple">待买</span>'}</td>
                    <td>
                      <button class="action-btn" onclick="Business.editShopping('${s.id}')">✏️</button>
                      <button class="action-btn" onclick="Business.deleteShopping('${s.id}')">🗑️</button>
                    </td>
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

  // ========== 成本 ==========
  function openCostModal() {
    const categories = ['食材', '包装', '工具', '水电', '运输', '其他'];
    App.openModal('记一笔成本', `
      <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="cost-date" value="${App.getTodayStr()}"></div>
      <div class="form-group"><label class="form-label">项目</label><input type="text" class="input" id="cost-item" placeholder="如：淡奶油500ml、蛋糕盒..."></div>
      <div class="form-group"><label class="form-label">类别</label><select class="select" id="cost-category">${categories.map(c=>`<option value="${c}">${c}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">金额</label><input type="number" class="input" id="cost-amount" placeholder="0.00" step="0.01" min="0"></div>
      <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="cost-notes" placeholder="（可选）"></div>
    `, async () => {
      const date = document.querySelector('#cost-date').value;
      const item = document.querySelector('#cost-item').value.trim();
      const category = document.querySelector('#cost-category').value;
      const amount = parseFloat(document.querySelector('#cost-amount').value);
      const notes = document.querySelector('#cost-notes').value.trim();
      if (!item || !amount || amount <= 0) { App.toast('请填写项目和金额', 'error'); return; }
      await App.DB.add(App.DB.STORES.businessCosts, { date, item, category, amount, notes });
      App.closeModal();
      App.toast('成本已记录', 'success');
      costs = await App.DB.getAll(App.DB.STORES.businessCosts);
      render();
    });
  }

  // ========== 蛋糕食谱（自动算成本） ==========
  function openRecipeModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? cakeRecipes.find(r => r.id === id) : null;
    // 已有材料列表（编辑时从 existing.materials 加载，兼容旧数据无 materials 的）
    const existingMats = (isEdit && existing.materials && Array.isArray(existing.materials)) ? existing.materials : [];

    App.openModal(isEdit ? '编辑食谱' : '添加蛋糕食谱', `
      <div class="form-group"><label class="form-label">名称</label><input type="text" class="input" id="cr-name" placeholder="如：草莓奶油蛋糕" value="${existing ? existing.name : ''}"></div>
      <div class="form-group">
        <label class="form-label">材料清单（从售价表选择，自动算成本）</label>
        <div id="cr-materials">
          ${existingMats.length > 0 ? existingMats.map((m, i) => `
            <div class="ingredient-item" data-idx="${i}">
              <select class="select" style="flex:2;" onchange="Business.onRecipeMaterialChange(${i})">
                <option value="">选择材料...</option>
                ${materials.map(mat => `<option value="${mat.id}" data-name="${mat.name}" data-unit="${mat.unit}" data-price="${mat.unitPrice || mat.price || 0}" ${m.materialId === mat.id ? 'selected' : ''}>${mat.name} (${mat.unit} ${App.formatMoney(mat.unitPrice || mat.price || 0)})</option>`).join('')}
              </select>
              <input type="number" class="input" style="flex:1;" placeholder="用量" step="0.01" min="0" value="${m.qty || ''}" oninput="Business.onRecipeMaterialChange(${i})">
              <span class="recipe-mat-cost" style="min-width:80px;text-align:right;font-weight:600;color:var(--c-business);">${App.formatMoney(m.totalPrice || 0)}</span>
              <button class="action-btn" onclick="Business.removeRecipeMaterial(this)">❌</button>
            </div>
          `).join('') : `
            <div class="ingredient-item" data-idx="0">
              <select class="select" style="flex:2;" onchange="Business.onRecipeMaterialChange(0)">
                <option value="">选择材料...</option>
                ${materials.map(mat => `<option value="${mat.id}" data-name="${mat.name}" data-unit="${mat.unit}" data-price="${mat.unitPrice || mat.price || 0}">${mat.name} (${mat.unit} ${App.formatMoney(mat.unitPrice || mat.price || 0)})</option>`).join('')}
              </select>
              <input type="number" class="input" style="flex:1;" placeholder="用量" step="0.01" min="0" oninput="Business.onRecipeMaterialChange(0)">
              <span class="recipe-mat-cost" style="min-width:80px;text-align:right;font-weight:600;color:var(--c-business);">RM 0.00</span>
              <button class="action-btn" onclick="Business.removeRecipeMaterial(this)">❌</button>
            </div>
          `}
        </div>
        <button class="btn btn-secondary btn-sm" style="margin-top:8px;" onclick="Business.addRecipeMaterial()">+ 添加材料</button>
        <div style="margin-top:10px;padding:8px 12px;background:#f8f9fb;border-radius:6px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;color:var(--text-secondary);">自动计算总成本：</span>
          <span id="cr-total-cost" style="font-size:18px;font-weight:700;color:var(--c-business);">RM 0.00</span>
        </div>
        ${materials.length === 0 ? '<p style="font-size:12px;color:var(--text-light);margin-top:6px;">💡 请先到「材料售价」添加材料</p>' : ''}
      </div>
      ${(!isEdit || (existing.ingredients && existing.ingredients.length > 0 && !existing.materials)) ? `
        <div class="form-group"><label class="form-label">食食材（旧记录，可选填）</label>
          <div id="cr-ingredients">
            ${(isEdit && existing.ingredients && existing.ingredients.length > 0 ? existing.ingredients : ['']).map((ing, i) => `
              <div class="ingredient-item"><input type="text" class="input" placeholder="食材+用量" value="${ing}" data-idx="${i}"><button class="action-btn" onclick="Business.removeIngredient(this)">❌</button></div>
            `).join('')}
          </div>
          <button class="btn btn-secondary btn-sm" style="margin-top:8px;" onclick="Business.addIngredient()">+ 添加食材</button>
        </div>
      ` : ''}
      <div class="form-group"><label class="form-label">份数</label><input type="number" class="input" id="cr-servings" placeholder="1" min="1" value="${existing ? existing.servings || 1 : 1}"></div>
      <div class="form-group"><label class="form-label">做法笔记</label><textarea class="textarea" id="cr-notes" placeholder="步骤要点...">${existing ? existing.notes || '' : ''}</textarea></div>
    `, async () => {
      const name = document.querySelector('#cr-name').value.trim();
      const servings = parseInt(document.querySelector('#cr-servings').value) || 1;
      const notes = document.querySelector('#cr-notes').value.trim();

      // 收集材料数据
      const matRows = document.querySelectorAll('#cr-materials .ingredient-item');
      const recipeMaterials = [];
      let totalCost = 0;
      matRows.forEach(row => {
        const sel = row.querySelector('select');
        const qtyInput = row.querySelector('input[type="number"]');
        const matId = sel.value;
        const qty = parseFloat(qtyInput.value) || 0;
        if (matId && qty > 0) {
          const opt = sel.options[sel.selectedIndex];
          const matName = opt.dataset.name;
          const matUnit = opt.dataset.unit;
          const matPrice = parseFloat(opt.dataset.price) || 0;
          const totalPrice = matPrice * qty;
          totalCost += totalPrice;
          recipeMaterials.push({ materialId: matId, name: matName, unit: matUnit, price: matPrice, qty, totalPrice });
        }
      });

      // 收集旧食食材（如果有）
      const ingredientsInput = document.querySelectorAll('#cr-ingredients input');
      const ingredients = Array.from(ingredientsInput).map(i => i.value.trim()).filter(v => v);

      if (!name) { App.toast('请输入食谱名称', 'error'); return; }

      const data = { name, materials: recipeMaterials, cost: totalCost, servings, notes };
      if (ingredients.length > 0) data.ingredients = ingredients;

      if (isEdit) {
        data.id = existing.id;
        data.createdAt = existing.createdAt;
        await App.DB.update(App.DB.STORES.cakeRecipes, data);
        App.toast('食谱已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.cakeRecipes, data);
        App.toast('食谱已添加', 'success');
      }
      App.closeModal();
      cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes);
      render();
    });

    // 初始计算总成本
    setTimeout(() => Business.calcRecipeTotalCost(), 100);
  }

  // ========== 材料售价 ==========
  function openMaterialModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? materials.find(m => m.id === id) : null;
    App.openModal(isEdit ? '编辑材料' : '添加材料', `
      <div class="form-group"><label class="form-label">材料名称</label><input type="text" class="input" id="mt-name" placeholder="如：低筋面粉、淡奶油..." value="${existing ? existing.name : ''}"></div>
      <div class="form-group"><label class="form-label">分类</label><select class="select" id="mt-category">${MAT_CATEGORIES.map(c=>`<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">单位（基础计量）</label><select class="select" id="mt-unit" onchange="Business.calcUnitPrice()">${MAT_UNITS.map(u=>`<option value="${u}" ${existing && existing.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">购买规格（整包有多少）</label><input type="number" class="input" id="mt-buysize" placeholder="如：1000（表示1000g）" step="0.01" min="0" value="${existing ? existing.buySize || '' : ''}" oninput="Business.calcUnitPrice()"></div>
      <div class="form-group"><label class="form-label">购买价格（整包多少钱）</label><input type="number" class="input" id="mt-buyprice" placeholder="如：25.00" step="0.01" min="0" value="${existing ? existing.buyPrice || '' : ''}" oninput="Business.calcUnitPrice()"></div>
      <div style="margin-top:4px;padding:10px 14px;background:#f8f9fb;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:13px;color:var(--text-secondary);">自动换算每单位价格：</span>
        <span id="mt-unitprice-display" style="font-size:16px;font-weight:700;color:var(--c-business);">RM 0.00</span>
      </div>
      <div class="form-group"><label class="form-label">购买渠道</label><input type="text" class="input" id="mt-channel" placeholder="如：Shopee、AEON、本地批发..." value="${existing ? existing.channel || '' : ''}"></div>
      <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="mt-notes" placeholder="品牌、规格说明等（可选）" value="${existing ? existing.notes || '' : ''}"></div>
    `, async () => {
      const name = document.querySelector('#mt-name').value.trim();
      const category = document.querySelector('#mt-category').value;
      const unit = document.querySelector('#mt-unit').value;
      const buyPrice = parseFloat(document.querySelector('#mt-buyprice').value);
      const buySize = parseFloat(document.querySelector('#mt-buysize').value);
      const channel = document.querySelector('#mt-channel').value.trim();
      const notes = document.querySelector('#mt-notes').value.trim();
      if (!name || !buyPrice || buyPrice <= 0 || !buySize || buySize <= 0) { App.toast('请填写名称、购买规格和购买价格', 'error'); return; }
      const unitPrice = buyPrice / buySize;
      if (isEdit) {
        existing.name = name; existing.category = category; existing.unit = unit; existing.buyPrice = buyPrice; existing.buySize = buySize; existing.unitPrice = unitPrice; existing.channel = channel; existing.notes = notes;
        await App.DB.update(App.DB.STORES.materialPrices, existing);
        App.toast('材料已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.materialPrices, { name, category, unit, buyPrice, buySize, unitPrice, channel, notes });
        App.toast('材料已添加', 'success');
      }
      App.closeModal();
      materials = await App.DB.getAll(App.DB.STORES.materialPrices);
      render();
    });
  }

  // ========== 购买清单 ==========
  function openShoppingModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? shopping.find(s => s.id === id) : null;
    App.openModal(isEdit ? '编辑购买项' : '添加购买项', `
      <div class="form-group"><label class="form-label">物品名称</label><input type="text" class="input" id="sl-name" placeholder="如：裱花嘴、蛋糕盒..." value="${existing ? existing.name : ''}"></div>
      <div class="form-group"><label class="form-label">数量</label><input type="number" class="input" id="sl-qty" placeholder="1" min="1" step="1" value="${existing ? existing.qty || 1 : 1}"></div>
      <div class="form-group"><label class="form-label">预估单价</label><input type="number" class="input" id="sl-price" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.price || '' : ''}"></div>
    `, async () => {
      const name = document.querySelector('#sl-name').value.trim();
      const qty = parseInt(document.querySelector('#sl-qty').value) || 1;
      const price = parseFloat(document.querySelector('#sl-price').value) || 0;
      if (!name) { App.toast('请输入物品名称', 'error'); return; }
      if (isEdit) {
        existing.name = name; existing.qty = qty; existing.price = price;
        await App.DB.update(App.DB.STORES.shoppingList, existing);
        App.toast('购买项已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.shoppingList, { name, qty, price, bought: false });
        App.toast('购买项已添加', 'success');
      }
      App.closeModal();
      shopping = await App.DB.getAll(App.DB.STORES.shoppingList);
      render();
    });
  }

  // ========== 造型 ==========
  function openDesignModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? cakeDesigns.find(d => d.id === id) : null;
    App.openModal(isEdit ? '编辑造型' : '记录蛋糕造型', `
      <div class="form-group"><label class="form-label">造型名称</label><input type="text" class="input" id="ds-name" placeholder="如：生日主题、婚礼三层..." value="${existing ? existing.name : ''}"></div>
      <div class="form-group"><label class="form-label">关联食谱</label><select class="select" id="ds-recipe"><option value="">不关联</option>${cakeRecipes.map(r=>`<option value="${r.id}" ${existing && existing.recipeId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">造型描述</label><textarea class="textarea" id="ds-desc" placeholder="描述造型、配色、装饰...">${existing ? existing.description || '' : ''}</textarea></div>
      <div class="form-group"><label class="form-label">标签（逗号分隔）</label><input type="text" class="input" id="ds-tags" placeholder="如：生日,三层,粉色系" value="${existing ? existing.tags || '' : ''}"></div>
    `, async () => {
      const name = document.querySelector('#ds-name').value.trim();
      const recipeId = document.querySelector('#ds-recipe').value;
      const description = document.querySelector('#ds-desc').value.trim();
      const tags = document.querySelector('#ds-tags').value.trim();
      if (!name) { App.toast('请输入造型名称', 'error'); return; }
      if (isEdit) {
        existing.name = name; existing.recipeId = recipeId; existing.description = description; existing.tags = tags;
        await App.DB.update(App.DB.STORES.cakeDesigns, existing);
        App.toast('造型已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.cakeDesigns, { name, recipeId, description, tags });
        App.toast('造型已记录', 'success');
      }
      App.closeModal();
      cakeDesigns = await App.DB.getAll(App.DB.STORES.cakeDesigns);
      render();
    });
  }

  // ========== 订单 ==========
  function openOrderModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? orders.find(o => o.id === id) : null;
    App.openModal(isEdit ? '编辑订单' : '记录订单', `
      <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="od-date" value="${existing ? existing.date : App.getTodayStr()}"></div>
      <div class="form-group"><label class="form-label">客户</label><input type="text" class="input" id="od-customer" placeholder="客户名称（可选）" value="${existing ? existing.customer || '' : ''}"></div>
      <div class="form-group"><label class="form-label">产品</label><input type="text" class="input" id="od-product" placeholder="如：6寸草莓蛋糕" value="${existing ? existing.product : ''}"></div>
      <div class="form-group"><label class="form-label">成本</label><input type="number" class="input" id="od-cost" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.cost : ''}"></div>
      <div class="form-group"><label class="form-label">售价</label><input type="number" class="input" id="od-price" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.price : ''}"></div>
      <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="od-notes" placeholder="（可选）" value="${existing ? existing.notes || '' : ''}"></div>
    `, async () => {
      const date = document.querySelector('#od-date').value;
      const customer = document.querySelector('#od-customer').value.trim();
      const product = document.querySelector('#od-product').value.trim();
      const cost = parseFloat(document.querySelector('#od-cost').value) || 0;
      const price = parseFloat(document.querySelector('#od-price').value) || 0;
      const notes = document.querySelector('#od-notes').value.trim();
      if (!product) { App.toast('请输入产品名称', 'error'); return; }
      if (isEdit) {
        existing.date = date; existing.customer = customer; existing.product = product; existing.cost = cost; existing.price = price; existing.notes = notes;
        await App.DB.update(App.DB.STORES.businessOrders, existing);
        App.toast('订单已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.businessOrders, { date, customer, product, cost, price, notes });
        App.toast('订单已记录', 'success');
      }
      App.closeModal();
      orders = await App.DB.getAll(App.DB.STORES.businessOrders);
      render();
    });
  }

  window.Business = {
    // 食材（旧）
    addIngredient() {
      const list = document.getElementById('cr-ingredients');
      if (!list) return;
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'ingredient-item';
      div.innerHTML = `<input type="text" class="input" placeholder="食材+用量" data-idx="${idx}"><button class="action-btn" onclick="Business.removeIngredient(this)">❌</button>`;
      list.appendChild(div);
    },
    removeIngredient(btn) {
      const list = document.getElementById('cr-ingredients');
      if (list && list.children.length > 1) btn.parentElement.remove();
    },
    // 食谱材料（新）
    addRecipeMaterial() {
      const list = document.getElementById('cr-materials');
      if (!list) return;
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'ingredient-item';
      div.dataset.idx = idx;
      div.innerHTML = `
        <select class="select" style="flex:2;" onchange="Business.onRecipeMaterialChange(${idx})">
          <option value="">选择材料...</option>
          ${materials.map(mat => `<option value="${mat.id}" data-name="${mat.name}" data-unit="${mat.unit}" data-price="${mat.unitPrice || mat.price || 0}">${mat.name} (${mat.unit} ${App.formatMoney(mat.unitPrice || mat.price || 0)})</option>`).join('')}
        </select>
        <input type="number" class="input" style="flex:1;" placeholder="用量" step="0.01" min="0" oninput="Business.onRecipeMaterialChange(${idx})">
        <span class="recipe-mat-cost" style="min-width:80px;text-align:right;font-weight:600;color:var(--c-business);">RM 0.00</span>
        <button class="action-btn" onclick="Business.removeRecipeMaterial(this)">❌</button>
      `;
      list.appendChild(div);
    },
    removeRecipeMaterial(btn) {
      const list = document.getElementById('cr-materials');
      if (list && list.children.length > 1) btn.parentElement.remove();
      Business.calcRecipeTotalCost();
    },
    onRecipeMaterialChange(idx) {
      const row = document.querySelector(`#cr-materials .ingredient-item[data-idx="${idx}"]`);
      if (!row) return;
      const sel = row.querySelector('select');
      const qtyInput = row.querySelector('input[type="number"]');
      const costSpan = row.querySelector('.recipe-mat-cost');
      const qty = parseFloat(qtyInput.value) || 0;
      const opt = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
      const price = opt ? (parseFloat(opt.dataset.price) || 0) : 0;
      const total = price * qty;
      costSpan.textContent = App.formatMoney(total);
      Business.calcRecipeTotalCost();
    },
    calcRecipeTotalCost() {
      const rows = document.querySelectorAll('#cr-materials .ingredient-item');
      let total = 0;
      rows.forEach(row => {
        const sel = row.querySelector('select');
        const qtyInput = row.querySelector('input[type="number"]');
        const qty = parseFloat(qtyInput.value) || 0;
        const opt = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
        const price = opt ? (parseFloat(opt.dataset.price) || 0) : 0;
        total += price * qty;
      });
      const el = document.getElementById('cr-total-cost');
      if (el) el.textContent = App.formatMoney(total);
    },
    // 材料模态框实时算单价
    calcUnitPrice() {
      const buyPrice = parseFloat(document.getElementById('mt-buyprice')?.value) || 0;
      const buySize = parseFloat(document.getElementById('mt-buysize')?.value) || 0;
      const unit = document.getElementById('mt-unit')?.value || '';
      const unitPrice = buySize > 0 ? buyPrice / buySize : 0;
      const el = document.getElementById('mt-unitprice-display');
      if (el) el.textContent = App.formatMoney(unitPrice) + (unit ? ' /' + unit : '');
    },
    // 售价计算器
    calcPrice() {
      const cost = parseFloat(document.getElementById('calc-cost').value) || 0;
      const other = parseFloat(document.getElementById('calc-other').value) || 0;
      const margin = parseFloat(document.getElementById('calc-margin').value) / 100;
      const totalCost = cost + other;
      const profit = totalCost * margin;
      const price = totalCost + profit;
      document.getElementById('calc-total-cost').textContent = App.formatMoney(totalCost);
      document.getElementById('calc-profit').textContent = App.formatMoney(profit);
      document.getElementById('calc-price').textContent = App.formatMoney(price);
    },
    useRecipeCost(id) {
      const r = cakeRecipes.find(x => x.id === id);
      if (r) {
        const c = (r.materials && Array.isArray(r.materials))
          ? r.materials.reduce((s, m) => s + (Number(m.totalPrice) || 0), 0)
          : (r.cost || 0);
        document.getElementById('calc-cost').value = c;
        Business.calcPrice();
      }
    },
    // 打开模态框
    openAddCost: () => openCostModal(),
    openAddRecipe: () => openRecipeModal(),
    editRecipe: (id) => openRecipeModal(id),
    openAddDesign: () => openDesignModal(),
    editDesign: (id) => openDesignModal(id),
    openAddOrder: () => openOrderModal(),
    editOrder: (id) => openOrderModal(id),
    openAddMaterial: () => openMaterialModal(),
    editMaterial: (id) => openMaterialModal(id),
    openAddShopping: () => openShoppingModal(),
    editShopping: (id) => openShoppingModal(id),
    // 删除
    async deleteCost(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.businessCosts, id); App.toast('已删除','success'); costs = await App.DB.getAll(App.DB.STORES.businessCosts); render(); },
    async deleteRecipe(id) { if (!confirm('确定删除这个食谱？')) return; await App.DB.delete(App.DB.STORES.cakeRecipes, id); App.toast('已删除','success'); cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes); render(); },
    async deleteDesign(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.cakeDesigns, id); App.toast('已删除','success'); cakeDesigns = await App.DB.getAll(App.DB.STORES.cakeDesigns); render(); },
    async deleteOrder(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.businessOrders, id); App.toast('已删除','success'); orders = await App.DB.getAll(App.DB.STORES.businessOrders); render(); },
    async deleteMaterial(id) { if (!confirm('确定删除这个材料？')) return; await App.DB.delete(App.DB.STORES.materialPrices, id); App.toast('已删除','success'); materials = await App.DB.getAll(App.DB.STORES.materialPrices); render(); },
    async deleteShopping(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.shoppingList, id); App.toast('已删除','success'); shopping = await App.DB.getAll(App.DB.STORES.shoppingList); render(); },
    // 购买清单勾选
    async toggleShopping(id) {
      const item = shopping.find(s => s.id === id);
      if (!item) return;
      item.bought = !item.bought;
      await App.DB.update(App.DB.STORES.shoppingList, item);
      shopping = await App.DB.getAll(App.DB.STORES.shoppingList);
      render();
    }
  };
});
