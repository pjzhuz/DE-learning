/* 界面与课程数据分开。旧版42天记录和项目记录只读，不清空、不改写。 */
(() => {
 'use strict';
 const courses=window.LEARNING_COURSES, knowledge=window.LEARNING_KNOWLEDGE, terms=window.LEARNING_TERMS;
 const app=document.querySelector('#app'), STORAGE='de-learning-v2';
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=(key)=>{try{const v=JSON.parse(localStorage.getItem(key));return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}};
 const state=read(STORAGE),legacy=read('de-project-progress'),oldDays=read('ai_daily_learning_v1');
 const entries=Object.fromEntries(knowledge.entries.map(x=>[x.id,x]));
 let active=null,filter='全部',query='';
 const link=(to,text,cls='btn')=>`<a class="${cls}" href="#${to}">${text}</a>`;
 const crumbs=items=>`<nav class="breadcrumbs" aria-label="当前位置">${items.map((x,i)=>(i?'<span aria-hidden="true">／</span>':'')+(x[0]?link(x[0],e(x[1]),''):`<span aria-current="page">${e(x[1])}</span>`)).join('')}</nav>`;
 const keyFor=(c,l)=>`${c.id}/${l.id}`;
 function record(c,l){const r=state[keyFor(c,l)]||{},di=c.legacy.indexOf(l.id);return {...r,learned:typeof r.learned==='boolean'?r.learned:di>=0&&!!legacy[courses.indexOf(c)+'-'+di]};}
 function persist(key,patch){state[key]={...(state[key]||{}),...patch};try{localStorage.setItem(STORAGE,JSON.stringify(state));return true;}catch{return false;}}
 function status(c,l){const r=record(c,l);return `<span class="state-text ${r.verified?'verified':''}" data-status="${keyFor(c,l)}">${r.verified?'✓ 已验证':r.learned?'已标记学习':'未标记'}</span>`;}
 function knowledgeLinks(ids){return `<ul>${ids.map(id=>`<li>${link(`knowledge/${id}`,e(entries[id]?.title||id),'hint-link')}</li>`).join('')}</ul>`;}
 function lessonList(c){return `<ol class="course-list">${c.lessons.map((l,i)=>`<li><a class="course-link" href="#course/${c.id}/${l.id}"><span class="lesson-number">${i+1}</span><span><strong>${e(l.title)}</strong><small>${e(l.stage)} · ${e(l.goal)}</small></span>${status(c,l)}</a></li>`).join('')}</ol>`;}
 function projectIndex(){return `${crumbs([['explore','学习板块'],[null,'项目学习']])}<h1>选择一个商业项目</h1><div class="tiles">${courses.map(c=>`<a class="tile project-card" href="#project/${c.id}"><div class="icon" aria-hidden="true">${c.icon}</div><span class="tag">${e(c.topic)}</span><h2>${e(c.name)}</h2><p class="muted">${c.lessons.length}课</p><span class="arrow">查看任务与成果 ↗</span></a>`).join('')}</div>`;}
 function dataset(c){return lessonData(c)}
 function lessonData(c){
  const t=window.LEARNING_DATASETS[c.dataset];
  const names={order_id:'订单号',user_id:'用户编号',name:'姓名',date:'日期',status:'订单状态',amount:'金额（元）',sales:'销量（件）',price:'价格（元）',promotion:'促销标记',stockout:'缺货标记',visit_day:'访问日期',signup_day:'注册日期',return_next_day:'次日返回',bought:'是否购买',logins_last7:'过去7天登录次数',minutes_last7:'过去7天停留分钟',active_next7:'未来7天活跃'};
  return `<details><summary>查看本项目数据 · ${t.rows.length}行</summary><p>${e(c.datasetNote)}</p><p>标记列中1表示是，0表示否；空白显示为“缺失”。</p><div class="table-scroll"><table class="dataset-table"><thead><tr>${t.headers.map(h=>`<th scope="col">${e(names[h]||h)}<br><small>${e(h)}</small></th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map(v=>`<td>${e(v===''?'缺失':v==='completed'?'已完成':v==='cancelled'?'已取消':v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><a class="hint-link" href="learning-data/${c.dataset}" download>下载同一份CSV数据 ↓</a></details>`;
 }
 function projectPage(c){
  const learned=c.lessons.filter(l=>record(c,l).learned).length,checked=c.lessons.filter(l=>record(c,l).verified).length,next=c.lessons.find(l=>!record(c,l).verified)||c.lessons[0];
  return `${crumbs([['projects','项目学习'],[null,c.topic]])}<p class="eyebrow">${e(c.field)}</p><h1>${e(c.name)}</h1><div class="meta-row"><span class="pill">${c.lessons.length}课</span><span class="pill">建议每次20—30分钟</span><span class="pill">已标记${learned}课 · 已验证${checked}课</span></div><div class="outcome"><strong>项目成果</strong><p>${e(c.deliverable)}</p></div><div class="actions">${link(`course/${c.id}/${next.id}`,checked?'继续下一项任务 →':'从第一课开始 →','btn primary')}</div>${dataset(c)}<h2>课程安排</h2>${lessonList(c)}`;
 }
 function courseNav(c,l,index){const open=matchMedia('(min-width:761px)').matches?' open':'';return `<details class="course-nav"${open}><summary><span>第${index+1}课／共${c.lessons.length}课</span><small>完整课表</small></summary><div class="progress-track" aria-hidden="true"><span style="width:${(index+1)/c.lessons.length*100}%"></span></div><ol>${c.lessons.map((x,i)=>`<li><a href="#course/${c.id}/${x.id}" ${x.id===l.id?'aria-current="page"':''}><small>第${i+1}课 · ${e(x.stage)}</small>${e(x.title)}${status(c,x)}</a></li>`).join('')}</ol></details>`;}
 const sampleRows=[['O101','U01 · 小林','已完成','120'],['O102','U01 · 小林','已完成','80'],['O103','U02 · 小周','已完成','60'],['O104','U02 · 小周','已取消','100']];
 function validateSample(a){
  const errors=[],selected=[...(a.selected||[])].sort().join(',');
  if(selected!=='O101,O102,O103')errors.push((a.selected||[]).includes('O104')?'O104已取消，应排除；其余三笔已完成订单应保留。':'请保留O101、O102、O103三笔已完成订单。');
  if(a.linCount===''||Number(a.linCount)!==2)errors.push('小林的O101与O102是两笔不同订单，有效订单数是2。');
  if(a.zhouCount===''||Number(a.zhouCount)!==1)errors.push('小周只有O103有效，O104已取消，有效订单数是1。');
  if(a.linRepeat!=='yes')errors.push('小林达到至少两笔有效订单的条件，发生复购。');
  if(a.zhouRepeat!=='no')errors.push('小周只有一笔有效订单，本课不能判为复购。');
  return {ok:errors.length===0,errors};
 }
 function validateNumber(value,check){if(String(value??'').trim()==='')return {ok:false,message:'先填写你的计算结果，再验证。'};const n=Number(value);return {ok:Number.isFinite(n)&&Math.abs(n-check.answer)<=check.tolerance,message:Number.isFinite(n)?check.wrong:'请输入一个有效数字。'};}
 function sampleForm(r){
  const a=r.answers||{},select=(name,label)=>`<label class="field">${label}<select name="${name}" required><option value="">请选择</option><option value="yes"${a[name]==='yes'?' selected':''}>发生复购</option><option value="no"${a[name]==='no'?' selected':''}>没有发生复购</option></select></label>`;
  return `<section class="worksheet"><span class="step-label">第一步 · 先读四笔订单</span><h2>哪些订单可以算进去？</h2><p>这是2026年11月观察期内的四笔教学订单。勾选已完成订单，再按用户数不同订单号。金额列保留供观察，本题不参与计算。</p><form data-check="sample" novalidate><div class="table-scroll"><table><caption class="source-note">一行一笔订单 · 横向滚动可查看金额</caption><thead><tr><th scope="col">计入</th><th scope="col">订单号</th><th scope="col">用户</th><th scope="col">状态</th><th scope="col">金额（元）</th></tr></thead><tbody>${sampleRows.map(row=>`<tr class="${(a.selected||[]).includes(row[0])?'picked':''}"><td><input type="checkbox" name="valid-order" value="${row[0]}" aria-label="计入订单${row[0]}" ${(a.selected||[]).includes(row[0])?'checked':''}></td>${row.map(v=>`<td>${e(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="answer-grid"><fieldset><legend>小林 · U01</legend><label class="field">不同有效订单数<input name="linCount" type="number" min="0" step="1" value="${e(a.linCount)}" inputmode="numeric" required></label>${select('linRepeat','是否发生复购')}</fieldset><fieldset><legend>小周 · U02</legend><label class="field">不同有效订单数<input name="zhouCount" type="number" min="0" step="1" value="${e(a.zhouCount)}" inputmode="numeric" required></label>${select('zhouRepeat','是否发生复购')}</fieldset></div><button class="btn primary" type="submit">验证我的判断 →</button><div class="feedback" id="check-feedback" role="status" aria-live="polite">${r.verified?'上次已通过验证。修改答案后需重新验证。':''}</div></form></section>`;
 }
 function numericalForm(l,r){return `<form class="worksheet" data-check="number" novalidate><span class="step-label">自己验证</span><label class="field" for="check-number">${e(l.check.label)}</label><input id="check-number" name="number" type="number" step="any" value="${e(r.answers?.number)}" required><div class="actions"><button class="btn primary" type="submit">核对结果 →</button></div><div class="feedback" id="check-feedback" role="status" aria-live="polite">${r.verified?'上次已通过验证。修改答案后需重新验证。':''}</div></form>`;}
 function courseLesson(c,l){
  const index=c.lessons.indexOf(l),r=record(c,l),sample=c.id==='orders'&&l.id==='read',next=c.lessons[index+1];active={course:c,lesson:l};
  try{localStorage.setItem('de-last',`course/${c.id}/${l.id}`);}catch{}
  const steps=sample?`<ol class="code-steps"><li><code>orders</code>保存四笔订单。这里只放用户、订单号和状态，因为本题不需要金额。</li><li><code>if ... != 'completed'</code>跳过取消订单，对应刚才取消勾选O104。</li><li><code>by_user</code>按用户归组；<code>set()</code>保存不同订单号，同号重复加入也只算一个。</li><li><code>len(ids) &gt;= 2</code>检查每位用户是否至少有两笔有效订单。</li></ol><p>输出中的True表示条件成立，False表示不成立。U01、U02分别对应小林、小周。</p>`:'';
  return `${crumbs([['projects','项目学习'],[`project/${c.id}`,c.topic],[null,`第${index+1}课`]])}<div class="lesson-shell">${courseNav(c,l,index)}<article class="paper"><span class="tag">第${index+1}课 · ${e(l.stage)}</span><h1>${e(l.title)}</h1>${l.scene?`<p class="scene">${e(l.scene)}</p>`:''}<details><summary>开始前要会什么</summary><p>${e(l.requires)}</p>${knowledgeLinks(l.knowledge)}</details><div class="outcome"><strong>今天要解决什么</strong><p>${e(l.goal)}</p><p><b>从这里动手：</b>${e(l.first.replace('下载orders.csv','打开下方订单表'))}</p></div>${sample?'':lessonData(c)}<section><h2>${sample?'先约定怎样算复购':'口径与步骤'}</h2>${l.explain.map(p=>`<p>${e(p)}</p>`).join('')}</section>${sample?sampleForm(r):numericalForm(l,r)}${Classroom.project(c,l)}<section class="note-box"><label for="lesson-note">我的结论与疑问</label><textarea id="lesson-note" placeholder="记下结果或疑问">${e(r.note)}</textarea><p class="source-note" id="save-status" role="status">记录仅保存在当前浏览器。</p></section><div class="lesson-end">${status(c,l)}<div class="actions"><button class="btn" type="button" data-action="learned">${r.learned?'撤销学习标记':'标记已学习'}</button>${next?link(`course/${c.id}/${next.id}`,`下一课：${e(next.title)} →`,'btn primary'):link(`project/${c.id}`,'回看项目成果与课表 →','btn primary')}</div>${!next?'<button class="btn" type="button" data-action="export-notes">下载我的项目学习记录 ↓</button>':''}</div></article></div>`;
 }
 function knowledgeIndex(){return `${crumbs([['explore','学习板块'],[null,'知识地图']])}<h1>知识地图</h1>${[['python','Python与数据处理'],['database','数据库与SQL'],['machine','机器学习方法']].map(([g,title])=>`<section><h2>${title}</h2><div class="module-grid">${knowledge.modules.filter(m=>m.group===g).map(m=>`<a class="module-card" href="#module/${m.id}"><h3>${e(m.name)}</h3><p>${e(m.intro)}</p><span class="arrow">${m.lessons.length}个学习单元 · 查看目录 →</span></a>`).join('')}</div></section>`).join('')}`;}
 function modulePage(m){return `${crumbs([['knowledge','知识地图'],[null,m.name]])}<h1>${e(m.name)}</h1><ol class="course-list">${m.lessons.map((id,i)=>{const x=entries[id];return `<li><a class="course-link" href="#knowledge/${id}"><span class="lesson-number">${i+1}</span><span><strong>${e(x.title)}</strong><small>${e(x.level)}</small></span><span class="state-text">${Array.isArray(oldDays.completedDays)&&oldDays.completedDays.includes(x.sourceDay)?'当日已标记':''}</span></a></li>`;}).join('')}</ol>`;}
 function knowledgePage(x){
  const m=knowledge.modules.find(m=>m.id===x.module),i=m.lessons.indexOf(x.id),next=m.lessons[i+1];
  return `${crumbs([['knowledge','知识地图'],[`module/${m.id}`,m.name],[null,`第${i+1}课`]])}<article class="paper"><div class="meta-row"><span class="tag">${e(x.level)}</span><span class="pill">模块第${i+1}课／${m.lessons.length}课</span></div><h1>${e(x.title)}</h1>${x.prereq.length?`<details><summary>先掌握这些内容</summary>${knowledgeLinks(x.prereq)}</details>`:''}${Classroom.reading(x)}<div class="lesson-end"><div class="actions">${x.sourceDay?`<a class="btn" href="daily-learning-plan.html#day-${x.sourceDay}">${x.sourceDay===42?'综合复习':'当日学习记录'} →</a>`:`<a class="btn" href="learning-data/${['p12','p13'].includes(x.id)?'sales':'orders'}.csv" download>下载练习数据 ↓</a>`}${next?link(`knowledge/${next}`,`下一课：${e(entries[next].title)} →`,'btn primary'):link(`module/${m.id}`,'回到模块目录 →','btn primary')}</div></div></article>`;
 }
 function mappingPage(){return `${crumbs([['knowledge','知识地图'],[null,'原42天映射']])}<h1>原42天课程对照</h1><a class="btn" href="learning-data/knowledge-mapping.csv" download>下载映射表 ↓</a><div class="table-scroll"><table class="mapping-table"><thead><tr><th>原日</th><th>原Python／机器学习主题</th><th>原数据库主题</th><th>新模块与课位／入口</th></tr></thead><tbody>${knowledge.mapping.map(r=>`<tr><td>${r.day}</td><td>${e(r.originalPython)}</td><td>${e(r.originalDatabase)}</td><td>${r.targets.map(id=>{const x=entries[id],m=knowledge.modules.find(m=>m.id===x.module);return link(`knowledge/${id}`,`${e(m.name)} · 第${x.position}课：${e(x.title)}`,'');}).join('')}</td></tr>`).join('')}</tbody></table></div>`;}
 function termCards(){const selected=terms.filter(t=>(filter==='全部'||t.category===filter)&&query.trim().toLowerCase().split(/\s+/).every(w=>Object.values(t).join(' ').toLowerCase().includes(w)));if(query.trim())selected.sort((a,b)=>Number(b.name.toLowerCase().includes(query.trim().toLowerCase()))-Number(a.name.toLowerCase().includes(query.trim().toLowerCase())));return {count:selected.length,html:selected.map(t=>`<article class="term-card"><span class="tag">${e(t.category)}</span><h2>${e(t.name)}</h2><p>${e(t.meaning)}</p><details><summary>在哪里遇到 · 看个例子</summary><p><b>场景：</b>${e(t.scene)}</p><p><b>例子：</b>${e(t.example)}</p><p><b>容易混淆的地方：</b>${e(t.limit)}</p></details></article>`).join('')};}
 function termsPage(){const cards=termCards();return `${crumbs([['explore','学习板块'],[null,'AI新词']])}<h1>AI新词</h1><label for="search">查找概念或场景</label><input class="search" id="search" type="search" value="${e(query)}" placeholder="搜中文、英文缩写或场景，如 DL、复购"><div class="filters" role="group" aria-label="词条主题">${['全部',...new Set(terms.map(t=>t.category))].map(c=>`<button type="button" data-filter="${c}" aria-pressed="${filter===c}">${c}</button>`).join('')}</div><p class="terms-count" id="terms-count" role="status">找到${cards.count}个词条</p><div class="term-grid" id="term-results">${cards.html}</div><p id="empty" ${cards.count?'hidden':''}>没有找到匹配概念，可以换一个关键词或选择“全部”。</p>`;}
 function updateTerms(){const cards=termCards();document.querySelector('#term-results').innerHTML=cards.html;document.querySelector('#terms-count').textContent=`找到${cards.count}个词条`;document.querySelector('#empty').hidden=!!cards.count;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));}
 function render(){
  active=null;const [route='home',id,lessonId]=(location.hash.slice(1)||'home').split('/');let content='',isLearning=true;
  // 两个已确认入口屏沿用原模板与原样式。
  if(route==='home'){
   isLearning=false;let resume='';try{resume=localStorage.getItem('de-last')||'';}catch{}
   if(!/^(lesson\/[0-2]\/[0-4]|course\/(orders|retail|platform)\/[a-z-]+)$/.test(resume))resume='';
   content=`<section class="hero"><div class="orbit" role="img" aria-label="Python、数据库与机器学习"><span title="Python"><img src="_shared/icons/python-code.svg" alt="" width="48" height="48"></span><span title="数据库"><img src="_shared/icons/database.svg" alt="" width="48" height="48"></span><span title="机器学习"><img src="_shared/icons/machine-learning.svg" alt="" width="48" height="48"></span></div><p class="eyebrow">PYTHON / SQL / MACHINE LEARNING</p><h1>用Python<wbr><span style="white-space:nowrap">和机器学习，</span><br>分析<em>商业问题。</em></h1><div class="actions">${link('explore','开始探索 ↗','btn primary')}${resume?link(resume,'继续上次学习 →'):''}</div></section>`;
  }else if(route==='explore'){
   isLearning=false;content=`<h2>学习板块</h2><div class="tiles">${[['projects','🛍️','项目学习','电商订单、零售备货、用户留存','选择项目'],['knowledge','🧩','知识地图','Python、SQL与机器学习方法','打开知识地图'],['terms','✦','AI 新词','概念解释、业务用法与适用条件','查看AI新词']].map(x=>`<a class="tile" href="#${x[0]}"><div class="icon" aria-hidden="true">${x[1]}</div><h3>${x[2]}</h3><p>${x[3]}</p><span class="arrow">${x[4]} ↗</span></a>`).join('')}</div>`;
  }else if(route==='lesson'){const c=courses[Number(id)],l=c?.legacy[Number(lessonId)];if(c&&l){location.replace(`#course/${c.id}/${l}`);return;}}
  else if(route==='projects')content=projectIndex();
  else if(route==='project'){const c=courses.find(x=>x.id===id);if(c)content=projectPage(c);}
  else if(route==='course'){const c=courses.find(x=>x.id===id),l=c?.lessons.find(x=>x.id===lessonId);if(l)content=courseLesson(c,l);}
  else if(route==='knowledge')content=id?(entries[id]?knowledgePage(entries[id]):''):knowledgeIndex();
  else if(route==='module'){const m=knowledge.modules.find(x=>x.id===id);if(m)content=modulePage(m);}
  else if(route==='mapping')content=mappingPage();
  else if(route==='terms')content=termsPage();
  if(!content)content=`<h1>没有找到这节课</h1><p>链接可能已更换，可以从目录重新选择。</p>${link('projects','查看项目')}${link('knowledge','打开知识地图')}`;
  app.innerHTML=`<div class="screen${isLearning?' learning-page':''}">${content}</div>`;
  Classroom.mount(route,id);
  const heading=app.querySelector('h1,h2');heading?.setAttribute('tabindex','-1');if(route!=='home')heading?.focus({preventScroll:true});window.scrollTo(0,0);
 }
 function feedback(message,ok){const box=document.querySelector('#check-feedback');if(box){box.textContent=message;box.dataset.kind=ok?'success':'error';}}
 function updateStatus(){if(!active)return;const {course:c,lesson:l}=active,r=record(c,l);document.querySelectorAll(`[data-status="${keyFor(c,l)}"]`).forEach(el=>{el.textContent=r.verified?'✓ 已验证':r.learned?'已标记学习':'未标记';el.classList.toggle('verified',!!r.verified);});const b=document.querySelector('[data-action="learned"]');if(b)b.textContent=r.learned?'撤销学习标记':'标记已学习';}
 function answers(form){const data=new FormData(form);return form.dataset.check==='sample'?{selected:data.getAll('valid-order'),linCount:data.get('linCount')??'',zhouCount:data.get('zhouCount')??'',linRepeat:data.get('linRepeat')??'',zhouRepeat:data.get('zhouRepeat')??''}:{number:data.get('number')??''};}
 app.addEventListener('submit',event=>{
  const form=event.target;if(!form.matches('form[data-check]')||!active)return;event.preventDefault();const {course:c,lesson:l}=active,a=answers(form),result=form.dataset.check==='sample'?validateSample(a):validateNumber(a.number,l.check);
  const saved=persist(keyFor(c,l),{answers:a,verified:result.ok}),success=form.dataset.check==='sample'?'判断正确：小林2笔有效订单，发生复购；小周1笔，没有发生复购。金额没有参与判断。':l.check.success;
  feedback((result.ok?success:(result.errors?.join(' ')||result.message))+(saved?'':' 当前浏览器保存失败，本次结果仅暂存于页面。'),result.ok);updateStatus();
 });
 app.addEventListener('input',event=>{
  if(event.target.id==='search'){query=event.target.value;updateTerms();return;}if(!active)return;const {course:c,lesson:l}=active,key=keyFor(c,l);
  if(event.target.id==='lesson-note'){const saved=persist(key,{note:event.target.value});document.querySelector('#save-status').textContent=saved?'已保存到当前浏览器。':'保存失败，请先复制笔记，避免关闭后丢失。';return;}
  const form=event.target.closest('form[data-check]');if(form){const saved=persist(key,{answers:answers(form),verified:false});feedback(saved?'答案已更改，提交后重新验证。':'保存失败，关闭页面前请保留答案。',false);if(event.target.type==='checkbox')event.target.closest('tr')?.classList.toggle('picked',event.target.checked);updateStatus();}
 });
 app.addEventListener('click',event=>{
  const f=event.target.closest('[data-filter]');if(f){filter=f.dataset.filter;updateTerms();return;}const b=event.target.closest('[data-action]');if(!b||!active)return;const {course:c,lesson:l}=active;
  if(b.dataset.action==='learned'){const saved=persist(keyFor(c,l),{learned:!record(c,l).learned});updateStatus();document.querySelector('#save-status').textContent=saved?'学习标记已保存；验证状态单独记录。':'保存失败，标记仅在本次打开期间保留。';}
  else if(b.dataset.action==='export-notes'){
   const text=c.name+'\n教学模拟数据 · 我的学习记录\n\n'+c.lessons.map((x,i)=>{const r=record(c,x);return `${i+1}. ${x.title}\n${r.learned?'已标记学习':'未标记'} / ${r.verified?'已验证':'未验证'}\n${r.note||'（尚未记录结论）'}`;}).join('\n\n');
   const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=c.topic+'-学习记录.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 });
 window.LearningChecks={validateSample,validateNumber};
 window.addEventListener('hashchange',()=>{if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(render);else render();});
 render();
})();
