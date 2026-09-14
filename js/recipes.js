/**
 * recipes.js — 食谱收藏模块
 * 功能：记录小红书食谱 / 食物分类 / 食材清单 / 卡路里
 */

App.registerModule('recipe', async (container) => {
  let recipes = await App.DB.getAll(App.DB.STORES.recipes);
  let currentCategory = 'all';

  const categories = [
    { id: 'all', name: '全部', icon: '🍽️' },
    { id: 'breakfast', name: '早餐', icon: '🍳' },
    { id: 'lunch', name: '午餐', icon: '🍱' },
    { id: 'dinner', name: '晚餐', icon: '🍲' },
    { id: 'dessert', name: '甜点', icon: '🍰' },
    { id: 'snack', name: '小吃', icon: '🥨' },
    { id: 'drink', name: '饮品', icon: '🥤' },
    { id: 'other', name: '其他', icon: '🍴' },
  ];

  function render() {
    const filtered = currentCategory === 'all' ? recipes : recipes.filter(r => r.category === currentCategory);
    const sorted = filtered.sort((a, b) => b.createdAt - a.createdAt);

    container.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${categories.map(c => `
            <button class="btn ${currentCategory === c.id ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="Recipes.filterCategory('${c.id}')">
              ${c.icon} ${c.name}
            </button>
          `).join('')}
        </div>
        <button class="btn btn-primary btn-sm" onclick="Recipes.openAdd()">+ 添加食谱</button>
      </div>

      ${sorted.length === 0 ? `
        <div class="card">
          <div class="empty-state">
            <div class="empty-icon">📖</div>
            <p>还没有收藏食谱，添加你在小红书上看到的美食吧</p>
          </div>
        </div>
      ` : `
        <div class="grid-3">
          ${sorted.map(r => {
            const cat = categories.find(c => c.id === r.category);
            const ingredients = r.ingredients ? r.ingredients.filter(i => i.trim()) : [];
            return `
              <div class="recipe-card" onclick="Recipes.openDetail('${r.id}')">
                ${r.photo ? `<img src="${r.photo}" class="recipe-photo">` : ''}
                <div class="recipe-body">
                  <div class="recipe-title">${r.title}</div>
                  <div class="recipe-meta">
                    <span class="tag tag-blue">${cat ? cat.icon + ' ' + cat.name : r.category}</span>
                    ${r.calories ? `<span>🔥 ${r.calories} kcal</span>` : ''}
                  </div>
                  ${ingredients.length > 0 ? `
                    <div style="margin-top:8px;font-size:12px;color:var(--text-light);">
                      🥘 ${ingredients.length} 种食材
                    </div>
                  ` : ''}
                  ${r.sourceUrl ? `<div style="margin-top:6px;font-size:12px;"><a href="${r.sourceUrl}" target="_blank" style="color:var(--c-recipe);text-decoration:none;">🔗 小红书来源</a></div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  render();

  window.Recipes = {
    filterCategory(cat) {
      currentCategory = cat;
      render();
    },

    openAdd() {
      App.openModal('添加食谱', `
        <div class="form-group">
          <label class="form-label">照片</label>
          <div class="upload-area" id="recipe-upload" onclick="document.getElementById('recipe-photo').click()">
            <div class="upload-icon">📸</div>
            <p>点击上传美食照片</p>
          </div>
          <input type="file" id="recipe-photo" accept="image/*" style="display:none;" onchange="Recipes.previewPhoto(this)">
        </div>
        <div class="form-group">
          <label class="form-label">食谱名称</label>
          <input type="text" class="input" id="rec-title" placeholder="比如：番茄鸡蛋面">
        </div>
        <div class="form-group">
          <label class="form-label">分类</label>
          <select class="select" id="rec-category">
            ${categories.filter(c => c.id !== 'all').map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">小红书链接</label>
          <input type="url" class="input" id="rec-url" placeholder="粘贴小红书链接">
        </div>
        <div class="form-group">
          <label class="form-label">食材清单</label>
          <div id="ingredient-list">
            <div class="ingredient-item">
              <input type="text" class="input" placeholder="食材1" data-idx="0">
              <button class="action-btn" onclick="Recipes.removeIngredient(this)">❌</button>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" style="margin-top:8px;" onclick="Recipes.addIngredient()">+ 添加食材</button>
        </div>
        <div class="form-group">
          <label class="form-label">卡路里 (kcal)</label>
          <input type="number" class="input" id="rec-calories" placeholder="0" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">做法笔记</label>
          <textarea class="textarea" id="rec-notes" placeholder="简单记录做法步骤..."></textarea>
        </div>
      `, async () => {
        const title = document.querySelector('#rec-title').value.trim();
        const category = document.querySelector('#rec-category').value;
        const sourceUrl = document.querySelector('#rec-url').value.trim();
        const calories = parseInt(document.querySelector('#rec-calories').value) || 0;
        const notes = document.querySelector('#rec-notes').value.trim();
        const ingredients = Array.from(document.querySelectorAll('#ingredient-list input')).map(i => i.value.trim());
        const photoData = document.querySelector('#recipe-upload').dataset.photo || '';

        if (!title) {
          App.toast('请输入食谱名称', 'error');
          return;
        }

        await App.DB.add(App.DB.STORES.recipes, { title, category, sourceUrl, calories, ingredients, notes, photo: photoData });
        App.closeModal();
        App.toast('食谱已收藏', 'success');
        recipes = await App.DB.getAll(App.DB.STORES.recipes);
        render();
      });
    },

    addIngredient() {
      const list = document.getElementById('ingredient-list');
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'ingredient-item';
      div.innerHTML = `<input type="text" class="input" placeholder="食材${idx + 1}" data-idx="${idx}"><button class="action-btn" onclick="Recipes.removeIngredient(this)">❌</button>`;
      list.appendChild(div);
    },

    removeIngredient(btn) {
      const list = document.getElementById('ingredient-list');
      if (list.children.length > 1) {
        btn.parentElement.remove();
      }
    },

    async previewPhoto(input) {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { App.toast('图片需小于2MB', 'error'); return; }
      const base64 = await App.fileToBase64(file);
      const area = document.getElementById('recipe-upload');
      area.dataset.photo = base64;
      area.innerHTML = `<img src="${base64}" class="upload-preview"><p>点击更换</p>`;
    },

    async openDetail(id) {
      const recipe = recipes.find(r => r.id === id);
      if (!recipe) return;
      const cat = categories.find(c => c.id === recipe.category);
      const ingredients = recipe.ingredients ? recipe.ingredients.filter(i => i.trim()) : [];

      App.openModal(recipe.title, `
        ${recipe.photo ? `<img src="${recipe.photo}" style="width:100%;border-radius:12px;margin-bottom:14px;">` : ''}
        <div style="margin-bottom:16px;">
          <span class="tag tag-blue">${cat ? cat.icon + ' ' + cat.name : recipe.category}</span>
          ${recipe.calories ? `<span class="tag tag-orange" style="margin-left:8px;">🔥 ${recipe.calories} kcal</span>` : ''}
        </div>
        ${recipe.sourceUrl ? `
          <div class="form-group">
            <a href="${recipe.sourceUrl}" target="_blank" style="color:var(--c-recipe);font-size:14px;">🔗 查看小红书原文</a>
          </div>
        ` : ''}
        ${ingredients.length > 0 ? `
          <div class="form-group">
            <label class="form-label">🥘 食材清单</label>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${ingredients.map(i => `<span class="tag tag-green">${i}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        ${recipe.notes ? `
          <div class="form-group">
            <label class="form-label">📝 做法笔记</label>
            <div style="background:#f8f9fb;padding:14px;border-radius:8px;font-size:14px;line-height:1.6;white-space:pre-wrap;">${recipe.notes}</div>
          </div>
        ` : ''}
        <div class="modal-footer" style="margin-top:20px;">
          <button class="btn btn-danger btn-sm" onclick="Recipes.delete('${recipe.id}')">删除</button>
          <button class="btn btn-secondary btn-sm" onclick="App.closeModal()">关闭</button>
        </div>
      `);
    },

    async delete(id) {
      if (!confirm('确定删除这个食谱？')) return;
      await App.DB.delete(App.DB.STORES.recipes, id);
      App.closeModal();
      App.toast('食谱已删除', 'success');
      recipes = await App.DB.getAll(App.DB.STORES.recipes);
      render();
    }
  };
});
