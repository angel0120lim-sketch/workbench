/**
 * app.js — 主控制器 v4
 * Soft Macaron × Oil Painting · 头像管理 · 11大模块路由 · 侧边面板(日历+番茄钟+便签)
 */

// 模块配置
const MODULES = [
  { id: 'dashboard', name: '桌面', icon: '🏠', color: 'var(--c-dashboard)' },
  { id: 'finance', name: '财务管理', icon: '💰', color: 'var(--c-finance)' },
  { id: 'recipe', name: '食谱', icon: '🍳', color: 'var(--c-recipe)' },
  { id: 'learning', name: '学习', icon: '📚', color: 'var(--c-learning)' },
  { id: 'daily', name: '每日计划', icon: '🌸', color: 'var(--c-daily)' },
  { id: 'english', name: 'IELTS雅思', icon: '📚', color: 'var(--c-english)' },
  { id: 'fandom', name: '追星', icon: '🌟', color: 'var(--c-fandom)' },
  { id: 'business', name: '生意经营', icon: '🧁', color: 'var(--c-business)' },
  { id: 'selfmedia', name: '自媒体', icon: '📱', color: 'var(--c-media)' },
  { id: 'outfit', name: '穿搭', icon: '👗', color: 'var(--c-outfit)' },
  { id: 'piano', name: '钢琴打卡', icon: '🎹', color: 'var(--c-piano)' },
];

let currentModule = 'dashboard';
const MODULE_RENDERERS = {};

function registerModule(id, renderer) { MODULE_RENDERERS[id] = renderer; }

// ========== 初始化 ==========
async function init() {
  await DB.openDB();
  initTheme();
  renderNav();
  showDate();
  loadAvatar();
  initWeather();
  initMiniCalendar();
  initPomodoro();
  initStickyNotes();
  initHeaderButtons();
  navigate('dashboard');
}

// ========== 白天/黑夜主题 ==========
function initTheme() {
  const saved = DB.lsGet('theme', 'light');
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '🌙' : '☀️';
    btn.title = theme === 'dark' ? '当前：黑夜模式（点击切换白天）' : '当前：白天模式（点击切换黑夜）';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  DB.lsSet('theme', next);
  applyTheme(next);
  toast(next === 'dark' ? '已切换至黑夜模式 🌙' : '已切换至白天模式 ☀️', 'success');
}

