/**
 * business.js — 生意经营模块（私人烘焙）
 * 功能：成本记录 / 蛋糕食谱库 / 售价计算器 / 蛋糕造型记录 / 利润统计
 */

App.registerModule('business', async (container) => {
  let costs = await App.DB.getAll(App.DB.STORES.businessCosts);
  let cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes);
  let cakeDesigns = await App.DB.getAll(App.DB.STORES.cakeDesigns);
  let orders = await App.DB.getAll(App.DB.STORES.businessOrders);
  let currentTab = 'overview';

  function render() {
    const totalCost = costs.reduce((s, c) => s + Number(c.amount), 0);
    const totalRevenue = orders.reduce((s, o) => s + Number(o.price), 0);
    const totalOrderCost = orders.reduce((s, o) => s + Number(o.cost), 0);
    const totalProfit = totalRevenue - totalOrderCost;

    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#55a5ff,#00cec9);margin-bottom:20px;padding:24px;">
        <h2 style="font-size:20px;margin-bottom:6px;">🧁 私人烘焙工作室</h2>
        <p style="font-size:13px;opacity:0.9;">成本 · 食谱 · 售价 · 造型 · 利润，一站管理</p>
      </div>

      <div class="tabs" id="biz-tabs">
        <div class="tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">📊 经营概览</div>
        <div class="tab ${currentTab === 'costs' ? 'active' : ''}" data-tab="costs">💸 成本记录</div>
        <div class="tab ${currentTab === 'recipes' ? 'active' : ''}" data-tab="recipes">🍰 蛋糕食谱</div>
        <div class="tab ${currentTab === 'calc' ? 'active' : ''}" data-tab="calc">🧮 售价计算</div>
        <div class="tab ${currentTab === 'designs' ? 'active' : ''}" data-tab="designs">🎨 蛋糕造型</div>
        <div class="tab ${currentTab === 'orders' ? 'active' : ''}" data-tab="orders">📦 订单利润</div>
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
        </div>
        ${cakeRecipes.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🍰</div><p>还没有蛋糕食谱</p></div></div>` : `
          <div class="grid-2">
            ${cakeRecipes.map(r => `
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
                ${r.ingredients && r.ingredients.length > 0 ? `
                  <div style="margin-top:12px;">
                    <div style="font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">🥘 食材</div>
                    ${r.ingredients.map(i => `<div style="font-size:13px;padding:3px 0;">• ${i}</div>`).join('')}
                  </div>
                ` : ''}
                <div style="margin-top:12px;padding:8px 12px;background:#f8f9fb;border-radius:6px;">
                  <span style="font-size:13px;color:var(--text-secondary);">材料成本参考：</span>
                  <span style="font-size:15px;font-weight:700;color:var(--c-business);">${App.formatMoney(r.cost || 0)}</span>
                </div>
                ${r.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-secondary);">${r.notes}</div>` : ''}
              </div>
            `).join('')}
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
                ${cakeRecipes.map(r => `
                  <tr>
                    <td style="font-weight:600;">${r.name}</td>
                    <td class="num-right">${App.formatMoney(r.cost || 0)}</td>
                    <td class="num-right" style="color:var(--c-business);font-weight:600;">${App.formatMoney((r.cost || 0) * 2)}</td>
                    <td><button class="btn btn-secondary btn-sm" onclick="Business.useRecipeCost('${r.id}')">填入计算器</button></td>
                  </tr>
                `).join('')}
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

  // ========== 蛋糕食谱 ==========
  function openRecipeModal(id) {
    const isEdit = !!id;
    const existing = isEdit ? cakeRecipes.find(r => r.id === id) : null;
    App.openModal(isEdit ? '编辑食谱' : '添加蛋糕食谱', `
      <div class="form-group"><label class="form-label">名称</label><input type="text" class="input" id="cr-name" placeholder="如：草莓奶油蛋糕" value="${existing ? existing.name : ''}"></div>
      <div class="form-group"><label class="form-label">食材清单</label>
        <div id="cr-ingredients">
          ${(existing && existing.ingredients && existing.ingredients.length > 0 ? existing.ingredients : ['']).map((ing, i) => `
            <div class="ingredient-item"><input type="text" class="input" placeholder="食材+用量" value="${ing}" data-idx="${i}"><button class="action-btn" onclick="Business.removeIngredient(this)">❌</button></div>
          `).join('')}
        </div>
        <button class="btn btn-secondary btn-sm" style="margin-top:8px;" onclick="Business.addIngredient()">+ 添加食材</button>
      </div>
      <div class="form-group"><label class="form-label">材料成本</label><input type="number" class="input" id="cr-cost" placeholder="0.00" step="0.01" min="0" value="${existing ? existing.cost || '' : ''}"></div>
      <div class="form-group"><label class="form-label">份数</label><input type="number" class="input" id="cr-servings" placeholder="1" min="1" value="${existing ? existing.servings || 1 : 1}"></div>
      <div class="form-group"><label class="form-label">做法笔记</label><textarea class="textarea" id="cr-notes" placeholder="步骤要点...">${existing ? existing.notes || '' : ''}</textarea></div>
    `, async () => {
      const name = document.querySelector('#cr-name').value.trim();
      const ingredients = Array.from(document.querySelectorAll('#cr-ingredients input')).map(i => i.value.trim()).filter(v => v);
      const cost = parseFloat(document.querySelector('#cr-cost').value) || 0;
      const servings = parseInt(document.querySelector('#cr-servings').value) || 1;
      const notes = document.querySelector('#cr-notes').value.trim();
      if (!name) { App.toast('请输入食谱名称', 'error'); return; }
      if (isEdit) {
        existing.name = name; existing.ingredients = ingredients; existing.cost = cost; existing.servings = servings; existing.notes = notes;
        await App.DB.update(App.DB.STORES.cakeRecipes, existing);
        App.toast('食谱已更新', 'success');
      } else {
        await App.DB.add(App.DB.STORES.cakeRecipes, { name, ingredients, cost, servings, notes });
        App.toast('食谱已添加', 'success');
      }
      App.closeModal();
      cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes);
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
    addIngredient() {
      const list = document.getElementById('cr-ingredients');
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'ingredient-item';
      div.innerHTML = `<input type="text" class="input" placeholder="食材+用量" data-idx="${idx}"><button class="action-btn" onclick="Business.removeIngredient(this)">❌</button>`;
      list.appendChild(div);
    },
    removeIngredient(btn) {
      const list = document.getElementById('cr-ingredients');
      if (list.children.length > 1) btn.parentElement.remove();
    },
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
        document.getElementById('calc-cost').value = r.cost || 0;
        Business.calcPrice();
      }
    },
    openAddCost: () => openCostModal(),
    openAddRecipe: () => openRecipeModal(),
    editRecipe: (id) => openRecipeModal(id),
    openAddDesign: () => openDesignModal(),
    editDesign: (id) => openDesignModal(id),
    openAddOrder: () => openOrderModal(),
    editOrder: (id) => openOrderModal(id),
    async deleteCost(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.businessCosts, id); App.toast('已删除','success'); costs = await App.DB.getAll(App.DB.STORES.businessCosts); render(); },
    async deleteRecipe(id) { if (!confirm('确定删除这个食谱？')) return; await App.DB.delete(App.DB.STORES.cakeRecipes, id); App.toast('已删除','success'); cakeRecipes = await App.DB.getAll(App.DB.STORES.cakeRecipes); render(); },
    async deleteDesign(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.cakeDesigns, id); App.toast('已删除','success'); cakeDesigns = await App.DB.getAll(App.DB.STORES.cakeDesigns); render(); },
    async deleteOrder(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.businessOrders, id); App.toast('已删除','success'); orders = await App.DB.getAll(App.DB.STORES.businessOrders); render(); }
  };
});
