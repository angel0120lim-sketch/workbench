/**
 * piano.js — 钢琴练习打卡模块
 * 功能：基础练习 / 歌曲学习分步追踪 / 每日打卡
 */

App.registerModule('piano', async (container) => {
  let exercises = await App.DB.getAll(App.DB.STORES.pianoExercises);
  let songs = await App.DB.getAll(App.DB.STORES.pianoSongs);
  let checkins = await App.DB.getAll(App.DB.STORES.pianoCheckins);
  let currentTab = 'overview';

  const exerciseTypes = [
    { id: 'scale', name: '音阶', icon: '🎵' },
    { id: 'arpeggio', name: '琶音', icon: '🎶' },
    { id: 'finger', name: '手指练习', icon: '✋' },
    { id: 'chord', name: '和弦', icon: '🎹' },
    { id: 'sight', name: '视奏', icon: '👁️' },
    { id: 'rhythm', name: '节奏', icon: '🥁' },
    { id: 'theory', name: '乐理', icon: '📖' },
  ];

  function typeName(id) { const t = exerciseTypes.find(x => x.id === id); return t ? `${t.icon} ${t.name}` : id; }

  function render() {
    // 连续打卡
    const checkinDates = checkins.map(c => c.date).sort();
    let streak = 0;
    const d = new Date();
    while (checkinDates.includes(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    const totalMinutes = checkins.reduce((s, c) => s + Number(c.duration || 0), 0);
    const todayChecked = checkins.some(c => c.date === App.getTodayStr());

    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,#E5A0B5,#D4A5E5,#7FB8F0);">
        <h2 style="font-size:20px;margin-bottom:6px;">🎹 钢琴练习室</h2>
        <p style="font-size:13px;opacity:0.9;">小白到高手，一步一脚印，每天进步一点点 🎶</p>
      </div>

      <div class="summary-row">
        <div class="summary-item"><div class="label">连续打卡</div><div class="value" style="color:var(--c-piano);">🔥 ${streak}天</div></div>
        <div class="summary-item"><div class="label">总练习时长</div><div class="value">${Math.floor(totalMinutes/60)}h ${totalMinutes%60}m</div></div>
        <div class="summary-item"><div class="label">练习曲目</div><div class="value">${songs.length}</div></div>
        <div class="summary-item"><div class="label">今日打卡</div><div class="value" style="color:${todayChecked?'#7ED9A5':'#FFC580'};">${todayChecked?'✅ 已打卡':'⏳ 未打卡'}</div></div>
      </div>

      <div class="tabs" id="piano-tabs">
        <div class="tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">🏠 练习概览</div>
        <div class="tab ${currentTab === 'basic' ? 'active' : ''}" data-tab="basic">🎵 基础练习</div>
        <div class="tab ${currentTab === 'songs' ? 'active' : ''}" data-tab="songs">🎼 歌曲学习</div>
        <div class="tab ${currentTab === 'checkin' ? 'active' : ''}" data-tab="checkin">📅 打卡记录</div>
      </div>

      <!-- 概览 -->
      <div class="tab-content ${currentTab === 'overview' ? 'active' : ''}" id="tab-overview">
        <div class="card">
          <div class="card-title">🎯 今日推荐练习</div>
          <p style="font-size:14px;color:var(--text-secondary);margin-bottom:12px;">小白入门建议每天按这个顺序练：</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="piano-step"><span style="font-size:18px;">1️⃣</span><span class="step-text">热身：C大调音阶 5-10分钟</span></div>
            <div class="piano-step"><span style="font-size:18px;">2️⃣</span><span class="step-text">手指练习：哈农第1-5条 10分钟</span></div>
            <div class="piano-step"><span style="font-size:18px;">3️⃣</span><span class="step-text">和弦练习：C/G/F大调和弦 5分钟</span></div>
            <div class="piano-step"><span style="font-size:18px;">4️⃣</span><span class="step-text">歌曲练习：选一首在学的曲子 15-20分钟</span></div>
            <div class="piano-step"><span style="font-size:18px;">5️⃣</span><span class="step-text">收尾：自由弹奏或复习 5分钟</span></div>
          </div>
          ${!todayChecked ? `<div style="margin-top:14px;text-align:center;"><button class="btn btn-primary" onclick="Piano.quickCheckin()">🎯 今日一键打卡</button></div>` : `<div style="margin-top:14px;text-align:center;color:#7ED9A5;font-size:14px;font-weight:600;">✅ 今天已经打卡啦，棒棒的！</div>`}
        </div>

        <div class="card">
          <div class="card-title">📊 练习统计</div>
          <div class="grid-3">
            <div class="summary-item"><div class="label">基础练习项</div><div class="value">${exercises.length}</div></div>
            <div class="summary-item"><div class="label">已完成歌曲</div><div class="value">${songs.filter(s=>s.progress===100).length}</div></div>
            <div class="summary-item"><div class="label">总打卡天数</div><div class="value">${checkins.length}</div></div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">🎬 推荐视频教程</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">精选YouTube钢琴教程，适合零基础入门</p>
          <div class="grid-2">
            ${[
              { title: 'How to Read Notes The EASY Way (Pianote)', url: 'https://www.youtube.com/watch?v=PyOKefHURsg', icon: '🎼' },
              { title: 'C Major Scale - Fingering and Chords', url: 'https://www.youtube.com/watch?v=gGtaYU1ImNI', icon: '🎵' },
              { title: 'How to Practice Hanon - Beginner Technique', url: 'https://www.youtube.com/watch?v=AcLfNC9d02s', icon: '✋' },
              { title: 'Easy Piano Tutorial: Twinkle Twinkle Little Star', url: 'https://www.youtube.com/watch?v=p9tW3n6aO9Q', icon: '⭐' },
              { title: 'C, F, G Major Chord with Inversions', url: 'https://www.youtube.com/watch?v=K-ghMq71Te8', icon: '🎹' },
              { title: 'Read Music in 7 Days (Pianote)', url: 'https://www.youtube.com/watch?v=ftoXQsJtKPs', icon: '🥁' },
            ].map(v => `
              <a href="${v.url}" target="_blank" style="display:flex;align-items:center;gap:10px;padding:10px;background:rgba(255,255,255,0.5);border-radius:var(--r-sm);text-decoration:none;color:var(--text);transition:all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.9)'" onmouseout="this.style.background='rgba(255,255,255,0.5)'">
                <span style="font-size:20px;">${v.icon}</span>
                <span style="font-size:13px;flex:1;">${v.title}</span>
                <span style="font-size:14px;opacity:0.4;">▶</span>
              </a>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- 基础练习 -->
      <div class="tab-content ${currentTab === 'basic' ? 'active' : ''}" id="tab-basic">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="Piano.openAddExercise()">+ 添加练习项</button></div>
        ${exercises.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🎵</div><p>还没有基础练习记录</p></div></div>` : `
          <div class="card">
            <table class="table">
              <thead><tr><th>练习项</th><th>类型</th><th>调号</th><th>状态</th><th class="num-right">目标分钟</th><th>操作</th></tr></thead>
              <tbody>
                ${exercises.sort((a,b)=>b.createdAt-a.createdAt).map(e => `
                  <tr>
                    <td style="font-weight:600;">${e.name}</td>
                    <td><span class="tag tag-purple">${typeName(e.type)}</span></td>
                    <td>${e.key || '-'}</td>
                    <td><span class="status status-${e.status==='done'?'done':'progress'}" style="cursor:pointer;" onclick="Piano.toggleExercise('${e.id}')">${e.status==='done'?'✅ 掌握':'🔄 练习中'}</span></td>
                    <td class="num-right">${e.duration||0}m</td>
                    <td><button class="action-btn" onclick="Piano.deleteExercise('${e.id}')">🗑️</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- 歌曲学习 -->
      <div class="tab-content ${currentTab === 'songs' ? 'active' : ''}" id="tab-songs">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="Piano.openAddSong()">+ 添加歌曲</button></div>
        ${songs.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🎼</div><p>还没有在学的歌曲，添加一首开始吧～</p></div></div>` : `
          <div class="grid-2">
            ${songs.sort((a,b)=>b.createdAt-a.createdAt).map(s => {
              const steps = s.steps || [];
              const doneSteps = steps.filter(st => st.done).length;
              const pct = steps.length > 0 ? (doneSteps / steps.length) * 100 : 0;
              return `
                <div class="card" id="song-${s.id}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div>
                      <div style="font-size:16px;font-weight:700;">${s.title}</div>
                      <div style="font-size:12px;color:var(--text-light);margin-top:2px;">${s.composer||''} · ${s.difficulty||''}</div>
                    </div>
                    <div>
                      <button class="action-btn" onclick="Piano.editSong('${s.id}')">✏️</button>
                      <button class="action-btn" onclick="Piano.deleteSong('${s.id}')">🗑️</button>
                    </div>
                  </div>
                  ${steps.length > 0 ? `
                    <div class="progress-wrap" style="margin-top:12px;">
                      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;"></div></div>
                      <div class="progress-text">${doneSteps}/${steps.length} 步完成 · ${pct.toFixed(0)}%</div>
                    </div>
                    <div style="margin-top:12px;">
                      ${steps.map((st, i) => `
                        <div class="piano-step ${st.done?'done':''}" onclick="Piano.toggleStep('${s.id}', ${i})">
                          <div class="step-check">${st.done?'✓':''}</div>
                          <span class="step-text">${st.text}</span>
                        </div>
                      `).join('')}
                    </div>
                  ` : '<p style="color:var(--text-light);font-size:13px;margin-top:8px;">暂无学习步骤</p>'}
                  ${s.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-secondary);background:var(--soft-purple);padding:8px 12px;border-radius:8px;">${s.notes}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- 打卡记录 -->
      <div class="tab-content ${currentTab === 'checkin' ? 'active' : ''}" id="tab-checkin">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="Piano.openCheckin()">+ 记录打卡</button></div>
        ${checkins.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">📅</div><p>还没有打卡记录，今天来弹一曲吧～</p></div></div>` : `
          <div class="card">
            <table class="table">
              <thead><tr><th>日期</th><th>练习内容</th><th class="num-right">时长</th><th>心情</th><th>备注</th><th>操作</th></tr></thead>
              <tbody>
                ${checkins.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(c => `
                  <tr>
                    <td>${App.formatDate(c.date)}</td>
                    <td>${c.content || '-'}</td>
                    <td class="num-right">${c.duration||0}分钟</td>
                    <td>${c.mood || '😊'}</td>
                    <td>${c.notes || '-'}</td>
                    <td><button class="action-btn" onclick="Piano.deleteCheckin('${c.id}')">🗑️</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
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
  }

  render();

  window.Piano = {
    async quickCheckin() {
      await App.DB.add(App.DB.STORES.pianoCheckins, { date: App.getTodayStr(), duration: 30, content: '日常练习', mood: '😊', notes: '一键打卡' });
      App.toast('打卡成功！继续加油 🎹', 'success');
      checkins = await App.DB.getAll(App.DB.STORES.pianoCheckins);
      render();
    },

    async toggleExercise(id) {
      const ex = exercises.find(e => e.id === id);
      if (!ex) return;
      ex.status = ex.status === 'done' ? 'progress' : 'done';
      await App.DB.update(App.DB.STORES.pianoExercises, ex);
      exercises = await App.DB.getAll(App.DB.STORES.pianoExercises);
      render();
    },

    async toggleStep(songId, stepIdx) {
      const song = songs.find(s => s.id === songId);
      if (!song || !song.steps) return;
      song.steps[stepIdx].done = !song.steps[stepIdx].done;
      // 自动更新进度
      const done = song.steps.filter(st => st.done).length;
      song.progress = song.steps.length > 0 ? Math.round((done / song.steps.length) * 100) : 0;
      await App.DB.update(App.DB.STORES.pianoSongs, song);
      songs = await App.DB.getAll(App.DB.STORES.pianoSongs);
      render();
    },

    openAddExercise() {
      App.openModal('添加基础练习', `
        <div class="form-group"><label class="form-label">练习名称</label><input type="text" class="input" id="ex-name" placeholder="如：C大调音阶、哈农第1条..."></div>
        <div class="form-group"><label class="form-label">类型</label><select class="select" id="ex-type">${exerciseTypes.map(t=>`<option value="${t.id}">${t.icon} ${t.name}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">调号</label><input type="text" class="input" id="ex-key" placeholder="如：C大调、a小调..."></div>
        <div class="form-group"><label class="form-label">目标时长（分钟）</label><input type="number" class="input" id="ex-duration" placeholder="5" min="0" value="5"></div>
        <div class="form-group"><label class="form-label">状态</label><select class="select" id="ex-status"><option value="progress">🔄 练习中</option><option value="done">✅ 已掌握</option></select></div>
      `, async () => {
        const name = document.querySelector('#ex-name').value.trim();
        const type = document.querySelector('#ex-type').value;
        const key = document.querySelector('#ex-key').value.trim();
        const duration = parseInt(document.querySelector('#ex-duration').value) || 0;
        const status = document.querySelector('#ex-status').value;
        if (!name) { App.toast('请输入练习名称', 'error'); return; }
        await App.DB.add(App.DB.STORES.pianoExercises, { name, type, key, duration, status });
        App.closeModal();
        App.toast('练习项已添加', 'success');
        exercises = await App.DB.getAll(App.DB.STORES.pianoExercises);
        render();
      });
    },

    async deleteExercise(id) {
      if (!confirm('确定删除？')) return;
      await App.DB.delete(App.DB.STORES.pianoExercises, id);
      App.toast('已删除', 'success');
      exercises = await App.DB.getAll(App.DB.STORES.pianoExercises);
      render();
    },

    openAddSong(id) {
      const isEdit = !!id;
      const existing = isEdit ? songs.find(s => s.id === id) : null;
      const difficulties = ['入门', '简单', '中等', '进阶', '挑战'];
      App.openModal(isEdit ? '编辑歌曲' : '添加歌曲', `
        <div class="form-group"><label class="form-label">歌曲名称</label><input type="text" class="input" id="song-title" placeholder="如：小星星、River Flows in You..." value="${existing ? existing.title : ''}"></div>
        <div class="form-group"><label class="form-label">作曲者</label><input type="text" class="input" id="song-composer" placeholder="可选" value="${existing ? existing.composer || '' : ''}"></div>
        <div class="form-group"><label class="form-label">难度</label><select class="select" id="song-difficulty">${difficulties.map(d=>`<option value="${d}" ${existing && existing.difficulty===d?'selected':''}>${d}</option>`).join('')}</select></div>
        <div class="form-group">
          <label class="form-label">学习步骤（每行一步，小白建议拆细一点）</label>
          <textarea class="textarea" id="song-steps" style="min-height:140px;" placeholder="右手单手练旋律${'\n'}左手单手练伴奏${'\n'}双手慢速合${'\n'}原速练习${'\n'}加入表情处理">${existing && existing.steps ? existing.steps.map(s=>s.text).join('\n') : ''}</textarea>
        </div>
        <div class="form-group"><label class="form-label">笔记</label><textarea class="textarea" id="song-notes" placeholder="练习要点、视频链接等...">${existing ? existing.notes || '' : ''}</textarea></div>
      `, async () => {
        const title = document.querySelector('#song-title').value.trim();
        const composer = document.querySelector('#song-composer').value.trim();
        const difficulty = document.querySelector('#song-difficulty').value;
        const stepsText = document.querySelector('#song-steps').value.trim();
        const notes = document.querySelector('#song-notes').value.trim();
        if (!title) { App.toast('请输入歌曲名称', 'error'); return; }
        const stepLines = stepsText ? stepsText.split('\n').map(s => s.trim()).filter(s => s) : [];
        const steps = stepLines.map(text => {
          const old = existing && existing.steps ? existing.steps.find(s => s.text === text) : null;
          return { text, done: old ? old.done : false };
        });
        const progress = steps.length > 0 ? Math.round(steps.filter(s => s.done).length / steps.length * 100) : 0;
        if (isEdit) {
          existing.title = title; existing.composer = composer; existing.difficulty = difficulty; existing.steps = steps; existing.notes = notes; existing.progress = progress;
          await App.DB.update(App.DB.STORES.pianoSongs, existing);
          App.toast('歌曲已更新', 'success');
        } else {
          await App.DB.add(App.DB.STORES.pianoSongs, { title, composer, difficulty, steps, notes, progress });
          App.toast('歌曲已添加', 'success');
        }
        App.closeModal();
        songs = await App.DB.getAll(App.DB.STORES.pianoSongs);
        render();
      });
    },

    editSong(id) { this.openAddSong(id); },

    async deleteSong(id) {
      if (!confirm('确定删除这首歌曲？')) return;
      await App.DB.delete(App.DB.STORES.pianoSongs, id);
      App.toast('已删除', 'success');
      songs = await App.DB.getAll(App.DB.STORES.pianoSongs);
      render();
    },

    openCheckin() {
      const moods = ['😊', '😴', '🔥', '💪', '🤔', '🎉'];
      App.openModal('记录钢琴打卡', `
        <div class="form-group"><label class="form-label">日期</label><input type="date" class="input" id="ck-date" value="${App.getTodayStr()}"></div>
        <div class="form-group"><label class="form-label">练习内容</label><input type="text" class="input" id="ck-content" placeholder="如：音阶+哈农+小星星..."></div>
        <div class="form-group"><label class="form-label">练习时长（分钟）</label><input type="number" class="input" id="ck-duration" placeholder="30" min="0" value="30"></div>
        <div class="form-group"><label class="form-label">心情</label><select class="select" id="ck-mood">${moods.map(m=>`<option value="${m}">${m}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">备注</label><input type="text" class="input" id="ck-notes" placeholder="今天哪里进步了..."></div>
      `, async () => {
        const date = document.querySelector('#ck-date').value;
        const content = document.querySelector('#ck-content').value.trim();
        const duration = parseInt(document.querySelector('#ck-duration').value) || 0;
        const mood = document.querySelector('#ck-mood').value;
        const notes = document.querySelector('#ck-notes').value.trim();
        await App.DB.add(App.DB.STORES.pianoCheckins, { date, content, duration, mood, notes });
        App.closeModal();
        App.toast('打卡成功！🎹', 'success');
        checkins = await App.DB.getAll(App.DB.STORES.pianoCheckins);
        render();
      });
    },

    async deleteCheckin(id) {
      if (!confirm('确定删除？')) return;
      await App.DB.delete(App.DB.STORES.pianoCheckins, id);
      App.toast('已删除', 'success');
      checkins = await App.DB.getAll(App.DB.STORES.pianoCheckins);
      render();
    }
  };
});