// ========== 手动保存全部数据 ==========
async function saveAllData() {
  const btn = document.getElementById('save-all-btn');
  if (btn) {
    btn.classList.add('saving');
    setTimeout(() => btn.classList.remove('saving'), 600);
  }

  try {
    // 收集所有 IndexedDB store 数据
    const allData = {};
    const storeNames = Object.keys(DB.STORES);
    for (const key of storeNames) {
      const storeName = DB.STORES[key];
      try {
        const records = await DB.getAll(storeName);
        allData[key] = records;
      } catch (e) {
        allData[key] = [];
      }
    }

    // 收集 localStorage 数据
    const lsData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('wb_')) {
        try { lsData[k] = JSON.parse(localStorage.getItem(k)); } catch {}
      }
    }

    const backup = {
      _meta: {
        app: '工作台',
        version: 'v6.0',
        exportTime: new Date().toISOString(),
        storeCount: storeNames.length,
        totalRecords: Object.values(allData).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0),
      },
      indexedDB: allData,
      localStorage: lsData,
    };

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    a.href = url;
    a.download = `workbench-backup-${ts}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast(`已保存全部数据（${backup._meta.totalRecords} 条记录）💾`, 'success');
  } catch (e) {
    console.error('Save all failed:', e);
    toast('保存失败，请重试', 'error');
  }
}

// ========== Header 按钮 ==========
function initHeaderButtons() {
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  const saveBtn = document.getElementById('save-all-btn');
  if (saveBtn) saveBtn.addEventListener('click', saveAllData);
  const restoreBtn = document.getElementById('restore-btn');
  if (restoreBtn) restoreBtn.addEventListener('click', () => {
    document.getElementById('restore-file-input').click();
  });
  const fileInput = document.getElementById('restore-file-input');
  if (fileInput) fileInput.addEventListener('change', restoreData);
}

// ========== 导入恢复数据 ==========
async function restoreData(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    if (!backup.indexedDB && !backup._meta) {
      toast('文件格式不正确，请选择工作台备份文件', 'error');
      return;
    }

    let restoredCount = 0;

    // 恢复 IndexedDB 数据
    if (backup.indexedDB) {
      for (const [key, records] of Object.entries(backup.indexedDB)) {
        const storeName = DB.STORES[key];
        if (!storeName || !Array.isArray(records)) continue;
        // 先清空再写入
        await DB.clear(storeName);
        for (const record of records) {
          try {
            await DB.update(storeName, record);
            restoredCount++;
          } catch (e) {
            console.warn('Restore failed for record in', key, e);
          }
        }
      }
    }

    // 恢复 localStorage 数据
    if (backup.localStorage) {
      for (const [k, v] of Object.entries(backup.localStorage)) {
        if (k.startsWith('wb_')) {
          try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
        }
      }
    }

    toast(`已恢复 ${restoredCount} 条记录 📂`, 'success');
    // 重新加载当前页面
    setTimeout(() => navigate(currentModule), 800);
  } catch (e) {
    console.error('Restore failed:', e);
    toast('恢复失败，文件可能已损坏', 'error');
  }
}

// 导航渲染
function renderNav() {
  const nav = document.getElementById('nav');
  nav.innerHTML = MODULES.map(m => `
    <div class="nav-item ${m.id === currentModule ? 'active' : ''}" data-module="${m.id}">
      <span class="nav-icon">${m.icon}</span>
      <span class="nav-label">${m.name}</span>
    </div>
  `).join('');
  nav.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => navigate(item.dataset.module));
  });
}

// 导航
function navigate(moduleId) {
  // 清理桌面时钟计时器
  if (_dashboardClockTimer && moduleId !== 'dashboard') {
    clearInterval(_dashboardClockTimer);
    _dashboardClockTimer = null;
  }
  currentModule = moduleId;
  const mod = MODULES.find(m => m.id === moduleId);
  document.getElementById('page-title').textContent = mod ? mod.name : '';
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.module === moduleId);
  });
  const contentBody = document.getElementById('content-body');
  const renderer = MODULE_RENDERERS[moduleId];
  if (renderer) {
    renderer(contentBody);
  } else {
    contentBody.innerHTML = '<div class="empty-state"><div class="empty-icon">🌸</div><p>页面加载中...</p></div>';
  }
}

// ========== 头像管理 ==========
function loadAvatar() {
  const avatarData = DB.lsGet('avatar', null);
  const username = DB.lsGet('username', '我的工作台');
  const defaultEl = document.getElementById('avatar-default');
  const usernameEl = document.getElementById('sidebar-username');
  usernameEl.textContent = username;

  if (avatarData) {
    const wrap = document.getElementById('avatar-wrap');
    defaultEl.style.display = 'none';
    const img = document.createElement('img');
    img.src = avatarData;
    wrap.appendChild(img);
  }

  // 头像上传
  document.getElementById('avatar-wrap').addEventListener('click', () => {
    document.getElementById('avatar-input').click();
  });
  document.getElementById('avatar-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast('图片太大了，请选 3MB 以内的图片', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      DB.lsSet('avatar', ev.target.result);
      const wrap = document.getElementById('avatar-wrap');
      const existing = wrap.querySelector('img');
      if (existing) existing.remove();
      defaultEl.style.display = 'none';
      const img = document.createElement('img');
      img.src = ev.target.result;
      wrap.appendChild(img);
      toast('头像已更新', 'success');
    };
    reader.readAsDataURL(file);
  });
}

// 日期
function showDate() {
  const now = new Date();
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${days[now.getDay()]}`;
  document.getElementById('current-date').textContent = dateStr;
}

// ========== 模态框 ==========
function openModal(title, formHtml, onSave) {
  const overlay = document.getElementById('modal-overlay');
  const modal = document.getElementById('modal');
  modal.innerHTML = `
    <div class="modal-title">${title}</div>
    <div class="modal-body">${formHtml}</div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modal-cancel">取消</button>
      <button class="btn btn-primary" id="modal-save">保存</button>
    </div>
  `;
  overlay.classList.add('show');
  modal.querySelector('#modal-cancel').addEventListener('click', closeModal);
  modal.querySelector('#modal-save').addEventListener('click', () => { if (onSave) onSave(); });
}

function closeModal() { document.getElementById('modal-overlay').classList.remove('show'); }

// ========== Toast ==========
function toast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 300);
  }, 2200);
}

