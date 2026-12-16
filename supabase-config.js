// ===== Supabase配置文件 =====
// 在 https://supabase.com 注册后，将下面的URL和Key替换为你自己的
// 获取方式：Supabase Dashboard > Project Settings > API

const SUPABASE_URL = 'https://cqmzhwdswimcwkvgtqul.supabase.co';   // 你的项目 URL
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';                          // 在 Project Settings > API 页面找到的 anon public key

// 初始化Supabase客户端
let supabaseClient = null;

function initSupabase() {
  if (SUPABASE_URL === 'YOUR_SUPABASE_URL' || SUPABASE_ANON_KEY === 'YOUR_ANON_KEY') {
    console.warn('Supabase未配置，请编辑 supabase-config.js 填入你的项目URL和Key');
    return null;
  }
  if (supabaseClient) return supabaseClient;
  if (typeof window.supabase !== 'undefined') {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else if (typeof Supabase !== 'undefined') {
    supabaseClient = Supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

// ===== 认证相关函数 =====

// 获取当前登录用户
async function getCurrentUser() {
  var sb = initSupabase();
  if (!sb) return null;
  try {
    var { data: { user } } = await sb.auth.getUser();
    return user;
  } catch(e) {
    console.error('获取用户失败:', e);
    return null;
  }
}

// 注册新用户
async function signUpUser(email, password, displayName) {
  var sb = initSupabase();
  if (!sb) return { error: 'Supabase未配置' };
  try {
    var { data, error } = await sb.auth.signUp({
      email: email,
      password: password,
      options: {
        data: { name: displayName || email.split('@')[0] }
      }
    });
    if (error) return { error: error.message };
    return { data: data };
  } catch(e) {
    return { error: e.message };
  }
}

// 登录
async function signInUser(email, password) {
  var sb = initSupabase();
  if (!sb) return { error: 'Supabase未配置' };
  try {
    var { data, error } = await sb.auth.signInWithPassword({
      email: email,
      password: password
    });
    if (error) return { error: error.message };
    return { data: data };
  } catch(e) {
    return { error: e.message };
  }
}

// 退出登录
async function signOutUser() {
  var sb = initSupabase();
  if (!sb) return;
  try {
    await sb.auth.signOut();
  } catch(e) {
    console.error('退出失败:', e);
  }
}

// ===== 数据同步函数 =====

// 从Supabase加载用户进度
async function loadProgressFromSupabase(userId) {
  var sb = initSupabase();
  if (!sb) return null;
  try {
    // 加载整体进度
    var { data: progress, error: pErr } = await sb
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (pErr || !progress) {
      // 新用户，创建记录
      var { data: newProgress } = await sb
        .from('user_progress')
        .insert({ user_id: userId, start_date: new Date().toISOString().split('T')[0] })
        .select()
        .single();
      progress = newProgress;
    }

    // 加载所有答题记录
    var { data: answers, error: aErr } = await sb
      .from('user_answers')
      .select('*')
      .eq('user_id', userId);

    // 组装成本地格式：answers[dayNum]['q'+qId] = 答案字符串
    // confirmed[dayNum][qId] = true（云端已有答案即视为已确认、锁定）
    var answerMap = {};
    var confirmedMap = {};
    if (answers) {
      answers.forEach(function(a) {
        var qid = String(a.question_id).replace(/^q/, '');
        if (!answerMap[a.day_num]) answerMap[a.day_num] = {};
        answerMap[a.day_num]['q' + qid] = a.answer || '';
        if (!confirmedMap[a.day_num]) confirmedMap[a.day_num] = {};
        confirmedMap[a.day_num][qid] = true;
      });
    }

    return {
      confirmed: confirmedMap,
      answers: answerMap,
      completedDays: progress.completed_days || [],
      streak: progress.streak || 0,
      totalScore: progress.total_score || 0,
      startDate: progress.start_date,
      lastVisitDate: progress.last_visit_date
    };
  } catch(e) {
    console.error('加载进度失败:', e);
    return null;
  }
}

// 保存单道题答案到Supabase
async function saveAnswerToSupabase(userId, dayNum, questionId, answer, isCorrect, score) {
  var sb = initSupabase();
  if (!sb) return;
  try {
    await sb
      .from('user_answers')
      .upsert({
        user_id: userId,
        day_num: dayNum,
        question_id: questionId,
        answer: answer,
        is_correct: isCorrect,
        score: score,
        answered_at: new Date().toISOString()
      });
  } catch(e) {
    console.error('保存答案失败:', e);
  }
}

// 更新用户整体进度
async function saveProgressToSupabase(userId, progress) {
  var sb = initSupabase();
  if (!sb) return;
  try {
    await sb
      .from('user_progress')
      .upsert({
        user_id: userId,
        completed_days: progress.completedDays || [],
        streak: progress.streak || 0,
        total_score: progress.totalScore || 0,
        last_visit_date: new Date().toISOString().split('T')[0],
        updated_at: new Date().toISOString()
      });
  } catch(e) {
    console.error('保存进度失败:', e);
  }
}

// 获取排行榜
async function getLeaderboard(limit) {
  var sb = initSupabase();
  if (!sb) return [];
  try {
    var { data, error } = await sb
      .from('leaderboard')
      .select('*')
      .order('total_score', { ascending: false })
      .limit(limit || 20);
    if (error) return [];
    return data || [];
  } catch(e) {
    return [];
  }
}
