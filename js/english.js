/**
 * english.js — 英文学习模块 v3 (IELTS System)
 * 功能：
 *   1. 系统每天主动推送雅思真题词汇（每日10词，按日期轮换）
 *   2. 雅思词汇听写测试 — 自动批改，错词解析+例句
 *   3. 雅思句型默写测试 — 逐词对比，高亮对错，改进建议
 *   4. 看戏计划（保留原有功能）
 */

App.registerModule('english', async (container) => {
  let plans = await App.DB.getAll(App.DB.STORES.englishPlans);
  let shows = await App.DB.getAll(App.DB.STORES.englishShows);
  let ieltsRecords = await App.DB.getAll(App.DB.STORES.ieltsRecords);
  let currentTab = 'daily';

  // ========== IELTS 词汇库 (50+ words, levels 5-7) ==========
  const ieltsVocabBank = [
    // Level 5
    { word: 'analyze', phonetic: '/ˈænəlaɪz/', meaning: 'v. 分析', example: 'We need to analyze the data carefully.', level: 5 },
    { word: 'approach', phonetic: '/əˈproʊtʃ/', meaning: 'n./v. 方法；接近', example: 'We need a new approach to this problem.', level: 5 },
    { word: 'area', phonetic: '/ˈeriə/', meaning: 'n. 区域，领域', example: 'This area needs further research.', level: 5 },
    { word: 'assess', phonetic: '/əˈses/', meaning: 'v. 评估', example: 'It is difficult to assess the impact.', level: 5 },
    { word: 'concept', phonetic: '/ˈkɑːnsept/', meaning: 'n. 概念', example: 'The concept is easy to understand.', level: 5 },
    { word: 'conclude', phonetic: '/kənˈkluːd/', meaning: 'v. 得出结论', example: 'We can conclude that the results are positive.', level: 5 },
    { word: 'conduct', phonetic: '/kənˈdʌkt/', meaning: 'v. 进行，实施', example: 'They conducted a survey of 500 people.', level: 5 },
    { word: 'consist', phonetic: '/kənˈsɪst/', meaning: 'v. 组成', example: 'The team consists of five members.', level: 5 },
    { word: 'context', phonetic: '/ˈkɑːntekst/', meaning: 'n. 上下文，背景', example: 'You must understand the context first.', level: 5 },
    { word: 'derive', phonetic: '/dɪˈraɪv/', meaning: 'v. 派生，来源', example: 'The word derives from Latin.', level: 5 },
    { word: 'establish', phonetic: '/ɪˈstæblɪʃ/', meaning: 'v. 建立', example: 'The company was established in 1990.', level: 5 },
    { word: 'evident', phonetic: '/ˈevɪdənt/', meaning: 'adj. 明显的', example: 'It is evident that climate change is real.', level: 5 },
    { word: 'factor', phonetic: '/ˈfæktər/', meaning: 'n. 因素', example: 'Cost is a major factor in the decision.', level: 5 },
    { word: 'feature', phonetic: '/ˈfiːtʃər/', meaning: 'n. 特征', example: 'A key feature of this model is its simplicity.', level: 5 },
    { word: 'identify', phonetic: '/aɪˈdentɪfaɪ/', meaning: 'v. 识别', example: 'Scientists identified the gene responsible.', level: 5 },

    // Level 6
    { word: 'accumulate', phonetic: '/əˈkjuːmjəleɪt/', meaning: 'v. 积累', example: 'She accumulated a fortune over the years.', level: 6 },
    { word: 'adequate', phonetic: '/ˈædɪkwət/', meaning: 'adj. 充足的', example: 'We need adequate funding for the project.', level: 6 },
    { word: 'allocate', phonetic: '/ˈæləkeɪt/', meaning: 'v. 分配', example: 'Resources were allocated to different departments.', level: 6 },
    { word: 'comprehensive', phonetic: '/ˌkɑːmprɪˈhensɪv/', meaning: 'adj. 全面的', example: 'The report provides a comprehensive analysis.', level: 6 },
    { word: 'comprise', phonetic: '/kəmˈpraɪz/', meaning: 'v. 包含，组成', example: 'The committee comprises ten members.', level: 6 },
    { word: 'demonstrate', phonetic: '/ˈdemənstreɪt/', meaning: 'v. 证明，展示', example: 'The study demonstrates a clear link.', level: 6 },
    { word: 'diminish', phonetic: '/dɪˈmɪnɪʃ/', meaning: 'v. 减少，缩小', example: 'The threat has diminished over time.', level: 6 },
    { word: 'emphasize', phonetic: '/ˈemfəsaɪz/', meaning: 'v. 强调', example: 'She emphasized the importance of teamwork.', level: 6 },
    { word: 'enhance', phonetic: '/ɪnˈhæns/', meaning: 'v. 增强', example: 'Music can enhance your mood.', level: 6 },
    { word: 'fluctuate', phonetic: '/ˈflʌktʃueɪt/', meaning: 'v. 波动', example: 'Prices fluctuate throughout the year.', level: 6 },
    { word: 'fundamental', phonetic: '/ˌfʌndəˈmentl/', meaning: 'adj. 根本的', example: 'Freedom is a fundamental human right.', level: 6 },
    { word: 'generate', phonetic: '/ˈdʒenəreɪt/', meaning: 'v. 产生', example: 'Solar panels generate electricity.', level: 6 },
    { word: 'illustrate', phonetic: '/ˈɪləstreɪt/', meaning: 'v. 说明，举例', example: 'Let me illustrate with an example.', level: 6 },
    { word: 'inevitable', phonetic: '/ɪnˈevɪtəbl/', meaning: 'adj. 不可避免的', example: 'Change is inevitable in life.', level: 6 },
    { word: 'justify', phonetic: '/ˈdʒʌstɪfaɪ/', meaning: 'v. 证明...正当', example: 'How can you justify such spending?', level: 6 },
    { word: 'predominant', phonetic: '/prɪˈdɑːmɪnənt/', meaning: 'adj. 主要的', example: 'The predominant color is blue.', level: 6 },
    { word: 'sufficient', phonetic: '/səˈfɪʃnt/', meaning: 'adj. 足够的', example: 'We have sufficient evidence to proceed.', level: 6 },
    { word: 'tendency', phonetic: '/ˈtendənsi/', meaning: 'n. 倾向', example: 'There is a tendency toward later marriage.', level: 6 },
    { word: 'validity', phonetic: '/vəˈlɪdəti/', meaning: 'n. 有效性', example: 'The validity of the results is questioned.', level: 6 },

    // Level 7
    { word: 'advocate', phonetic: '/ˈædvəkeɪt/', meaning: 'v. 提倡', example: 'She advocates for environmental protection.', level: 7 },
    { word: 'coherent', phonetic: '/koʊˈhɪrənt/', meaning: 'adj. 连贯的', example: 'He presented a coherent argument.', level: 7 },
    { word: 'conducive', phonetic: '/kənˈduːsɪv/', meaning: 'adj. 有助于...的', example: 'A quiet environment is conducive to study.', level: 7 },
    { word: 'deteriorate', phonetic: '/dɪˈtɪriəreɪt/', meaning: 'v. 恶化', example: 'Air quality has deteriorated significantly.', level: 7 },
    { word: 'discrepancy', phonetic: '/dɪsˈkrepənsi/', meaning: 'n. 差异，不一致', example: 'There is a discrepancy between the two reports.', level: 7 },
    { word: 'endeavor', phonetic: '/ɪnˈdevər/', meaning: 'n./v. 努力', example: 'We endeavor to provide the best service.', level: 7 },
    { word: 'exacerbate', phonetic: '/ɪɡˈzæsərbeɪt/', meaning: 'v. 加剧', example: 'His comments exacerbated the situation.', level: 7 },
    { word: 'facilitate', phonetic: '/fəˈsɪlɪteɪt/', meaning: 'v. 促进，使便利', example: 'Technology facilitates communication.', level: 7 },
    { word: 'inevitably', phonetic: '/ɪnˈevɪtəbli/', meaning: 'adv. 必然地', example: 'Change will inevitably occur.', level: 7 },
    { word: 'inherent', phonetic: '/ɪnˈhɪrənt/', meaning: 'adj. 固有的', example: 'There are inherent risks in any investment.', level: 7 },
    { word: 'lucrative', phonetic: '/ˈluːkrətɪv/', meaning: 'adj. 获利丰厚的', example: 'The software business is highly lucrative.', level: 7 },
    { word: 'mitigate', phonetic: '/ˈmɪtɪɡeɪt/', meaning: 'v. 减轻，缓解', example: 'We must mitigate the effects of pollution.', level: 7 },
    { word: 'paradigm', phonetic: '/ˈpærədaɪm/', meaning: 'n. 范例，模式', example: 'This represents a new paradigm in education.', level: 7 },
    { word: 'prevalent', phonetic: '/ˈprevələnt/', meaning: 'adj. 普遍的', example: 'This disease is prevalent in tropical regions.', level: 7 },
    { word: 'subsequent', phonetic: '/ˈsʌbsɪkwənt/', meaning: 'adj. 随后的', example: 'Subsequent events proved him right.', level: 7 },
    { word: 'underlying', phonetic: '/ˌʌndərˈlaɪɪŋ/', meaning: 'adj. 潜在的，根本的', example: 'The underlying cause is still unknown.', level: 7 },
    { word: 'unprecedented', phonetic: '/ʌnˈpresɪdentɪd/', meaning: 'adj. 史无前例的', example: 'We face an unprecedented challenge.', level: 7 },
    { word: 'viable', phonetic: '/ˈvaɪəbl/', meaning: 'adj. 可行的', example: 'Is this a viable alternative?', level: 7 },
  ];

  // ========== IELTS 句型库 (30+ sentences) ==========
  const ieltsSentenceBank = [
    { en: 'The research findings indicate a significant correlation between the two variables.', cn: '研究结果表明两个变量之间存在显著的相关性。', level: 7 },
    { en: 'It is widely acknowledged that education plays a crucial role in economic development.', cn: '人们普遍认为教育在经济发展中起着至关重要的作用。', level: 7 },
    { en: 'The government has implemented a series of measures to address this issue.', cn: '政府已采取一系列措施来解决这个问题。', level: 6 },
    { en: 'There is a growing consensus among experts regarding the impact of climate change.', cn: '专家们对气候变化的影响达成了越来越多的共识。', level: 7 },
    { en: 'The data suggests that the trend is likely to continue in the foreseeable future.', cn: '数据表明这一趋势在可预见的未来可能会持续。', level: 6 },
    { en: 'It is essential to consider both the advantages and disadvantages before making a decision.', cn: '在做决定之前，考虑优势和劣势是必要的。', level: 5 },
    { en: 'The results of the study demonstrate a clear link between diet and health.', cn: '研究结果表明饮食与健康之间存在明确联系。', level: 6 },
    { en: 'Despite the challenges, the project was completed on schedule.', cn: '尽管面临挑战，项目还是按时完成了。', level: 5 },
    { en: 'The rapid advancement of technology has transformed the way we communicate.', cn: '技术的快速发展改变了我们的交流方式。', level: 6 },
    { en: 'Further research is needed to fully understand the underlying mechanisms.', cn: '需要进一步研究来充分理解其潜在机制。', level: 7 },
    { en: 'The survey revealed that a majority of respondents favored the proposed changes.', cn: '调查显示大多数受访者支持拟议的变更。', level: 6 },
    { en: 'Environmental protection should be given priority in policy making.', cn: '在政策制定中应优先考虑环境保护。', level: 6 },
    { en: 'The phenomenon can be attributed to several interacting factors.', cn: '这一现象可以归因于几个相互作用的因素。', level: 7 },
    { en: 'It is imperative that we take immediate action to address the situation.', cn: '我们必须立即采取行动来应对这一情况。', level: 7 },
    { en: 'The study concluded that there was insufficient evidence to support the claim.', cn: '研究得出结论，没有足够的证据支持这一说法。', level: 6 },
    { en: 'A comprehensive analysis of the data revealed unexpected patterns.', cn: '对数据的全面分析揭示了意想不到的模式。', level: 7 },
    { en: 'The implications of this research extend beyond the academic field.', cn: '这项研究的影响超出了学术领域。', level: 7 },
    { en: 'Contrary to popular belief, the results were not statistically significant.', cn: '与普遍的看法相反，结果在统计上并不显著。', level: 6 },
    { en: 'The findings raise important questions about current practices.', cn: '这些发现对现行做法提出了重要问题。', level: 6 },
    { en: 'It should be noted that the sample size was relatively small.', cn: '应当指出样本量相对较小。', level: 5 },
    { en: 'The participants were asked to complete a questionnaire about their habits.', cn: '参与者被要求完成一份关于他们习惯的问卷。', level: 5 },
    { en: 'This approach has been widely adopted in various industries.', cn: '这种方法已在各行业广泛采用。', level: 6 },
    { en: 'The relationship between the variables is complex and multifaceted.', cn: '变量之间的关系是复杂且多层面的。', level: 7 },
    { en: 'One of the most significant changes occurred in the education sector.', cn: '最重大的变化之一发生在教育领域。', level: 6 },
    { en: 'The evidence suggests a strong association between these two factors.', cn: '证据表明这两个因素之间存在强关联。', level: 7 },
    { en: 'A considerable amount of research has been conducted on this topic.', cn: '在这个课题上已经进行了大量的研究。', level: 6 },
    { en: 'The consequences of inaction could be severe and long-lasting.', cn: '不采取行动的后果可能是严重且持久的。', level: 7 },
    { en: 'It is generally accepted that early intervention yields better outcomes.', cn: '人们普遍认为早期干预会产生更好的结果。', level: 6 },
    { en: 'The report highlights the need for more sustainable practices.', cn: '报告强调了需要更多可持续做法。', level: 6 },
    { en: 'These findings have significant implications for future research.', cn: '这些发现对未来研究具有重要意义。', level: 7 },
  ];

  // ========== 每日推送逻辑（按日期确定性地选择内容）==========
  function getDayIndex() {
    const d = new Date();
    return d.getFullYear() * 365 + d.getMonth() * 31 + d.getDate();
  }

  function getDailyVocab(count = 10) {
    const startIdx = (getDayIndex() * 3) % ieltsVocabBank.length;
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(ieltsVocabBank[(startIdx + i) % ieltsVocabBank.length]);
    }
    return result;
  }

  function getDailySentences(count = 3) {
    const startIdx = (getDayIndex() * 2) % ieltsSentenceBank.length;
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(ieltsSentenceBank[(startIdx + i) % ieltsSentenceBank.length]);
    }
    return result;
  }

  // ========== 自动批改逻辑 ==========
  function gradeWord(userInput, correctWord) {
    const user = userInput.trim().toLowerCase();
    const correct = correctWord.toLowerCase();
    return { correct: user === correct, user, expected: correct };
  }

  function gradeSentence(userInput, correctSentence) {
    // 去标点，转小写
    const clean = (s) => s.toLowerCase().replace(/[.,!?;:'"()]/g, '').replace(/\s+/g, ' ').trim();
    const userWords = clean(userInput).split(' ').filter(w => w);
    const correctWords = clean(correctSentence).split(' ').filter(w => w);
    const result = [];
    const maxLen = Math.max(userWords.length, correctWords.length);
    let correctCount = 0;
    for (let i = 0; i < maxLen; i++) {
      if (i < userWords.length && i < correctWords.length) {
        const isCorrect = userWords[i] === correctWords[i];
        if (isCorrect) correctCount++;
        result.push({ word: correctWords[i], userInput: userWords[i] || '(missing)', isCorrect });
      } else if (i < correctWords.length) {
        result.push({ word: correctWords[i], userInput: '(missing)', isCorrect: false });
      } else {
        result.push({ word: '(extra)', userInput: userWords[i], isCorrect: false });
      }
    }
    const accuracy = correctWords.length > 0 ? (correctCount / correctWords.length) * 100 : 0;
    return { words: result, accuracy, correctCount, total: correctWords.length };
  }

  function getWordFeedback(userWord, correctWord, vocabEntry) {
    const tips = [];
    if (userWord === correctWord) {
      tips.push('正确！拼写完美 ✨');
    } else {
      // 分析错误类型
      if (userWord.length < correctWord.length) {
        tips.push(`拼写不完整，正确拼写为 "${correctWord}"，你少写了 ${correctWord.length - userWord.length} 个字母。`);
      } else if (userWord.length > correctWord.length) {
        tips.push(`多写了字母，正确拼写为 "${correctWord}"，注意不要画蛇添足。`);
      } else {
        // 找出不同的字母
        const diffPositions = [];
        for (let i = 0; i < correctWord.length; i++) {
          if (userWord[i] !== correctWord[i]) {
            diffPositions.push(`第${i+1}个字母应为 "${correctWord[i]}"，你写的是 "${userWord[i] || '空'}"`);
          }
        }
        if (diffPositions.length > 0) {
          tips.push(`字母错误：${diffPositions.join('；')}。`);
        }
      }
      // 提供记忆技巧
      tips.push(`音标：${vocabEntry.phonetic}`);
      tips.push(`释义：${vocabEntry.meaning}`);
      tips.push(`例句：${vocabEntry.example}`);
      // 词根词缀提示
      if (correctWord.endsWith('tion') || correctWord.endsWith('sion')) tips.push('记忆技巧：-tion/-sion 是名词后缀，表示动作或状态。');
      if (correctWord.endsWith('ate')) tips.push('记忆技巧：-ate 常作动词后缀。');
      if (correctWord.endsWith('able') || correctWord.endsWith('ible')) tips.push('记忆技巧：-able/-ible 表示"可以...的"。');
      if (correctWord.endsWith('ment')) tips.push('记忆技巧：-ment 是名词后缀，表示行为或结果。');
      if (correctWord.endsWith('ive')) tips.push('记忆技巧：-ive 是形容词后缀，表示"有...倾向的"。');
      if (correctWord.startsWith('pre')) tips.push('记忆技巧：pre- 前缀表示"在...之前"。');
      if (correctWord.startsWith('re')) tips.push('记忆技巧：re- 前缀表示"再次"。');
    }
    return tips;
  }

  function getSentenceFeedback(gradeResult, sentenceEntry) {
    const tips = [];
    const wrongWords = gradeResult.words.filter(w => !w.isCorrect && w.word !== '(extra)');

    if (gradeResult.accuracy === 100) {
      tips.push('完美默写！每个词都正确 🌟');
    } else if (gradeResult.accuracy >= 80) {
      tips.push(`默写不错，准确率 ${gradeResult.accuracy.toFixed(0)}%，仅有少量错误，继续加油！`);
    } else if (gradeResult.accuracy >= 60) {
      tips.push(`准确率 ${gradeResult.accuracy.toFixed(0)}%，有 ${wrongWords.length} 个词写错或不完整，建议多读多练。`);
    } else {
      tips.push(`准确率 ${gradeResult.accuracy.toFixed(0)}%，需要加强练习，建议先熟读句型再默写。`);
    }

    if (wrongWords.length > 0) {
      tips.push('');
      tips.push('📋 错误分析：');
      wrongWords.forEach(w => {
        if (w.userInput === '(missing)') {
          tips.push(`  • 遗漏单词 "${w.word}"`);
        } else {
          tips.push(`  • "${w.userInput}" 应为 "${w.word}"`);
        }
      });
    }

    tips.push('');
    tips.push(`📝 中文翻译：${sentenceEntry.cn}`);
    tips.push(`📊 雅思难度：Band ${sentenceEntry.level}`);

    // 句型分析
    if (sentenceEntry.en.includes('It is') && sentenceEntry.en.includes('that')) {
      tips.push('💡 句型解析：It is + adj + that... 句型，表示"做...是...的"，常用于雅思写作。');
    }
    if (sentenceEntry.en.includes('There is') || sentenceEntry.en.includes('There are')) {
      tips.push('💡 句型解析：There be 句型，表示"存在..."，是雅思描述图表常用句型。');
    }
    if (sentenceEntry.en.includes('which') || sentenceEntry.en.includes('that')) {
      tips.push('💡 句型解析：注意定语从句的引导词使用，which/that 引导定语从句修饰先行词。');
    }

    return tips;
  }

  // ========== 渲染 ==========
  function render() {
    const todayStr = App.getTodayStr();
    const todayPlans = plans.filter(p => p.date === todayStr);
    const todayDone = todayPlans.filter(p => p.status === 'done').length;

    // IELTS 学习统计
    const todayVocabTests = ieltsRecords.filter(r => r.date === todayStr && r.type === 'vocab');
    const todaySentTests = ieltsRecords.filter(r => r.date === todayStr && r.type === 'sentence');
    const allDates = [...new Set(ieltsRecords.map(r => r.date))].sort();
    let streak = 0;
    const d = new Date();
    while (allDates.includes(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)) { streak++; d.setDate(d.getDate()-1); }
    const avgVocabAccuracy = todayVocabTests.length > 0
      ? (todayVocabTests.reduce((s, r) => s + r.accuracy, 0) / todayVocabTests.length).toFixed(0)
      : '-';
    const avgSentAccuracy = todaySentTests.length > 0
      ? (todaySentTests.reduce((s, r) => s + r.accuracy, 0) / todaySentTests.length).toFixed(0)
      : '-';

    const dailyVocab = getDailyVocab(10);
    const dailySentences = getDailySentences(3);

    container.innerHTML = `
      <div class="welcome-banner" style="background:linear-gradient(135deg,var(--vanilla),var(--sakura),var(--lavender));">
        <h2 style="font-size:21px;margin-bottom:6px;font-weight:800;">📚 IELTS 雅思学习系统</h2>
        <p style="font-size:13px;opacity:0.85;">系统每日推送雅思真题词汇与听写练习，自动批改并提供详细解析 🌟</p>
      </div>

      <div class="summary-row">
        <div class="summary-item"><div class="label">今日词汇测试</div><div class="value">${todayVocabTests.length}</div></div>
        <div class="summary-item"><div class="label">词汇准确率</div><div class="value" style="color:${avgVocabAccuracy === '-' ? 'var(--text-light)' : (Number(avgVocabAccuracy) >= 70 ? '#5BA873' : '#D66A8A')};">${avgVocabAccuracy === '-' ? '-' : avgVocabAccuracy + '%'}</div></div>
        <div class="summary-item"><div class="label">今日句型默写</div><div class="value">${todaySentTests.length}</div></div>
        <div class="summary-item"><div class="label">连续学习</div><div class="value" style="color:var(--c-english);">🔥 ${streak}天</div></div>
      </div>

      <div class="tabs" id="eng-tabs">
        <div class="tab ${currentTab === 'daily' ? 'active' : ''}" data-tab="daily">📅 每日推送</div>
        <div class="tab ${currentTab === 'vocab' ? 'active' : ''}" data-tab="vocab">📖 词汇听写</div>
        <div class="tab ${currentTab === 'sentence' ? 'active' : ''}" data-tab="sentence">✍️ 句型默写</div>
        <div class="tab ${currentTab === 'shows' ? 'active' : ''}" data-tab="shows">🎬 看戏计划</div>
      </div>

      <!-- ========== 每日推送 ========== -->
      <div class="tab-content ${currentTab === 'daily' ? 'active' : ''}" id="tab-daily">
        <div class="card">
          <div class="card-title">📅 今日推送 — 雅思真题词汇</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">系统每天自动推送10个雅思词汇，涵盖Band 5-7难度 🌟</p>
          <div class="grid-2">
            ${dailyVocab.map((v, i) => `
              <div class="ielts-vocab-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <div style="font-size:20px;font-weight:800;color:var(--text);">${v.word}</div>
                    <div style="font-size:13px;color:var(--text-secondary);margin-top:2px;">${v.phonetic}</div>
                  </div>
                  <span class="ielts-level-tag ielts-level-${v.level}">Band ${v.level}</span>
                </div>
                <div style="font-size:14px;color:var(--text);margin-top:8px;font-weight:600;">${v.meaning}</div>
                <div style="font-size:13px;color:var(--text-secondary);margin-top:6px;font-style:italic;">"${v.example}"</div>
                <button class="btn btn-secondary btn-sm" style="margin-top:10px;" onclick="EnglishPlan.startVocabTest(${i})">✍️ 听写测试</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-title">📝 今日推送 — 雅思句型默写</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">每天3句雅思真题句型，练习默写提升写作能力 ✨</p>
          ${dailySentences.map((s, i) => `
            <div class="ielts-vocab-card" style="background:linear-gradient(135deg,#F0FAF5,#E8F5E9);">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div style="flex:1;">
                  <div style="font-size:15px;color:var(--text);font-weight:600;line-height:1.6;">${s.en}</div>
                  <div style="font-size:13px;color:var(--text-secondary);margin-top:6px;">${s.cn}</div>
                </div>
                <span class="ielts-level-tag ielts-level-${s.level}" style="margin-left:8px;flex-shrink:0;">Band ${s.level}</span>
              </div>
              <button class="btn btn-secondary btn-sm" style="margin-top:10px;" onclick="EnglishPlan.startSentenceTest(${i})">✍️ 默写测试</button>
            </div>
          `).join('')}
        </div>

        ${ieltsRecords.length > 0 ? `
          <div class="card">
            <div class="card-title">📊 最近测试记录</div>
            <table class="table">
              <thead><tr><th>日期</th><th>类型</th><th>内容</th><th class="num-right">准确率</th></tr></thead>
              <tbody>
                ${ieltsRecords.sort((a,b) => b.createdAt - a.createdAt).slice(0, 10).map(r => `
                  <tr>
                    <td>${App.formatDate(r.date)}</td>
                    <td>${r.type === 'vocab' ? '📖 词汇' : '✍️ 句型'}</td>
                    <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.content}</td>
                    <td class="num-right" style="font-weight:700;color:${r.accuracy >= 70 ? '#5BA873' : '#D66A8A'};">${r.accuracy.toFixed(0)}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>

      <!-- ========== 词汇听写 ========== -->
      <div class="tab-content ${currentTab === 'vocab' ? 'active' : ''}" id="tab-vocab">
        <div class="card">
          <div class="card-title">📖 词汇听写测试</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">根据释义和音标，拼写对应的雅思词汇。系统会自动批改并提供详细解析 🌟</p>
          <div id="vocab-test-area">
            <p style="font-size:14px;color:var(--text-light);text-align:center;padding:20px;">请从「每日推送」中点击「听写测试」开始，或选择下方词汇库中的单词进行练习 📚</p>
          </div>
        </div>
        <div class="card">
          <div class="card-title">📚 完整词汇库</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${ieltsVocabBank.map((v, i) => `
              <span class="tag ${v.level === 5 ? 'tag-green' : v.level === 6 ? 'tag-orange' : 'tag-purple'}" style="cursor:pointer;padding:6px 12px;" onclick="EnglishPlan.startVocabTest(${i})">${v.word}</span>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- ========== 句型默写 ========== -->
      <div class="tab-content ${currentTab === 'sentence' ? 'active' : ''}" id="tab-sentence">
        <div class="card">
          <div class="card-title">✍️ 句型默写测试</div>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">根据中文翻译，默写英文句子。系统逐词对比，高亮对错，提供句型解析与改进建议 ✨</p>
          <div id="sentence-test-area">
            <p style="font-size:14px;color:var(--text-light);text-align:center;padding:20px;">请从「每日推送」中点击「默写测试」开始，或选择下方句型库中的句子进行练习 📝</p>
          </div>
        </div>
        <div class="card">
          <div class="card-title">📚 完整句型库</div>
          ${ieltsSentenceBank.map((s, i) => `
            <div class="ielts-vocab-card" style="margin-bottom:8px;cursor:pointer;" onclick="EnglishPlan.startSentenceTest(${i})">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div style="flex:1;">
                  <div style="font-size:14px;color:var(--text);font-weight:600;">${s.en}</div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${s.cn}</div>
                </div>
                <span class="ielts-level-tag ielts-level-${s.level}" style="margin-left:8px;flex-shrink:0;">Band ${s.level}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- ========== 看戏计划（保留原有） ========== -->
      <div class="tab-content ${currentTab === 'shows' ? 'active' : ''}" id="tab-shows">
        <div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="EnglishPlan.openAddShow()">+ 添加看戏计划</button></div>
        ${shows.length === 0 ? `<div class="card"><div class="empty-state"><div class="empty-icon">🎬</div><p>还没有看戏计划，边看剧边学英语吧～</p></div></div>` : `
          <div class="grid-2">
            ${shows.sort((a,b)=>b.createdAt-a.createdAt).map(s => `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <div style="font-size:16px;font-weight:700;">${s.title}</div>
                    <div style="font-size:12px;color:var(--text-light);margin-top:4px;">${s.platform || ''} · ${s.totalEps || '?'}集</div>
                  </div>
                  <div>
                    <button class="action-btn" onclick="EnglishPlan.editShow('${s.id}')">✏️</button>
                    <button class="action-btn" onclick="EnglishPlan.deleteShow('${s.id}')">🗑️</button>
                  </div>
                </div>
                <div style="margin-top:10px;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                    <span style="font-size:13px;font-weight:600;">观看进度</span>
                    <span style="font-size:13px;color:var(--text-secondary);">${s.watchedEps || 0}/${s.totalEps || '?'}集</span>
                  </div>
                  <div class="progress-bar"><div class="progress-fill" style="width:${s.totalEps ? ((s.watchedEps||0)/s.totalEps)*100 : 0}%;background:linear-gradient(90deg,#FAE3B5,#D66A8A);"></div></div>
                </div>
                <div style="margin-top:10px;display:flex;gap:6px;">
                  <button class="btn btn-secondary btn-sm" onclick="EnglishPlan.incEp('${s.id}')">+1集</button>
                  <button class="btn btn-secondary btn-sm" onclick="EnglishPlan.decEp('${s.id}')">-1集</button>
                </div>
                ${s.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-secondary);background:var(--soft-peach);padding:8px 12px;border-radius:8px;">${s.notes}</div>` : ''}
              </div>
            `).join('')}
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

  // ========== IELTS 测试方法 ==========
  window.EnglishPlan = {
    startVocabTest(bankIdx) {
      const v = ieltsVocabBank[bankIdx];
      if (!v) return;
      const area = document.querySelector('#vocab-test-area');
      if (!area) { currentTab = 'vocab'; render(); setTimeout(() => this.startVocabTest(bankIdx), 100); return; }

      area.innerHTML = `
        <div class="dictation-area">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;">
            <div>
              <div style="font-size:16px;font-weight:700;color:var(--text);">${v.meaning}</div>
              <div style="font-size:14px;color:var(--text-secondary);margin-top:4px;">${v.phonetic}</div>
              <span class="ielts-level-tag ielts-level-${v.level}" style="margin-top:6px;display:inline-block;">Band ${v.level}</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="EnglishPlan.showHint('${v.word}', ${bankIdx})">💡 提示</button>
          </div>
          <div class="form-group">
            <label class="form-label">请拼写这个单词：</label>
            <input type="text" class="dictation-input" id="vocab-input" placeholder="输入英文单词..." autocomplete="off" onkeydown="if(event.key==='Enter') EnglishPlan.submitVocab(${bankIdx})">
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" onclick="EnglishPlan.submitVocab(${bankIdx})">✅ 提交批改</button>
            <button class="btn btn-secondary" onclick="EnglishPlan.skipVocab(${bankIdx})">跳过 →</button>
          </div>
          <div id="vocab-feedback"></div>
        </div>
      `;
      setTimeout(() => document.querySelector('#vocab-input')?.focus(), 100);
    },

    async submitVocab(bankIdx) {
      const v = ieltsVocabBank[bankIdx];
      if (!v) return;
      const input = document.querySelector('#vocab-input');
      if (!input) return;
      const userInput = input.value.trim();
      if (!userInput) { App.toast('请输入单词', 'error'); return; }

      const grade = gradeWord(userInput, v.word);
      const feedback = getWordFeedback(grade.user, grade.expected, v);
      const feedbackEl = document.querySelector('#vocab-feedback');
      if (!feedbackEl) return;

      feedbackEl.innerHTML = `
        <div class="dictation-result ${grade.correct ? 'good' : 'bad'}" style="margin-top:14px;">
          <div style="font-size:16px;font-weight:800;margin-bottom:8px;">
            ${grade.correct ? '🎉 拼写正确！' : '💡 需要改进'}
          </div>
          <div style="font-size:14px;margin-bottom:10px;">
            你的答案：<span class="${grade.correct ? 'dictation-correct' : 'dictation-wrong'}">${userInput}</span>
            ${!grade.correct ? `→ 正确答案：<span class="dictation-correct">${v.word}</span>` : ''}
          </div>
          <div class="dictation-feedback">
            ${feedback.map(t => `<div style="font-size:13px;line-height:1.7;margin-bottom:4px;">${t}</div>`).join('')}
          </div>
        </div>
      `;

      // 保存记录
      await App.DB.add(App.DB.STORES.ieltsRecords, {
        date: App.getTodayStr(),
        type: 'vocab',
        content: v.word,
        userInput: userInput,
        accuracy: grade.correct ? 100 : 0,
        correct: grade.correct,
      });
      ieltsRecords = await App.DB.getAll(App.DB.STORES.ieltsRecords);
    },

    showHint(word, bankIdx) {
      const hint = word.substring(0, Math.ceil(word.length / 2)) + '_'.repeat(Math.floor(word.length / 2));
      App.toast(`提示：${hint}（共${word.length}个字母）`, '');
    },

    skipVocab(bankIdx) {
      const nextIdx = (bankIdx + 1) % ieltsVocabBank.length;
      this.startVocabTest(nextIdx);
    },

    startSentenceTest(bankIdx) {
      const s = ieltsSentenceBank[bankIdx];
      if (!s) return;
      const area = document.querySelector('#sentence-test-area');
      if (!area) { currentTab = 'sentence'; render(); setTimeout(() => this.startSentenceTest(bankIdx), 100); return; }

      area.innerHTML = `
        <div class="dictation-area">
          <div style="margin-bottom:14px;">
            <div style="font-size:15px;color:var(--text);font-weight:600;margin-bottom:6px;">📝 请根据中文翻译，默写英文句子：</div>
            <div style="font-size:16px;color:var(--text);background:var(--vanilla);padding:12px 16px;border-radius:var(--r-sm);line-height:1.6;">
              ${s.cn}
            </div>
            <span class="ielts-level-tag ielts-level-${s.level}" style="margin-top:8px;display:inline-block;">Band ${s.level}</span>
          </div>
          <div class="form-group">
            <label class="form-label">请默写英文句子：</label>
            <textarea class="dictation-input" id="sentence-input" placeholder="输入英文句子..." style="min-height:80px;" onkeydown="if(event.key==='Enter'&&event.ctrlKey) EnglishPlan.submitSentence(${bankIdx})"></textarea>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" onclick="EnglishPlan.submitSentence(${bankIdx})">✅ 提交批改</button>
            <button class="btn btn-secondary" onclick="EnglishPlan.skipSentence(${bankIdx})">跳过 →</button>
          </div>
          <div id="sentence-feedback"></div>
        </div>
      `;
      setTimeout(() => document.querySelector('#sentence-input')?.focus(), 100);
    },

    async submitSentence(bankIdx) {
      const s = ieltsSentenceBank[bankIdx];
      if (!s) return;
      const input = document.querySelector('#sentence-input');
      if (!input) return;
      const userInput = input.value.trim();
      if (!userInput) { App.toast('请输入句子', 'error'); return; }

      const grade = gradeSentence(userInput, s.en);
      const feedback = getSentenceFeedback(grade, s);
      const feedbackEl = document.querySelector('#sentence-feedback');
      if (!feedbackEl) return;

      // 生成逐词对比的HTML
      const comparisonHtml = grade.words.map(w => {
        if (w.isCorrect) {
          return `<span class="dictation-correct">${w.word}</span>`;
        } else if (w.word === '(extra)') {
          return `<span class="dictation-wrong">${w.userInput}</span>`;
        } else {
          return `<span class="dictation-wrong" title="应为: ${w.word}">${w.userInput}</span><span style="color:var(--text-light);font-size:12px;">→<span class="dictation-correct">${w.word}</span></span>`;
        }
      }).join(' ');

      feedbackEl.innerHTML = `
        <div class="dictation-result ${grade.accuracy >= 70 ? 'good' : 'bad'}" style="margin-top:14px;">
          <div style="font-size:16px;font-weight:800;margin-bottom:8px;">
            ${grade.accuracy === 100 ? '🌟 完美默写！' : grade.accuracy >= 70 ? '✅ 表现不错！' : '💡 需要改进'}
          </div>
          <div style="font-size:20px;font-weight:800;color:${grade.accuracy >= 70 ? '#5BA873' : '#D66A8A'};margin-bottom:10px;">
            准确率：${grade.accuracy.toFixed(0)}% (${grade.correctCount}/${grade.total} 词正确)
          </div>
          <div style="font-size:14px;margin-bottom:10px;line-height:1.8;">
            <strong>逐词对比：</strong><br>${comparisonHtml}
          </div>
          <div class="dictation-feedback">
            ${feedback.map(t => `<div style="font-size:13px;line-height:1.7;margin-bottom:4px;">${t}</div>`).join('')}
          </div>
          <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border);">
            <div style="font-size:13px;font-weight:600;margin-bottom:4px;">📋 原句：</div>
            <div style="font-size:14px;color:var(--text);">${s.en}</div>
          </div>
        </div>
      `;

      // 保存记录
      await App.DB.add(App.DB.STORES.ieltsRecords, {
        date: App.getTodayStr(),
        type: 'sentence',
        content: s.en.substring(0, 50),
        userInput: userInput.substring(0, 200),
        accuracy: grade.accuracy,
        correct: grade.accuracy === 100,
      });
      ieltsRecords = await App.DB.getAll(App.DB.STORES.ieltsRecords);
    },

    skipSentence(bankIdx) {
      const nextIdx = (bankIdx + 1) % ieltsSentenceBank.length;
      this.startSentenceTest(nextIdx);
    },

    // ====== 看戏计划方法（保留原有）======
    openAddShow(id) {
      const isEdit = !!id;
      const existing = isEdit ? shows.find(s => s.id === id) : null;
      const platforms = ['Netflix', '美剧', '英剧', '电影', '动画', '综艺', 'TED', 'YouTube', '其他'];
      App.openModal(isEdit ? '编辑看戏计划' : '添加看戏计划', `
        <div class="form-group"><label class="form-label">剧名/电影名</label><input type="text" class="input" id="show-title" placeholder="如：Friends, The Crown..." value="${existing?existing.title:''}"></div>
        <div class="form-group"><label class="form-label">平台/类型</label><select class="select" id="show-platform">${platforms.map(p=>`<option value="${p}" ${existing&&existing.platform===p?'selected':''}>${p}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">总集数</label><input type="number" class="input" id="show-total" placeholder="0" min="0" value="${existing?existing.totalEps||'':''}"></div>
        <div class="form-group"><label class="form-label">已看集数</label><input type="number" class="input" id="show-watched" placeholder="0" min="0" value="${existing?existing.watchedEps||'':''}"></div>
        <div class="form-group"><label class="form-label">学习重点</label><textarea class="textarea" id="show-notes" placeholder="记录好词好句、口语句型...">${existing?existing.notes:''}</textarea></div>
      `, async () => {
        const title = document.querySelector('#show-title').value.trim();
        const platform = document.querySelector('#show-platform').value;
        const totalEps = parseInt(document.querySelector('#show-total').value) || 0;
        const watchedEps = parseInt(document.querySelector('#show-watched').value) || 0;
        const notes = document.querySelector('#show-notes').value.trim();
        if (!title) { App.toast('请输入剧名', 'error'); return; }
        const status = totalEps > 0 && watchedEps >= totalEps ? 'done' : 'watching';
        if (isEdit) { Object.assign(existing, {title,platform,totalEps,watchedEps,notes,status}); await App.DB.update(App.DB.STORES.englishShows, existing); App.toast('已更新','success'); }
        else { await App.DB.add(App.DB.STORES.englishShows, {title,platform,totalEps,watchedEps,notes,status}); App.toast('看戏计划已添加','success'); }
        App.closeModal();
        shows = await App.DB.getAll(App.DB.STORES.englishShows);
        render();
      });
    },

    editShow(id) { this.openAddShow(id); },

    async incEp(id) {
      const s = shows.find(x => x.id === id); if (!s) return;
      s.watchedEps = (s.watchedEps || 0) + 1;
      if (s.totalEps && s.watchedEps >= s.totalEps) s.status = 'done';
      await App.DB.update(App.DB.STORES.englishShows, s);
      shows = await App.DB.getAll(App.DB.STORES.englishShows);
      render();
    },

    async decEp(id) {
      const s = shows.find(x => x.id === id); if (!s) return;
      s.watchedEps = Math.max(0, (s.watchedEps || 0) - 1);
      s.status = 'watching';
      await App.DB.update(App.DB.STORES.englishShows, s);
      shows = await App.DB.getAll(App.DB.STORES.englishShows);
      render();
    },

    async deleteShow(id) { if (!confirm('确定删除？')) return; await App.DB.delete(App.DB.STORES.englishShows, id); App.toast('已删除','success'); shows = await App.DB.getAll(App.DB.STORES.englishShows); render(); }
  };
});