// ========== 工具函数 ==========
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMonthStr(date) {
  const d = date || new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(monthStr) {
  const [y, m] = monthStr.split('-');
  return `${y}年${parseInt(m)}月`;
}

function formatMoney(num) { return 'RM ' + Number(num || 0).toFixed(2); }

function fileToBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

// ========== 天气小组件 ==========
async function initWeather() {
  const widget = document.getElementById('weather-widget');
  const textEl = document.getElementById('weather-text');
  const iconEl = widget.querySelector('.w-icon');
  // 尝试获取免费天气数据（wttr.in，不需要 API key）
  try {
    const resp = await fetch('https://wttr.in/?format=j1');
    const data = await resp.json();
    const current = data.current_condition[0];
    const tempC = current.temp_C;
    const desc = current.weatherDesc[0].value;
    const code = current.weatherCode;
    // 简单图标映射
    const iconMap = { '113': '☀️', '116': '⛅', '122': '☁️', '143': '🌫️', '176': '🌦️', '200': '⛈️', '263': '🌦️', '308': '🌧️', '179': '🌨️' };
    iconEl.textContent = iconMap[code] || '🌤️';
    textEl.textContent = `${tempC}° ${desc}`;
  } catch (e) {
    // 离线或请求失败，显示季节性默认天气
    const month = new Date().getMonth();
    const seasons = [
      { icon: '🥶', text: '寒冷注意保暖' }, { icon: '🥶', text: '寒冷注意保暖' },
      { icon: '🌱', text: '初春微凉' }, { icon: '🌸', text: '春暖花开' },
      { icon: '🌤️', text: '温度适宜' }, { icon: '☀️', text: '夏日炎炎' },
      { icon: '☀️', text: '夏日炎炎' }, { icon: '🌊', text: '盛夏注意防暑' },
      { icon: '🍂', text: '秋意渐浓' }, { icon: '🍂', text: '秋高气爽' },
      { icon: '🌬️', text: '深秋转凉' }, { icon: '🥶', text: '寒冷注意保暖' },
    ];
    const s = seasons[month];
    iconEl.textContent = s.icon;
    textEl.textContent = s.text;
  }
}

// ========== 迷你日历 ==========
function initMiniCalendar() {
  let calDate = new Date();
  renderMiniCalendar(calDate);
}

function renderMiniCalendar(calDate) {
  const monthEl = document.getElementById('cal-month');
  const tableEl = document.getElementById('mini-cal');
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  monthEl.textContent = `${year}年${monthNames[month]}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const weekDays = ['日','一','二','三','四','五','六'];
  let html = '<tr>' + weekDays.map(d => `<th>${d}</th>`).join('') + '</tr>';

  let dayCount = 1;
  let cellCount = 0;
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  while (cellCount < totalCells) {
    if (cellCount % 7 === 0) html += '<tr>';
    if (cellCount < firstDay || dayCount > daysInMonth) {
      html += '<td></td>';
    } else {
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(dayCount).padStart(2,'0')}`;
      const isToday = dateStr === todayStr;
      html += `<td class="${isToday ? 'today' : ''}" data-date="${dateStr}">${dayCount}</td>`;
      dayCount++;
    }
    cellCount++;
    if (cellCount % 7 === 0) html += '</tr>';
  }
  tableEl.innerHTML = html;
}

// ========== 番茄钟 ==========
function initPomodoro() {
  let mode = 'focus'; // focus | break
  let timeLeft = 25 * 60;
  let running = false;
  let timer = null;
  const display = document.getElementById('pomo-display');
  const modeEl = document.getElementById('pomo-mode');
  const startBtn = document.getElementById('pomo-start');
  const resetBtn = document.getElementById('pomo-reset');

  function updateDisplay() {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    display.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }
  updateDisplay();

  startBtn.addEventListener('click', () => {
    if (running) {
      clearInterval(timer);
      running = false;
      startBtn.textContent = '继续';
    } else {
      running = true;
      startBtn.textContent = '暂停';
      timer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
          clearInterval(timer);
          running = false;
          if (mode === 'focus') {
            toast('专注完成！休息一下吧 🍅', 'success');
            mode = 'break';
            timeLeft = 5 * 60;
            modeEl.textContent = '休息模式';
          } else {
            toast('休息结束，继续加油！💪', 'success');
            mode = 'focus';
            timeLeft = 25 * 60;
            modeEl.textContent = '专注模式';
          }
          startBtn.textContent = '开始';
        }
        updateDisplay();
      }, 1000);
    }
  });

  resetBtn.addEventListener('click', () => {
    clearInterval(timer);
    running = false;
    mode = 'focus';
    timeLeft = 25 * 60;
    modeEl.textContent = '专注模式';
    startBtn.textContent = '开始';
    updateDisplay();
  });
}

