window.pyFiles={};
window.Classroom=(()=>{
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const loaded={}, drafts=new Map();
let engine,runId=0,deadline,url;
function stop(){
 runId++;clearTimeout(deadline);engine?.terminate();engine=null;
 if(url)URL.revokeObjectURL(url);url=null;
}
function load(name){
 return loaded[name]??=new Promise((resolve,reject)=>{
 const tag=document.createElement('script');
 tag.src='python-local/'+name+'.js';
 tag.onload=()=>resolve(pyFiles[name]);
 tag.onerror=()=>{delete loaded[name];reject(Error('未找到本地运行文件 '+name+'，请检查 python-local 文件夹。'))};
 document.head.append(tag);
 });
}
// Worker owns the interpreter. Each run gets a fresh namespace and original CSV files.
function workerMain(){
 const files={};
 self.fetch=async path=>{
 const key=String(path.url||path).split('/').pop();
 if(!files[key])throw Error('本地环境缺少 '+key);
 const raw=atob(files[key]),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Response(bytes,{headers:{'Content-Type':key.endsWith('.wasm')?'application/wasm':'application/octet-stream'}});
 };
 let py;
 onmessage=async({data:{assets,code,tables}})=>{
 try{
 Object.assign(files,assets);
 py??=await loadPyodide({indexURL:'https://local.invalid/python/',env:{MPLBACKEND:'Agg'}});
 let out='';
 py.setStdout({batched:s=>{if(out.length<50000)out+=s+'\n'}});
 for(const [name,t] of Object.entries(tables))py.FS.writeFile(name,[t.headers,...t.rows].map(row=>row.join(',')).join('\n'));
 const before=py.FS.readdir('.');
 await py.loadPackagesFromImports(code,{messageCallback:()=>{},errorCallback:msg=>{throw Error(msg)}});
 out='';
 const ns=py.toPy({});
 let result;
 try{
 result=await py.runPythonAsync(code,{globals:ns});
 if(result!=null)out+=String(result);
 }finally{result?.destroy?.();ns.destroy()}
 const plots=py.runPython("import sys\n_imgs=[]\nif 'matplotlib.pyplot' in sys.modules:\n import matplotlib.pyplot as plt, io, base64\n for n in plt.get_fignums()[:4]:\n  b=io.BytesIO()\n  plt.figure(n).savefig(b,format='png',bbox_inches='tight')\n  _imgs.append(base64.b64encode(b.getvalue()).decode())\n plt.close('all')\n_imgs");
 const images=plots.toJs();plots.destroy();
 const downloads={};
 for(const f of py.FS.readdir('.'))if(!before.includes(f)&&/\.(csv|png)$/.test(f)){downloads[f]=py.FS.readFile(f);py.FS.unlink(f)}
 postMessage({out,images,downloads});
 }catch(e){postMessage({error:String(e).replace(/^\s*File ".*?pyodide.*\n.*\n/gm,'')})}
 };
}
function cell(code){
 return `<section class="lab-cell"><div class="lab-bar"><b><i aria-hidden="true">[ ]</i> Python</b><button class="restore">还原示例</button><button class="execute" title="Shift + Enter">▶　运行</button></div><textarea aria-label="Python 代码" spellcheck="false" autocapitalize="off" wrap="off" rows="${Math.min(16,code.split('\n').length+1)}">${esc(code)}</textarea><div class="lab-output" role="status"><small>输出</small><div>Shift + Enter 运行</div></div></section>`;
}
function project(c,l){
 const sample=l.id==='read';
 const easy="小林 = ['已完成', '已完成']\n小周 = ['已完成', '已取消']\n\nprint('小林复购了吗？', 小林.count('已完成') >= 2)\nprint('小周复购了吗？', 小周.count('已完成') >= 2)";
 return `<h2>${sample?'小周的第二单如果完成了呢？':'运行代码'}</h2>${sample?'<p>每一项代表一笔不同的订单。先运行一次，再把小周的“已取消”改为“已完成”。</p>':''}${cell(sample?easy:l.code)}<p class="compare">${sample?'count 统计已完成的订单。达到两笔就会显示 True，否则显示 False。':esc(l.expected)}</p>${sample?'<details><summary>订单号有重复时怎么数？</summary><p>按用户分组，用 set 保存已完成的订单号。同一个订单号只算一次。</p>'+cell(l.code)+'</details>':''}`;
}
async function execute(box){
 const button=box.querySelector('.execute'),output=box.querySelector('.lab-output div'),code=box.querySelector('textarea').value;
 if(button.dataset.busy){stop();finish('已停止');return}
 if(typeof WebAssembly==='undefined'||typeof Worker==='undefined'){box.querySelector('.lab-output div').textContent='浏览器无法启动 Python，请用系统浏览器打开课程网址。';return}
 const token=++runId;
 function finish(msg,bad=false){
 clearTimeout(deadline);
 document.querySelectorAll('.execute,.restore').forEach(b=>b.disabled=false);
 delete button.dataset.busy;button.textContent='▶　运行';box.classList.remove('working');
 output.textContent=msg;output.dataset.bad=bad;
 }
 document.querySelectorAll('.execute,.restore').forEach(b=>b.disabled=b!==button);
 button.dataset.busy='1';button.textContent='■　停止';box.classList.add('working');
 output.textContent=engine?'正在运行…':'正在启动 Python…';output.dataset.bad=false;
 deadline=setTimeout(()=>{stop();finish('运行超时，请检查循环后重试。',true)},90000);
 try{
 const names=['core'];
 if(/sqlite3/.test(code))names.push('sql');
 if(/numpy|sklearn|pandas|matplotlib/.test(code))names.push('numpy');
 if(/pandas/.test(code))names.push('tables');
 if(/sklearn/.test(code))names.push('models');
 if(/matplotlib/.test(code))names.push('plots');
 await Promise.all(names.map(load));
 if(token!==runId)return;
 if(!engine){
 url=URL.createObjectURL(new Blob([pyFiles.core.js,'\n(',workerMain.toString(),')()'],{type:'text/javascript'}));
 engine=new Worker(url);engine.sent=new Set();
 }
 const assets={};
 for(const name of names)if(!engine.sent.has(name)){Object.assign(assets,pyFiles[name]);engine.sent.add(name)}
 delete assets.js;
 engine.onerror=e=>{stop();finish(e.message||'Python 启动失败，请重试。',true)};
 engine.onmessage=({data})=>{
 if(token!==runId)return;
 if(data.error){stop();finish(data.error,true);return}
 finish(data.out.trimEnd()|| (data.images.length?'':'运行完成，没有输出。'));
 for(const src of data.images){const img=new Image();img.src='data:image/png;base64,'+src;img.alt='本次运行生成的图表';output.append(img)}
 for(const [name,bytes] of Object.entries(data.downloads)){
 const a=document.createElement('a');a.download=name;a.textContent='下载 '+name;a.href=URL.createObjectURL(new Blob([bytes]));output.append(a);
 }
 };
 engine.postMessage({assets,code,tables:LEARNING_DATASETS});
 }catch(e){stop();finish(e.message,true)}
}
const extras={
 p09:['orders.shape 是 (12, 6)，有几行记录？','12 行','shape 先给行数，再给列数。'],
 p10:['同一个订单号出现两次，金额却不同，能直接删掉一行吗？','不能','先核对订单来源和更新记录。'],
 p11:['5 位有效买家中 3 位复购，复购率是多少？','60%','3 ÷ 5 = 0.6。'],
 p12:['缺货当天卖出 0 件，能断定当天没有需求吗？','不能','缺货限制了实际销量。'],
 p13:['实际卖出 12 件，预测 20 件，预测值减实际值是多少？','8 件','正值表示高估。'],
 n02:['训练时哪个步骤负责更新参数？','优化器执行更新','反向传播计算梯度，优化器利用梯度更新权重。'],
 n04:['为什么卷积核能识别不同位置的边缘？','不同位置共享权重','同一个卷积核会扫过图像的不同区域。'],
 n05:['循环网络如何利用上一步的信息？','传递隐藏状态','当前输入和之前的状态共同决定新状态。'],
 n06:['冻结预训练层后，还会更新这些层的权重吗？','不会','训练只更新未冻结的参数。']
};
const bank=Object.entries(practiceDays).flatMap(([d,qs])=>qs.map((q,i)=>({...q,day:+d,key:d+'-'+i})));
const topics={
 p01:'Python|list|tuple|dict',p02:'NumPy|def |函数定义',p03:'矩阵|向量乘',p04:'导数|微积分|偏导',p05:'概率|期望|方差',p06:'Python|NumPy|矩阵',p07:'标准化|独热|异常值|缺失值',p08:'Pipeline|数据泄露',
 d01:'数据库系统|实体|关系数据库|主键',d02:'主键|外键|1NF',d03:'3NF|BCNF',d04:'ER图|实体|选课',d05:'范式|函数依赖',d06:'关系模式|ER图',d07:'范式|ER图|主键',
 s01:'SELECT|ORDER BY|WHERE',s02:'JOIN|连接查询',s03:'GROUP BY|HAVING|聚合',s04:'窗口函数|RANK|ROW_NUMBER',s05:'SQL|子查询',s06:'SQL|GROUP BY',s07:'SQL|JOIN',
 m01:'机器学习|监督学习',m02:'简单线性回归|OLS',m03:'多元线性|共线性',m04:'过拟合|R²|交叉验证',m05:'逻辑回归|sigmoid',m06:'似然|逻辑回归',m07:'Softmax|多分类',m08:'回归|正则化',m09:'LDA|线性判别',m10:'QDA|二次判别',m11:'朴素贝叶斯',m12:'贝叶斯|模型选择',m13:'Ridge|岭回归',m14:'Lasso|弹性网',m15:'分类|正则化',m16:'KNN|近邻',m17:'KD树|维度灾难',m18:'决策树|信息增益',m19:'CART|剪枝',m20:'随机森林|Bagging',m21:'特征重要|随机森林',m22:'决策树|KNN|随机森林',m23:'AdaBoost',m24:'GBDT|XGBoost',m25:'SVM|支持向量',m26:'RBF|核函数',m27:'Boost|SVM',m28:'模型选择|机器学习|算法选择',
 n01:'感知机|激活函数',n03:'反向传播|梯度消失',u01:'PCA|主成分',u02:'PCA|方差解释',u03:'K-Means|肘部',u04:'DBSCAN|层次聚类'
};
'B\\+树|索引,复合索引|覆盖索引,EXPLAIN,索引,索引,索引|调优,索引,事务|ACID,隔离级别|脏读,MVCC,死锁|行锁,事务|并发,并发|锁,事务|死锁,存储过程,触发器,备份|恢复,存储过程,触发器|视图,备份|恢复,触发器|备份,NoSQL|MongoDB,Redis,向量数据库,分布式|BASE|CAP,NoSQL|OLTP,数据库,数据库|事务'.split(',').forEach((s,i)=>topics['o'+String(i+1).padStart(2,'0')]=s);
function lessonQuestions(x){
 const extra=extras[x.id],match=new RegExp(topics[x.id]||'(?!)','i');
 const pool=bank.filter(q=>match.test(q.question)).sort((a,b)=>Math.abs(a.day-x.sourceDay)-Math.abs(b.day-x.sourceDay));
 const related=extra?[{question:extra[0],answer:extra[1],explanation:extra[2],key:x.id}]:pool.slice(0,5);
 return related;
}
function quiz(x){
 const host=document.querySelector('#class-quiz');
 const groups=new Map(), entries=new Map(LEARNING_KNOWLEDGE.entries.map(v=>[v.id,v]));
 const options=LEARNING_KNOWLEDGE.modules.map(m=>{
 const lessons=m.lessons.map((id,i)=>{
 const lesson=entries.get(id),qs=lessonQuestions(lesson);
 groups.set(id,qs);
 return '<option value="'+id+'">第'+(i+1)+'课 · '+esc(lesson.title)+'（'+qs.length+'题）</option>';
 });
 return '<optgroup label="'+esc(m.name)+'">'+lessons.join('')+'</optgroup>';
 }).join('');
 const review=['选择题','简答分析','综合思考','代码填空'].map(type=>{
 const qs=bank.filter(q=>q.type===type);
 groups.set(type,qs);
 return '<option value="'+type+'">'+type+'（'+qs.length+'题）</option>';
 }).join('');
 let items=groups.get(x.id),index=0;
 const responses={};
 host.innerHTML=`<div class="lab-bar"><h2>课堂练习</h2><select aria-label="选择题组">${options}<optgroup label="全题库 · 综合练习">${review}</optgroup></select></div><div class="question"></div>`;
 const area=host.querySelector('.question');
 function show(){
 const q=items[index],r=responses[q.key]??={};
 area.innerHTML=`<div class="meter"><span style="width:${100*(index+1)/items.length}%"></span></div><small>${index+1} / ${items.length}　${q.type||'简答题'}</small><h3 tabindex="-1">${q.question}</h3>${q.options?q.options.map((v,i)=>`<button class="choice" data-letter="${'ABCD'[i]}"><b>${'ABCD'[i]}</b><span>${v}</span></button>`).join(''):'<textarea aria-label="我的回答" placeholder="写下你的判断"></textarea><button class="reveal">查看参考答案</button>'}<div class="solution" role="status"></div><form class="ask"><input aria-label="追问" placeholder="哪里没想明白？" maxlength="600"><button disabled>搜索解答 ↗</button></form><div class="lab-bar"><button class="prev" ${index?'':'disabled'}>← 上一题</button><button class="next">${index===items.length-1?'再练一次 ↻':'下一题 →'}</button></div>`;
 function answer(a){
 r.chosen=a;
 const correct=q.options&&a===q.answer;
 area.querySelectorAll('.choice').forEach(b=>{b.dataset.result=b.dataset.letter===q.answer?'right':b.dataset.letter===a?'wrong':''});
 area.querySelector('.solution').innerHTML=`<strong>${q.options?(correct?'答对了':'你选了 '+a+'，正确答案是 '+q.answer):'参考答案'}</strong><div>${q.options?'':q.answer}</div>${q.explanation||''}`;
 }
 if(r.chosen)answer(r.chosen);
 area.querySelectorAll('.choice').forEach(b=>b.onclick=()=>answer(b.dataset.letter));
 if(!q.options){
 const field=area.querySelector('textarea');field.value=r.text||'';field.oninput=()=>r.text=field.value;
 area.querySelector('.reveal').onclick=()=>answer(true);
 }
 const input=area.querySelector('input'),form=area.querySelector('form');
 input.value=r.ask||'';input.oninput=()=>{r.ask=input.value;form.querySelector('button').disabled=!r.ask.trim()};input.oninput();
 form.onsubmit=e=>{e.preventDefault();const s=LearningSearch.build(q,input.value);if(s)window.open('https://www.bing.com/search?q='+encodeURIComponent(s),'_blank','noopener,noreferrer')};
 function move(i){index=i;show();area.querySelector('h3').focus({preventScroll:true});host.scrollIntoView({block:'start'})}
 area.querySelector('.prev').onclick=()=>move(index-1);
 area.querySelector('.next').onclick=()=>{if(index===items.length-1)items.forEach(v=>delete responses[v.key]);move((index+1)%items.length)};
 }
 host.querySelector('select').value=x.id;
 host.querySelector('select').onchange=e=>{items=groups.get(e.target.value);index=0;show()};
 show();
}
function reading(x){
 const div=document.createElement('div');
 div.innerHTML=x.html;
 if(!x.sourceDay){
 div.querySelectorAll('p').forEach(p=>{
 if(/^(安装环境|本地需安装)/.test(p.textContent))p.remove();
 });
 div.innerHTML=div.innerHTML.replace('先下载项目数据orders.csv，把文件与Notebook放在同一目录。','');
 }
 div.querySelectorAll('pre').forEach(pre=>pre.outerHTML=cell(pre.textContent));
 if(x.id==='p01')div.insertAdjacentHTML('afterbegin',cell("单价 = 12\n数量 = 3\nprint('订单金额', 单价 * 数量)"));
 return '<div class="reading">'+div.innerHTML+'</div><section id="class-quiz"></section>';
}
function mount(route,id){
 stop();
 document.querySelectorAll('.lab-cell').forEach((box,i)=>{
 const field=box.querySelector('textarea'),initial=field.value,key=location.hash+i;
 field.value=drafts.get(key)??initial;
 field.oninput=()=>{drafts.set(key,field.value);box.querySelector('.lab-output div').textContent='代码已修改，重新运行查看结果'};
 field.onkeydown=e=>{if(e.shiftKey&&e.key==='Enter'){e.preventDefault();box.querySelector('.execute').click()}};
 box.querySelector('.execute').onclick=()=>execute(box);
 box.querySelector('.restore').onclick=()=>{field.value=initial;drafts.delete(key);box.querySelector('.lab-output div').textContent='已还原';field.focus()};
 });
 if(document.querySelector('#class-quiz'))quiz(LEARNING_KNOWLEDGE.entries.find(x=>x.id===id));
}
return {mount,reading,project};
})();
