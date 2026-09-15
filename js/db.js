/**
 * db.js — IndexedDB 封装层
 * 所有数据持久化都在这里，刷新/重启/关机后不丢失
 */

const DB_NAME = 'WorkbenchDB';
const DB_VERSION = 6;

// 数据库 store 定义
const STORES = {
  expenses: 'expenses',             // 每日花销（含收入/支出 type 字段）
  savings: 'savings',               // 储蓄项目
  savingsRecords: 'savingsRecords', // 储蓄存取记录
  financeAccounts: 'financeAccounts', // 多账户系统
  financeTransfers: 'financeTransfers', // 账户间转账
  recipes: 'recipes',               // 食谱
  learningPlans: 'learningPlans',   // 学习计划
  dailyTasks: 'dailyTasks',         // 每日计划
  workEntries: 'workEntries',       // 工作时长记录
  englishPlans: 'englishPlans',     // 英文学习
  englishShows: 'englishShows',     // 英文看戏计划
  ieltsRecords: 'ieltsRecords',     // IELTS 雅思测试记录（听写/默写批改）
  fandomNews: 'fandomNews',         // 追星消息
  fandomLinks: 'fandomLinks',       // 追星链接
  merchPurchases: 'merchPurchases', // 周边购买
  businessCosts: 'businessCosts',   // 烘焙成本
  cakeRecipes: 'cakeRecipes',       // 蛋糕食谱
  cakeDesigns: 'cakeDesigns',       // 蛋糕造型
  businessOrders: 'businessOrders', // 烘焙订单
  materialPrices: 'materialPrices', // 材料固定售价表
  shoppingList: 'shoppingList',     // 购买清单
  smPlans: 'smPlans',               // 自媒体内容计划
  smAccounts: 'smAccounts',         // 自媒体账号数据
  smInspirations: 'smInspirations', // 自媒体灵感
  smIncome: 'smIncome',             // 自媒体收入
  outfitItems: 'outfitItems',       // 衣橱单品
  outfitCombos: 'outfitCombos',     // 搭配方案
  outfitInspirations: 'outfitInspirations', // 审美积累
  pianoExercises: 'pianoExercises', // 钢琴基础练习
  pianoSongs: 'pianoSongs',         // 钢琴歌曲学习
  pianoCheckins: 'pianoCheckins',   // 钢琴打卡记录
  settings: 'settings',             // 自定义设置（种类/科目等）
};

let dbInstance = null;

/**
 * 打开/初始化数据库
 */
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      // 为每个 store 创建 keyPath
      Object.values(STORES).forEach(storeName => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      });
    };

    req.onsuccess = (e) => {
      dbInstance = e.target.result;
      resolve(dbInstance);
    };

    req.onerror = (e) => {
      console.error('IndexedDB 打开失败:', e.target.error);
      reject(e.target.error);
    };
  });
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

async function dbAdd(storeName, data) {
  const db = dbInstance || await openDB();
  if (!data.id) data.id = genId();
  if (!data.createdAt) data.createdAt = Date.now();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.add(data);
    req.onsuccess = () => resolve(data);
    req.onerror = () => reject(req.error);
  });
}

async function dbUpdate(storeName, data) {
  const db = dbInstance || await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(data);
    req.onsuccess = () => resolve(data);
    req.onerror = () => reject(req.error);
  });
}

async function dbDelete(storeName, id) {
  const db = dbInstance || await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(id);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

async function dbGet(storeName, id) {
  const db = dbInstance || await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetAll(storeName) {
  const db = dbInstance || await openDB();
  return new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains(storeName)) {
      console.warn('Store not found:', storeName, '— returning empty array');
      resolve([]);
      return;
    }
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function dbClear(storeName) {
  const db = dbInstance || await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.clear();
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

// ========== localStorage 设置工具 ==========
function lsGet(key, defaultVal) {
  try {
    const val = localStorage.getItem('wb_' + key);
    return val ? JSON.parse(val) : defaultVal;
  } catch { return defaultVal; }
}

function lsSet(key, val) {
  try { localStorage.setItem('wb_' + key, JSON.stringify(val)); } catch {}
}

// 暴露到全局
window.DB = {
  STORES, openDB, genId,
  add: dbAdd, update: dbUpdate, delete: dbDelete,
  get: dbGet, getAll: dbGetAll, clear: dbClear,
  lsGet, lsSet,
};