// ========== 便签 ==========
function initStickyNotes() {
  const area = document.getElementById('sticky-notes-area');
  const addBtn = document.getElementById('add-sticky-note');
  renderStickyNotes();

  addBtn.addEventListener('click', () => {
    const notes = DB.lsGet('stickyNotes', []);
    notes.push({ id: Date.now().toString(), text: '', color: 'vanilla' });
    DB.lsSet('stickyNotes', notes);
    renderStickyNotes();
  });

  function renderStickyNotes() {
    const notes = DB.lsGet('stickyNotes', []);
    if (notes.length === 0) {
      area.innerHTML = '<p style="font-size:12px;color:var(--text-light);text-align:center;padding:12px 0;">点击下方按钮新建便签</p>';
      return;
    }
    const colors = { vanilla: 'var(--vanilla)', sakura: 'var(--sakura)', mint: 'var(--mint)', sky: 'var(--sky)', lavender: 'var(--lavender)' };
    area.innerHTML = notes.map(n => `
      <div class="sticky-note" style="background:${colors[n.color] || colors.vanilla};" data-id="${n.id}">
        <span class="sn-delete" onclick="deleteStickyNote('${n.id}')">✕</span>
        <textarea class="sticky-note-input" placeholder="写点什么..." data-id="${n.id}">${n.text || ''}</textarea>
      </div>
    `).join('');
    // 绑定输入事件
    area.querySelectorAll('.sticky-note-input').forEach(input => {
      input.addEventListener('input', (e) => {
        const id = e.target.dataset.id;
        const notes = DB.lsGet('stickyNotes', []);
        const note = notes.find(n => n.id === id);
        if (note) { note.text = e.target.value; DB.lsSet('stickyNotes', notes); }
      });
    });
  }

  window.deleteStickyNote = (id) => {
    let notes = DB.lsGet('stickyNotes', []);
    notes = notes.filter(n => n.id !== id);
    DB.lsSet('stickyNotes', notes);
    renderStickyNotes();
  };
}

// ========== 启动 ==========
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });
  init().catch(err => {
    console.error('初始化失败:', err);
    toast('初始化失败，请刷新重试', 'error');
  });
});

// 暴露全局
window.App = {
  navigate, registerModule, openModal, closeModal, toast,
  formatDate, getTodayStr, getMonthStr, getMonthLabel, formatMoney,
  fileToBase64, DB,
  toggleTheme, saveAllData, restoreData,
};

// ========== 桌面 ==========
let _dashboardClockTimer = null;

// ========== 每日经文（圣经和合本）==========
const BIBLE_VERSES = [
  { ref: '创世记 1:1', text: '起初，神创造天地。' },
  { ref: '创世记 1:27', text: '神就照着自己的形像造人，乃是照着他的形像造男造女。' },
  { ref: '出埃及记 14:14', text: '耶和华必为你们争战；你们只管静默，不要作声。' },
  { ref: '申命记 31:6', text: '你们当刚强壮胆，不要害怕，也不要畏惧他们；因为耶和华你的神和你同去。' },
  { ref: '约书亚记 1:9', text: '你当刚强壮胆！不要惧怕，也不要惊惶；因为你无论往哪里去，耶和华你的神必与你同在。' },
  { ref: '路得记 1:16', text: '你往哪里去，我也往那里去；你在哪里住宿，我也在那里住宿；你的国就是我的国，你的神就是我的神。' },
  { ref: '撒母耳记上 16:7', text: '耶和华不像人看人：人是看外貌；耶和华是看内心。' },
  { ref: '诗篇 1:1', text: '不从恶人的计谋，不站罪人的道路，不坐亵慢人的座位。' },
  { ref: '诗篇 23:1', text: '耶和华是我的牧者，我必不至缺乏。' },
  { ref: '诗篇 23:4', text: '我虽然行过死荫的幽谷，也不怕遭害，因为你与我同在；你的杖，你的竿，都安慰我。' },
  { ref: '诗篇 23:6', text: '我一生一世必有恩惠慈爱随着我；我且要住在耶和华的殿中，直到永远。' },
  { ref: '诗篇 46:1', text: '神是我们的避难所，是我们的力量，是我们在患难中随时的帮助。' },
  { ref: '诗篇 46:10', text: '你们要休息，要知道我是神！我必在外邦中被尊崇，在遍地上也被尊崇。' },
  { ref: '诗篇 91:1', text: '住在至高者隐密处的，必住在全能者的荫下。' },
  { ref: '诗篇 119:105', text: '你的话是我脚前的灯，是我路上的光。' },
  { ref: '诗篇 127:1', text: '若不是耶和华建造房屋，建造的人就枉然劳力；若不是耶和华看守城池，看守的人就枉然警醒。' },
  { ref: '诗篇 139:14', text: '我要称谢你，因我受造，奇妙可畏；你的作为奇妙，这是我心深知道的。' },
  { ref: '箴言 3:5', text: '你要专心仰赖耶和华，不可倚靠自己的聪明。' },
  { ref: '箴言 3:6', text: '在你一切所行的事上都要认定他，他必指引你的路。' },
  { ref: '箴言 16:9', text: '人心筹算自己的道路；惟耶和华指引他的脚步。' },
  { ref: '箴言 22:6', text: '教养孩童，使他走当行的道，就是到老他也不偏离。' },
  { ref: '传道书 3:1', text: '凡事都有定期，天下万务都有定时。' },
  { ref: '传道书 12:13', text: '总意就是：敬畏神，谨守他的诫命，这是人所当尽的本分。' },
  { ref: '雅歌 1:2', text: '愿他用口与我亲嘴；因你的爱情比酒更美。' },
  { ref: '以赛亚书 40:31', text: '但那等候耶和华的必从新得力。他们必如鹰展翅上腾；他们奔跑却不困倦，行走却不疲乏。' },
  { ref: '以赛亚书 41:10', text: '你不要害怕，因为我与你同在；不要惊惶，因为我是你的神。我必坚固你，我必帮助你。' },
  { ref: '以赛亚书 53:5', text: '因他受的刑罚，我们得平安；因他受的鞭伤，我们得医治。' },
  { ref: '以赛亚书 55:8', text: '耶和华说：我的意念非同你们的意念；我的道路非同你们的道路。' },
  { ref: '耶利米书 29:11', text: '我知道我向你们所怀的意念是赐平安的意念，不是降灾祸的意念，要叫你们末后有指望。' },
  { ref: '耶利米书 33:3', text: '你求告我，我就应允你，并将你所不知道、又大又难的事指示你。' },
  { ref: '但以理书 3:17', text: '我们所事奉的神能将我们从烈火的窑中救出来。王啊，他也必救我们脱离你的手。' },
  { ref: '弥迦书 6:8', text: '世人哪，耶和华已指示你何为善。他向你所要的是什么呢？就是你行公义，好怜悯，存谦卑的心，与你的神同行。' },
  { ref: '哈巴谷书 3:19', text: '主耶和华是我的力量；他使我的脚快如母鹿的蹄，又使我稳行在高处。' },
  { ref: '马太福音 5:3', text: '虚心的人有福了！因为天国是他们的。' },
  { ref: '马太福音 5:8', text: '清心的人有福了！因为他们必得见神。' },
  { ref: '马太福音 5:16', text: '你们的光也当这样照在人前，叫他们看见你们的好行为，便将荣耀归给你们在天上的父。' },
  { ref: '马太福音 6:33', text: '你们要先求他的国和他的义，这些东西都要加给你们了。' },
  { ref: '马太福音 11:28', text: '凡劳苦担重担的人可以到我这里来，我就使你们得安息。' },
  { ref: '马太福音 28:20', text: '凡我所吩咐你们的，都教训他们遵守，我就常与你们同在，直到世界的末了。' },
  { ref: '马可福音 11:24', text: '凡你们祷告祈求的，无论是什么，只要信是得着的，就必得着。' },
  { ref: '路加福音 6:31', text: '你们愿意人怎样待你们，你们也要怎样待人。' },
  { ref: '约翰福音 3:16', text: '神爱世人，甚至将他的独生子赐给他们，叫一切信他的，不至灭亡，反得永生。' },
  { ref: '约翰福音 8:32', text: '你们必晓得真理，真理必叫你们得以自由。' },
  { ref: '约翰福音 14:6', text: '耶稣说：我就是道路、真理、生命；若不藉着我，没有人能到父那里去。' },
  { ref: '约翰福音 15:5', text: '我是葡萄树，你们是枝子。常在我里面的，我也常在他里面，这人就多结果子。' },
  { ref: '约翰福音 16:33', text: '在世上，你们有苦难；但你们可以放心，我已经胜了世界。' },
  { ref: '使徒行传 1:8', text: '但圣灵降临在你们身上，你们就必得着能力，并要在耶路撒冷、犹太全地，和撒玛利亚，直到地极，作我的见证。' },
  { ref: '罗马书 8:28', text: '我们晓得万事都互相效力，叫爱神的人得益处，就是按他旨意被召的人。' },
  { ref: '罗马书 8:31', text: '既是这样，还有什么说的呢？神若帮助我们，谁能敌挡我们呢？' },
  { ref: '罗马书 12:2', text: '不要效法这个世界，只要心意更新而变化，叫你们察验何为神的善良、纯全、可喜悦的旨意。' },
  { ref: '罗马书 12:21', text: '你不可为恶所胜，反要以善胜恶。' },
  { ref: '哥林多前书 13:4', text: '爱是恒久忍耐，又有恩慈；爱是不嫉妒；爱是不自夸，不张狂。' },
  { ref: '哥林多前书 13:13', text: '如今常存的有信，有望，有爱这三样，其中最大的是爱。' },
  { ref: '哥林多后书 5:7', text: '因我们行事为人是凭着信心，不是凭着眼见。' },
  { ref: '哥林多后书 5:17', text: '若有人在基督里，他就是新造的人，旧事已过，都变成新的了。' },
  { ref: '加拉太书 5:22', text: '圣灵所结的果子，就是仁爱、喜乐、和平、忍耐、恩慈、良善、信实。' },
  { ref: '以弗所书 2:8', text: '你们得救是本乎恩，也因着信；这并不是出于自己，乃是神所赐的。' },
  { ref: '以弗所书 4:32', text: '并要以恩慈相待，存怜悯的心，彼此饶恕，正如神在基督里饶恕了你们一样。' },
  { ref: '腓立比书 4:6', text: '应当一无挂虑，只要凡事藉着祷告、祈求，和感谢，将你们所要的告诉神。' },
  { ref: '腓立比书 4:7', text: '神所赐、出人意外的平安必在基督耶稣里保守你们的心怀意念。' },
  { ref: '腓立比书 4:13', text: '我靠着那加给我力量的，凡事都能做。' },
  { ref: '腓立比书 4:19', text: '我的神必照他荣耀的丰富，在基督耶稣里，使你们一切所需用的都充足。' },
  { ref: '歌罗西书 3:23', text: '无论做什么，都要从心里做，像是给主做的，不是给人做的。' },
  { ref: '帖撒罗尼迦前书 5:16', text: '要常常喜乐，不住的祷告，凡事谢恩；因为这是神在基督耶稣里向你们所定的旨意。' },
  { ref: '提摩太前书 6:12', text: '你要为真道打那美好的仗，持定永生。' },
  { ref: '提摩太后书 1:7', text: '因为神赐给我们，不是胆怯的心，乃是刚强、仁爱、谨守的心。' },
  { ref: '希伯来书 11:1', text: '信就是所望之事的实底，是未见之事的确据。' },
  { ref: '希伯来书 13:8', text: '耶稣基督，昨日、今日、一直到永远、是一样的。' },
  { ref: '雅各书 1:5', text: '你们中间若有缺少智慧的，应当求那厚赐与众人、也不斥责人的神，主就必赐给他。' },
  { ref: '雅各书 1:17', text: '各样美善的恩赐和各样全备的赏赐都是从上头来的，从众光之父那里降下来的。' },
  { ref: '彼得前书 5:7', text: '你们要将一切的忧虑卸给神，因为他顾念你们。' },
  { ref: '约翰一书 4:8', text: '没有爱心的，就不认识神，因为神就是爱。' },
  { ref: '约翰一书 4:19', text: '我们爱，因为神先爱我们。' },
  { ref: '启示录 21:4', text: '神要擦去他们一切的眼泪；不再有死亡，也不再有悲哀、哭号、疼痛，因为以前的事都过去了。' },
  { ref: '启示录 22:13', text: '我是阿拉法，我是俄梅戛；我是首先的，我是末后的；我是初，我是终。' },
];

function getDailyVerse() {
  const d = new Date();
  const dayIdx = d.getFullYear() * 365 + (d.getMonth() + 1) * 31 + d.getDate();
  return BIBLE_VERSES[dayIdx % BIBLE_VERSES.length];
}

registerModule('dashboard', async (container) => {
  // 使用 allSettled 防止某个 store 失败导致整个页面崩溃
  const results = await Promise.allSettled([
    DB.getAll(DB.STORES.expenses), DB.getAll(DB.STORES.recipes),
    DB.getAll(DB.STORES.learningPlans), DB.getAll(DB.STORES.dailyTasks),
    DB.getAll(DB.STORES.englishPlans), DB.getAll(DB.STORES.merchPurchases),
    DB.getAll(DB.STORES.businessOrders), DB.getAll(DB.STORES.smPlans),
    DB.getAll(DB.STORES.outfitItems), DB.getAll(DB.STORES.pianoCheckins),
    DB.getAll(DB.STORES.workEntries), DB.getAll(DB.STORES.ieltsRecords),
  ]);
  const val = (i) => results[i].status === 'fulfilled' ? results[i].value : [];
  const expenses = val(0), recipes = val(1), learnPlans = val(2), tasks = val(3);
  const engPlans = val(4), merch = val(5), orders = val(6), smPlans = val(7);
  const outfitItems = val(8), pianoCheckins = val(9), workEntries = val(10), ieltsRecords = val(11);

  const todayStr = getTodayStr();
  const todayExp = expenses.filter(e => e.type !== 'income' && e.date === todayStr).reduce((s, e) => s + Number(e.amount), 0);
  const todayInc = expenses.filter(e => e.type === 'income' && e.date === todayStr).reduce((s, e) => s + Number(e.amount), 0);
  const monthStr = todayStr.substring(0, 7);
  const monthExp = expenses.filter(e => e.type !== 'income' && e.date && e.date.startsWith(monthStr)).reduce((s, e) => s + Number(e.amount), 0);
  const todayTasks = tasks.filter(t => t.date === todayStr);
  const todayDone = todayTasks.filter(t => t.status === 'done').length;
  const merchTotal = merch.reduce((s, m) => s + Number(m.price), 0);
  const orderProfit = orders.reduce((s, o) => s + (Number(o.price) - Number(o.cost)), 0);
  const pendingSm = smPlans.filter(p => p.status !== 'published').length;

  // 今日学习计划数
  const todayLearn = learnPlans.filter(p => p.date === todayStr).length;
  // 今日 IELTS 测试数
  const todayIelts = ieltsRecords.filter(r => r.date === todayStr).length;
  // 今日工作时长（分钟）
  const todayWorkMin = workEntries.filter(w => w.date === todayStr).reduce((s, w) => s + Number(w.duration || 0), 0);

  // 今日完成进度条
  const totalTasks = todayTasks.length + todayLearn + todayIelts;
  const doneTasks = todayDone + learnPlans.filter(p => p.date === todayStr && p.status === 'done').length + todayIelts;
  const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  // 钢琴打卡连签
  const pianoDates = pianoCheckins.map(c => c.date);
  let pianoStreak = 0;
  const d = new Date();
  while (pianoDates.includes(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)) {
    pianoStreak++;
    d.setDate(d.getDate() - 1);
  }

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 6) return '夜深啦';
    if (h < 12) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  })();

  const username = DB.lsGet('username', '小可爱');

  const cards = [
    { icon: '💰', label: '今日支出', value: formatMoney(todayExp), color: 'var(--c-finance)', module: 'finance' },
    { icon: '📈', label: '今日收入', value: formatMoney(todayInc), color: '#6FBE7E', module: 'finance' },
    { icon: '✅', label: '今日待办', value: `${todayDone}/${todayTasks.length}`, color: 'var(--c-daily)', module: 'daily' },
    { icon: '⏱', label: '今日工作', value: `${Math.floor(todayWorkMin/60)}h ${todayWorkMin%60}m`, color: 'var(--c-daily)', module: 'daily' },
    { icon: '📚', label: '今日学习', value: `${todayLearn}项`, color: 'var(--c-learning)', module: 'learning' },
    { icon: '🔤', label: 'IELTS测试', value: `${todayIelts}次`, color: 'var(--c-english)', module: 'english' },
    { icon: '🍳', label: '收藏食谱', value: `${recipes.length}个`, color: 'var(--c-recipe)', module: 'recipe' },
    { icon: '🌟', label: '周边花费', value: formatMoney(merchTotal), color: 'var(--c-fandom)', module: 'fandom' },
    { icon: '🧁', label: '烘焙利润', value: formatMoney(orderProfit), color: 'var(--c-business)', module: 'business' },
    { icon: '👗', label: '衣橱单品', value: `${outfitItems.length}件`, color: 'var(--c-outfit)', module: 'outfit' },
    { icon: '🎹', label: '钢琴连签', value: `${pianoStreak}天`, color: 'var(--c-piano)', module: 'piano' },
  ];

  container.innerHTML = `
    <div class="bible-verse-card">
      <div class="bible-verse-header">
        <span class="bible-verse-icon">📖</span>
        <span class="bible-verse-label">今日经文 · 每日一节</span>
      </div>
      <div class="bible-verse-content">"${getDailyVerse().text}"</div>
      <div class="bible-verse-ref">— ${getDailyVerse().ref}</div>
    </div>

    <div class="welcome-banner">
      <h2>${greeting}，${username}！🌸</h2>
      <p>欢迎回到你的马卡龙工作台，今天也要元气满满鸭～ ✨</p>
    </div>

    <!-- 时间 + 日期 + 电量 -->
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">
          <div id="dashboard-clock" style="font-size:36px;font-weight:800;color:var(--text);letter-spacing:1px;">--:--:--</div>
          <div>
            <div id="dashboard-date" style="font-size:15px;font-weight:600;color:var(--text-secondary);"></div>
            <div id="dashboard-weekday" style="font-size:13px;color:var(--text-light);margin-top:2px;"></div>
          </div>
        </div>
        <div id="battery-widget" style="display:flex;align-items:center;gap:8px;padding:8px 16px;background:var(--mint);border-radius:var(--r-sm);">
          <span id="battery-icon" style="font-size:24px;">🔋</span>
          <div>
            <div id="battery-level" style="font-size:16px;font-weight:700;color:var(--text);">--%</div>
            <div id="battery-status" style="font-size:11px;color:var(--text-light);">电量获取中</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 今日完成进度条 -->
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:16px;font-weight:700;color:var(--text);">📊 今日完成进度</span>
        <span style="font-size:20px;font-weight:800;color:var(--c-daily);">${progressPct}%</span>
      </div>
      <div class="progress-bar" style="height:22px;border-radius:11px;background:var(--soft-peach);">
        <div class="progress-fill" style="width:${progressPct}%;height:100%;border-radius:11px;background:linear-gradient(90deg,var(--mint),var(--sakura),var(--vanilla));transition:width 0.5s ease;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:var(--text-light);">
        <span>已完成 ${doneTasks} 项</span>
        <span>总计 ${totalTasks} 项</span>
      </div>
    </div>

    <div class="grid-4">
      ${cards.map(c => `
        <div class="stat-card" style="cursor:pointer;" onclick="App.navigate('${c.module}')">
          <div class="stat-icon">${c.icon}</div>
          <div class="stat-value" style="color:${c.color};">${c.value}</div>
          <div class="stat-label">${c.label}</div>
        </div>
      `).join('')}
    </div>

    <div class="grid-2" style="margin-top:18px;">
      <div class="card">
        <div class="card-title">📅 今日待办</div>
        ${todayTasks.length === 0 ? '<p style="color:var(--text-light);font-size:14px;">今天没有待办，去玩耍吧～ 🎉</p>' : `
          ${todayTasks.map(t => `
            <div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">
              <span>${t.status === 'done' ? '🌸' : '🌷'}</span>
              <span style="flex:1;font-size:14px;${t.status === 'done' ? 'text-decoration:line-through;color:var(--text-light);' : ''}">${t.name}</span>
              ${t.tag ? `<span class="tag tag-gray">${t.tag}</span>` : ''}
            </div>
          `).join('')}
        `}
        ${todayTasks.length > 0 ? `<div style="margin-top:12px;"><button class="btn btn-secondary btn-sm" onclick="App.navigate('daily')">查看全部</button></div>` : ''}
      </div>
      <div class="card">
        <div class="card-title">🚀 全部入口</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${MODULES.filter(m => m.id !== 'dashboard').map(m => `
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px;background:var(--soft-purple);border-radius:12px;cursor:pointer;min-width:72px;transition:all 0.2s;" onmouseover="this.style.background='#EDE5F8'" onmouseout="this.style.background='var(--soft-purple)'" onclick="App.navigate('${m.id}')">
              <span style="font-size:22px;">${m.icon}</span>
              <span style="font-size:11px;color:var(--text-secondary);font-weight:600;">${m.name}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
    <div class="grid-2" style="margin-top:18px;">
      <div class="card">
        <div class="card-title">📱 自媒体待发布</div>
        <p style="font-size:14px;color:var(--text-secondary);">${pendingSm} 个内容待发布，冲鸭！</p>
        <div style="margin-top:8px;"><button class="btn btn-secondary btn-sm" onclick="App.navigate('selfmedia')">去管理</button></div>
      </div>
      <div class="card">
        <div class="card-title">💡 今日小贴士</div>
        <p style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
          所有数据保存在本地，刷新/重启/关机都不会丢 📦<br>
          点击左上角头像可以上传你的专属头像哦～ 🌸
        </p>
      </div>
    </div>
  `;

  // ========== 实时时钟 ==========
  if (_dashboardClockTimer) clearInterval(_dashboardClockTimer);
  function updateClock() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    const clockEl = document.getElementById('dashboard-clock');
    if (clockEl) clockEl.textContent = `${h}:${m}:${s}`;

    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const dateEl = document.getElementById('dashboard-date');
    if (dateEl) dateEl.textContent = `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`;
    const weekdayEl = document.getElementById('dashboard-weekday');
    if (weekdayEl) weekdayEl.textContent = `星期${days[now.getDay()]}`;
  }
  updateClock();
  _dashboardClockTimer = setInterval(updateClock, 1000);

  // ========== 电量获取 ==========
  initBatteryWidget();
});

// 电量小组件
async function initBatteryWidget() {
  const iconEl = document.getElementById('battery-icon');
  const levelEl = document.getElementById('battery-level');
  const statusEl = document.getElementById('battery-status');
  if (!iconEl || !levelEl || !statusEl) return;

  if (navigator.getBattery) {
    try {
      const battery = await navigator.getBattery();
      function updateBattery() {
        const pct = Math.round(battery.level * 100);
        levelEl.textContent = `${pct}%`;
        if (battery.charging) {
          iconEl.textContent = '🔌';
          statusEl.textContent = '充电中';
        } else if (pct > 50) {
          iconEl.textContent = '🔋';
          statusEl.textContent = '电量充足';
        } else if (pct > 20) {
          iconEl.textContent = '🪫';
          statusEl.textContent = '电量偏低';
        } else {
          iconEl.textContent = '🪫';
          statusEl.textContent = '电量不足，请充电！';
        }
      }
      updateBattery();
      battery.addEventListener('levelchange', updateBattery);
      battery.addEventListener('chargingchange', updateBattery);
    } catch (e) {
      iconEl.textContent = '🔋';
      levelEl.textContent = 'N/A';
      statusEl.textContent = '无法获取电量';
    }
  } else {
    // 浏览器不支持 Battery API
    iconEl.textContent = '🔋';
    levelEl.textContent = 'N/A';
    statusEl.textContent = '浏览器不支持电量获取';
  }
}
