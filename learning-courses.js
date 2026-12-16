/* 课程数据与界面分开：每课的任务、解释、代码和验收条件都在这里。 */
window.LEARNING_COURSES = (() => {
  const lesson = (id,title,stage,requires,scene,goal,first,explain,code,expected,check,knowledge) => ({id,title,stage,requires,scene,goal,first,explain,code,expected,check,knowledge});
  const number = (label,answer,success,wrong,tolerance=(Number.isInteger(answer)?0:0.01)) => ({label,answer,success,wrong,tolerance});
  const orders = `import pandas as pd\norders = pd.read_csv('orders.csv')\nclean = orders.drop_duplicates('order_id')\nvalid = clean[clean['status'] == 'completed'].copy()\n`;
  const retail = `import pandas as pd\nsales = pd.read_csv('sales.csv', parse_dates=['date'])\nsales = sales.sort_values('date')\n`;
  const users = `import pandas as pd\nusers = pd.read_csv('users.csv')\nsigned = users[users['signup_day'].notna()].copy()\n`;
  return [
    {id:'orders',name:'哪些顾客又来了？',topic:'订单与复购',icon:'🛍️',field:'电商 · Python / SQL / 聚类',outcome:'整理订单，找出复购用户，再用RFM描述客户差异。',deliverable:'复购统计表、顾客分组表和回访建议。',dataset:'orders.csv',datasetNote:'12条教学记录，其中1条重复、1笔已完成订单的金额缺失。观察期为2026年11月，状态以数据提取时为准。',legacy:['read','clean','sql','cluster','report'],lessons:[
      lesson('read','谁真正买过第二次？','基础','能读懂表格中的行和列即可。','小许要回访老顾客，先用四笔订单确认谁买过第二次。','依据订单状态和不同订单号，判断这四笔记录中谁发生了复购。','先勾选已完成的订单，再数每位用户有几个不同订单号。',[
        '本课规则：在这份观察期内，同一用户至少有两笔不同的已完成订单，记为发生复购。已取消订单不计入。',
        '用户编号把同一个人的订单归到一起；姓名只方便阅读，不能代替用户编号。订单号用来区分订单；同一个订单号出现两次，也只能数一笔。',
        '状态用于筛选有效订单。金额用于收入等问题，这一题判断是否复购不需要金额。',
        '这里判断的是已经发生的复购，不计算间隔，也不预测下次购买。结论只针对展示的四笔教学订单。'
      ],`orders = [\n    {'order_id': 'O101', 'user_id': 'U01', 'status': 'completed'},\n    {'order_id': 'O102', 'user_id': 'U01', 'status': 'completed'},\n    {'order_id': 'O103', 'user_id': 'U02', 'status': 'completed'},\n    {'order_id': 'O104', 'user_id': 'U02', 'status': 'cancelled'},\n]\nby_user = {}\nfor order in orders:\n    if order['status'] != 'completed':\n        continue\n    user = order['user_id']\n    by_user.setdefault(user, set()).add(order['order_id'])\nfor user, ids in by_user.items():\n    print(user, len(ids), len(ids) >= 2)`, '小林：2笔有效订单，发生复购；小周：1笔有效订单，没有发生复购。',null,['p01','d01']),
      lesson('clean','同一笔订单别数两次','基础','完成首课；知道订单号用来区分订单。','12行订单里，O106重复了一次，O107的金额缺失。这两种情况该怎么处理？','去掉重复订单，同时保留金额缺失的已完成订单用于复购统计。','下载orders.csv，找到两行O106，核对每个字段是否一致。',[
        '这份教学表一行代表一笔订单。两行O106字段相同，可保留一行；真实订单明细可能一行是一件商品，不能照搬去重规则。',
        'O107状态已完成，仍然可以参与订单次数统计。金额未知会影响收入分析，应单独标记，不能补成0。',
        '若同一订单号的状态或金额冲突，要查来源或更新时间，再决定保留哪行。'
      ],orders+`print('原始行数', len(orders))\nprint('不同订单', len(clean))\nprint('有效订单', len(valid))\nprint('金额缺失', valid['amount'].isna().sum())`,'12行 → 11笔不同订单 → 9笔已完成订单；其中1笔金额缺失。',number('去重并筛选后，有多少笔有效订单？',9,'正确。重复O106只算一次，两笔取消订单排除。','先按订单号去重，再保留completed；金额为空不等于订单无效。'),['p09','p10','p07']),
      lesson('python','让Python帮你数顾客','基础','会按规则筛选订单；可先看Pandas入门。','','用Pandas按用户统计不同有效订单数，并标记复购。','先在纸上列出U01至U05，再逐一数有效订单。',[
        'groupby按用户编号归组；nunique统计不同订单号；ge(2)判断次数是否至少为2。',
        'U06只有取消订单，不在有效购买用户表里。这里的复购率分母是观察期内至少完成一笔订单的用户。',
        '3位复购用户除以5位有效购买用户得到60%。不能拿3除以9笔订单，也不能把这个小样本比例当作整家店的表现。'
      ],orders+`result = valid.groupby('user_id')['order_id'].nunique().rename('orders').to_frame()\nresult['repeat'] = result['orders'].ge(2)\nprint(result)\nprint('复购率', result['repeat'].mean())`,'U01、U03、U05发生复购；5位有效购买用户中有3位复购，比例60%。',number('复购用户有几位？',3,'正确。U01有2笔，U03有3笔，U05有2笔。','只统计至少有两笔不同有效订单的用户，不是订单总数。'),['p09','p11']),
      lesson('sql','用SQL得到同一张表','基础','理解分组和复购规则；不要求已安装数据库。','','在内存SQLite数据库中导入CSV，再用SQL分组查询。','先运行建表和导入代码，再运行查询；无需账号或数据库服务。',[
        '示例用Python内置sqlite3建立临时内存数据库，关闭后不保留。CSV读取仍使用Pandas。',
        'WHERE先筛选completed；GROUP BY按用户归组；COUNT(DISTINCT order_id)避免重复订单抬高次数。',
        'HAVING筛选分组后的计数。查询结果应与上一课Pandas结果中的复购用户一致。'
      ],`import sqlite3\nimport pandas as pd\nwith sqlite3.connect(':memory:') as conn:\n    pd.read_csv('orders.csv').to_sql('orders', conn, index=False)\n    query = """SELECT user_id, COUNT(DISTINCT order_id) AS orders\n               FROM orders WHERE status = 'completed'\n               GROUP BY user_id\n               HAVING COUNT(DISTINCT order_id) >= 2\n               ORDER BY user_id"""\n    print(pd.read_sql_query(query, conn))`,'返回U01＝2、U03＝3、U05＝2，和手算及Pandas一致。',number('SQL应返回几行用户记录？',3,'正确。每行是一位复购用户。','HAVING之后只保留至少两笔订单的用户。'),['s01','s03','d02']),
      lesson('rfm','次数之外还差什么','进阶','能生成用户订单统计表；会读日期。','两位顾客都买过两次，一个刚买过，一个很久没来。只看次数，分不清这种差别。','生成RFM：距最近购买的天数、购买次数、消费金额。','把统计时点固定为2026年12月1日，找出U03最后购买日期。',[
        'R是统计时点到最近购买的天数，F是不同有效订单数，M是有效订单金额之和。日期和观察窗口必须明确。',
        'U04存在金额缺失，本课将其单列为“待核实”，不偷偷补零或用不完整金额参与聚类。',
        'RFM只描述已观察到的行为，不是未来购买概率，也不能单凭R较大证明用户已流失。'
      ],orders+`valid['date'] = pd.to_datetime(valid['date'])\nunknown = valid.groupby('user_id')['amount'].apply(lambda x: x.isna().any())\nknown = valid[~valid['user_id'].isin(unknown[unknown].index)]\nrfm = known.groupby('user_id').agg(last=('date','max'), F=('order_id','nunique'), M=('amount','sum'))\nrfm['R'] = (pd.Timestamp('2026-12-01') - rfm['last']).dt.days\nprint(rfm[['R','F','M']])`,'U03的R＝3天、F＝3笔、M＝320元；U04待核实。',number('U03距离最近一次购买有几天？',3,'正确。11月28日到12月1日相隔3天。','用固定统计时点减去最后一次有效购买日期。'),['p07','p11']),
      lesson('scale','金额大就更重要吗','进阶','读懂RFM三列；知道距离越近代表数值越相似。','金额相差几百元，购买次数只差一两次。直接算距离，金额会不会盖过次数？','观察原始尺度的影响，再理解标准化。','对比两位顾客的购买次数差1与金额差100，先想想平方距离由谁主导。',[
        '标准化将每列减去均值，再除以标准差，减少单位与数值范围造成的影响。它不代表三个特征的业务价值必然相同。',
        '本课只用金额完整的四位教学用户。未来有新用户时，应沿用训练时得到的缩放参数。',
        '标准化后的负数表示低于该列均值，不表示负消费或错误记录。'
      ],`from sklearn.preprocessing import StandardScaler\nX = [[13,2,200], [28,1,60], [3,3,320], [6,2,200]]\nZ = StandardScaler().fit_transform(X)\nprint(Z.round(2))\nprint(Z.mean(axis=0).round(6))`,'标准化后每列均值约为0；四位用户的相对位置仍需结合业务解释。',number('标准化后，一列特征的均值约为多少？',0,'正确。浮点误差可能使输出出现极小的非零数。','StandardScaler先减去该列均值，再除以标准差。'),['p03','p07']),
      lesson('cluster','相似顾客怎样分组','进阶','完成RFM和标准化；先读聚类入门。','','对标准化RFM进行K-Means演示，并解释分组限制。','沿用上一课四位用户，先画出R与F，猜测谁的行为相近。',[
        'K-Means根据特征距离划分群组，标签0、1只是编号，不能直接叫“高价值”和“低价值”。',
        '这四位用户不足以验证稳定的客户分群。换随机种子、样本或K值都可能影响结果，不能据此直接推送营销。',
        '正式分析应增加样本，检查分群稳定性与业务可解释性，再设计小规模验证。'
      ],`import pandas as pd\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.cluster import KMeans\nX = [[13,2,200], [28,1,60], [3,3,320], [6,2,200]]\nZ = StandardScaler().fit_transform(X)\nlabels = KMeans(n_clusters=2, random_state=42, n_init=10).fit_predict(Z)\nprint(pd.DataFrame(X, columns=['R','F','M']).assign(user=['U01','U02','U03','U05'], group=labels))`,'得到四位用户的分组编号；编号本身不表示价值排名。',number('这次演示设置了几个群组？',2,'正确。K＝2是演示设置，并非已经证明的最佳群数。','查看n_clusters参数；不要把用户数量当作群组数量。'),['u03','p12']),
      lesson('report','把发现交给运营看','进阶','完成复购统计与RFM；区分事实、推测和行动。','','用统计表支持结论，同时交代样本和金额缺失的限制。','先写事实：观察期、有效订单数、有效购买用户数、复购人数。',[
        '事实：本教学数据有9笔有效订单、5位有效购买用户，其中3位复购。样本不是全店数据，不能外推到真实店铺。',
        '限制：U04金额缺失；四位金额完整用户的聚类仅为方法演示。',
        '行动建议需要验证，例如先完善数据，再随机划分小规模触达组与对照组，比较增量复购与触达成本。'
      ],orders+`counts = valid.groupby('user_id')['order_id'].nunique()\nsummary = pd.DataFrame([{'valid_orders': len(valid), 'buyers': len(counts), 'repeat_buyers': int(counts.ge(2).sum()), 'repeat_rate': counts.ge(2).mean()}])\nsummary.to_csv('repeat_summary.csv', index=False)\nprint(summary)`,'导出repeat_summary.csv；结论中说明观察窗口、分母和数据限制。',number('复购率的分母应有多少位有效购买用户？',5,'正确。分母是有效购买用户，不是记录行数。','排除只有取消订单的U06，保留金额缺失但已完成购买的U04。'),['p11','m28'])
    ]},
    {id:'retail',name:'下周到底备多少？',topic:'销量预测与备货',icon:'📦',field:'零售 · Pandas / 回归 / 预测',outcome:'先做简单预测，再比较回归模型，最后计算补货量。',deliverable:'销量折线图、预测误差对照表和补货建议。',dataset:'sales.csv',datasetNote:'同一商品连续14天的教学销量、价格、促销和缺货记录。先练习次日预测，最后讨论如何扩展到一周。',legacy:['timeline','baseline','regression','evaluate','stock'],lessons:[
      lesson('timeline','零销量真是没人买吗','基础','能读日期和表格；代码可从Pandas入门补起。','店长准备补货，却发现第5天销量为0：那天缺货，能把这个0当作没人想买吗？','按时间读销量，区分卖出数量与潜在需求。','打开sales.csv，找到stockout＝1的那一天。',[
        '销量是实际卖出的数量。缺货可能使需求无法成交，所以0不能直接解释为没有需求。',
        '先排序、检查日期是否缺失，再标记缺货。只按数值把所有0删掉也不正确。',
        '本项目先预测次日销量；没有足够数据支持可靠的周预测，最后说明扩展所需条件。'
      ],retail+`print(sales[['date','sales','stockout']])\nprint(sales[sales['stockout'] == 1])`,'11月5日被标记为缺货，销量0需要单独解释。',number('数据中明确标记的缺货日有几天？',1,'正确。由业务标记确认，不能只根据销量等于0判断。','查stockout列，不要把正常低销量当作缺货。'),['p09','p10']),
      lesson('baseline','先做一个简单预测','基础','会计算平均数；理解预测时只能用已有信息。','','计算第11天的三日均值预测。','找到第8—10天销量34、36、27，先手算平均值。',[
        '三日均值基线让后续模型有比较对象。复杂模型只有在同样条件下表现更好，才值得增加维护成本。',
        '预测第11天时不能使用第11天结束后才知道的实际销量。',
        '本例前三天均未缺货；窗口遇到缺货时，需事先规定如何处理，不能事后挑对自己有利的规则。'
      ],retail+`past = sales.iloc[7:10]\nforecast = past['sales'].mean()\nprint(round(forecast, 2))`,'预测32.33件；这是估计值，不要求天然为整数。',number('第11天的均值预测是多少件？保留两位小数。',32.33,'正确。(34＋36＋27)÷3＝32.33。','先用第8—10天，别把第11天实际销量放进去。'),['p01','p11']),
      lesson('features','预测前能知道什么','基础','分清目标列和输入列。','明天要降价促销。哪些信息现在就知道，哪些要等明天结束才知道？','选择预测时已知的价格和促销计划作为特征。','将“明天计划价格、明天是否促销、明天实际销量”分成输入和预测目标。',[
        '输入特征必须在预测时可获得。计划价格和促销安排可以用，未来实际销量不能用。',
        '业务记录要区分计划值与事后实际值；临时改变促销时，应更新预测并保留当时版本。',
        '这份小样本只能演示关联建模，不能用价格系数断言降价带来的因果效果。'
      ],retail+`feature_columns = ['price', 'promotion']\nX = sales[feature_columns]\ny = sales['sales']\nprint(X.head())\nprint(y.head())`,'输入有price、promotion两列，sales是预测目标。',number('本课模型使用几个输入特征？',2,'正确。价格与促销是两列输入。','sales是目标列，不算输入特征。'),['p09','m02']),
      lesson('regression','让模型学习价格与销量','进阶','完成基线和特征选择；补读线性回归。','加入价格和促销信息，预测会比三日均值更准吗？','用前10天的非缺货记录训练线性回归，预测后4天。','将第11—14天留作测试，先不要用它们拟合模型。',[
        '训练集用于拟合关系，测试集用于检查对后续日期的预测。训练时排除缺货日，因为其销量受到供给约束。',
        '本例先假设测试期的计划价格和促销安排已知。这里降价与促销同步出现，不能分开解释两个系数的独立作用。真实预测还要核对计划是否已知。',
        '只输出预测值还不能证明模型好，需要下一课与基线比较。'
      ],retail+`from sklearn.linear_model import LinearRegression\ntrain = sales.iloc[:10].query('stockout == 0')\ntest = sales.iloc[10:].copy()\nmodel = LinearRegression().fit(train[['price','promotion']], train['sales'])\ntest['prediction'] = model.predict(test[['price','promotion']])\nprint(test[['date','sales','prediction']])`,'得到第11—14天的4个预测；保留实际销量用于下一课评估。',number('测试集有多少天？',4,'正确。后4天没有参与训练。','14天中前10天划入训练期，测试期是后4天。'),['m02','m03','p08']),
      lesson('evaluate','误差到底差在哪里','进阶','会求绝对值和均值；理解测试集。','','计算基线和回归在同一测试期的MAE。','先手算第一天：真实28件，基线32.33件，绝对误差约4.33件。',[
        'MAE是每个预测绝对误差的平均值，单位仍是件。它不区分预测偏高和偏低。',
        '下面采用逐日更新的三日均值基线：预测某天前，只使用此前已观察到的销量。回归模型则保持前10天训练所得参数。',
        '这个短测试期不足以证明模型长期更好。预测时点和更新规则必须一起报告。'
      ],retail+`from sklearn.linear_model import LinearRegression\ntrain = sales.iloc[:10].query('stockout == 0')\ntest = sales.iloc[10:].copy()\nmodel = LinearRegression().fit(train[['price','promotion']], train['sales'])\ntest['regression'] = model.predict(test[['price','promotion']])\ntest['baseline'] = [sales.iloc[i-3:i]['sales'].mean() for i in range(10,14)]\nfor method in ['baseline','regression']:\n    print(method, (test[method]-test['sales']).abs().mean())\nprint(test[['date','sales','baseline','regression']])`,'两种方法各得到一个MAE；基线为3.25件。比较时必须使用相同的4天。',number('真实28件、预测32.33件，绝对误差约多少件？',4.33,'正确。取预测值与真实值差的绝对值。','绝对误差不保留负号，也不是百分比。'),['m04']),
      lesson('stock','预测怎样变成订货量','基础','能区分预测需求、现有库存和在途库存。','预计需要40件，仓库有12件，另有8件能按时到货。还要订多少？','在不考虑安全库存的明确假设下，计算补货量。','先从40件中减去现有12件，再减去按时到货的8件。',[
        '本课40件是明确给定的订货情境，不冒充上一课模型的实际输出。',
        '补货量＝max(0，预测需求−可用库存−按时到货的在途库存)。不能按时到货的在途库存不能抵扣这段需求。',
        '真实补货还要考虑交货周期、保质期、缺货成本和安全库存；单个点预测不能覆盖全部风险。'
      ],`forecast, stock, incoming = 40, 12, 8\norder = max(0, forecast-stock-incoming)\nprint(order)`,'在给定条件下需补20件。',number('需补多少件？',20,'正确。40−12−8＝20。','先扣除当前可用库存和能按时到货的在途库存。'),['p01']),
      lesson('week','一天能直接乘七吗','进阶','理解预测窗口；完成次日预测与补货演练。','','区分次日预测与七日预测，列出扩展需要的数据。','假设七天需求预测分别为30、32、34、30、36、40、38，先计算总需求。',[
        '这七个数是专门给定的练习预测，不是用14天样本可靠推断出的下一周结果。',
        '周末效应、促销日历和提前期需要更长历史来检查。多步预测在未来实际销量未知时，不能偷偷用真实值更新基线。',
        '七天总需求不等于一次订货量；到货安排、逐日库存和保质期仍可能限制订单。'
      ],`forecast = [30,32,34,30,36,40,38]\nprint(sum(forecast))\nprint('还需核对逐日库存、到货与保质期')`,'给定七天预测合计240件；尚不能直接得出一次订货量。',number('七天预测总需求是多少件？',240,'正确。总需求240件，订货量还要扣库存并考虑到货时点。','先把七天需求相加，不能只拿第一天乘7。'),['p11','m28']),
      lesson('report','把备货依据说清楚','进阶','完成基线、模型比较和订货情境。','','输出预测对照表，并说明库存建议的前提。','写清训练截止日期、测试区间、两种MAE、缺货处理和补货假设。',[
        '报告至少保留真实销量、两种预测、误差，不能只展示最成功的一天。',
        '14天教学样本只能练流程，不能证明规律稳定。补充更长历史后再做滚动验证。',
        '把“模型得出的值”与“给定的订货演练值”分开，避免把40件误写成模型预测。'
      ],retail+`sales[['date','sales','stockout']].to_csv('sales_observations.csv', index=False)\nprint('已导出观察表；把误差课生成的test表另存为forecast_comparison.csv')`,'形成观察表、预测比较表，以及标明假设的备货说明。',number('本次模型比较使用的测试期有几天？',4,'正确。不要用训练期误差代替这4天的预测误差。','回到训练与评估课，找到留出的最后4天。'),['p12','p13','m28'])
    ]},
    {id:'platform',name:'用户为何来又走？',topic:'用户转化与留存',icon:'🧭',field:'平台经济 · SQL / 分类 / 实验',outcome:'读懂转化与留存，再学习流失分类和A/B实验。',deliverable:'转化漏斗、留存表、分类评估和实验结论。',dataset:'users.csv',datasetNote:'20位教学访客，其中12位注册。行为特征与未来活跃标签用于小样本方法演示；A/B课另有明确给定的汇总数据。',legacy:['funnel','cohort','label','threshold','ab-result'],lessons:[
      lesson('funnel','人在哪一步停下了','基础','能理解人数、比例和不同用户。','20位访客里有12人注册、4人购买。分别在哪一步少了多少人？','统计访问、注册、购买人数，计算各阶段转化率。','打开users.csv，确认一行是一位访客，数出signup_day非空的行。',[
        '这份表有20位不同访客，12位注册，其中4位购买。真实事件表可能一人多行，要先按用户去重。',
        '注册率用注册人数除以访问人数；注册后购买率用购买人数除以注册人数。分母不同，不能直接混用。',
        '人数减少提示需要继续调查的步骤，不能单凭漏斗断言用户离开的原因。'
      ],users+`visitors = users['user_id'].nunique()\nsignups = signed['user_id'].nunique()\nbuyers = signed.loc[signed['bought'] == 1, 'user_id'].nunique()\nprint(visitors, signups, buyers)\nprint('注册率', signups/visitors, '注册后购买率', buyers/signups)`,'访问20人、注册12人、购买4人；注册率60%，注册后购买率约33.33%。',number('注册率是多少？填写百分数，不带%号。',60,'正确。12÷20＝60%。','分母是20位访客，不是12位注册用户。'),['p11','s03']),
      lesson('cohort','回来的人属于哪一批','基础','理解分母；能读注册日期。','平台今天很活跃，但昨天注册的人回来了吗？总活跃人数回答不了这个问题。','按注册日期分组，计算各批次次日留存。','先圈出11月1日注册的8位用户，再找其中return_next_day＝1的人。',[
        '同一天首次注册的用户构成一个队列。次日留存的分母固定为该队列的注册人数。',
        '11月1日8人注册，4人次日回来；11月2日4人注册，1人回来。',
        '两批规模很小，50%和25%的差异不能直接证明某次产品改动有效。'
      ],users+`cohorts = signed.groupby('signup_day').agg(users=('user_id','nunique'), returned=('return_next_day','sum'))\ncohorts['retention'] = cohorts['returned']/cohorts['users']\nprint(cohorts)`,'11月1日次日留存50%，11月2日25%。',number('11月1日队列的次日留存是多少？填写百分数。',50,'正确。4位返回用户除以该批8位注册用户。','只用11月1日注册的8人作分母。'),['p11','s03']),
      lesson('sql','把漏斗留存写成SQL','基础','会读SELECT与GROUP BY；理解队列。','','用SQLite复现两个队列的次日留存。','先导入users.csv，然后对照上一课的50%和25%。',[
        '过滤未注册访客，再按signup_day分组。当前表一人一行，才能直接SUM返回标记。',
        '乘以1.0避免整数除法。若来源是事件表，应先得到去重用户表，不能直接数事件次数。',
        'SQL和Pandas结果一致是核对方式之一；仍要确认两者使用了同一个观察口径。'
      ],`import sqlite3\nimport pandas as pd\nwith sqlite3.connect(':memory:') as conn:\n    pd.read_csv('users.csv').to_sql('users', conn, index=False)\n    print(pd.read_sql_query("""SELECT signup_day, COUNT(*) AS users,\n        SUM(return_next_day)*1.0/COUNT(*) AS retention\n        FROM users WHERE signup_day IS NOT NULL\n        GROUP BY signup_day ORDER BY signup_day""", conn))`,'两行结果，与上一课队列表一致。',number('结果应包含几个注册日期队列？',2,'正确。11月1日和11月2日各一行。','按signup_day分组，不是按每个用户分组。'),['s01','s03','d02']),
      lesson('label','先定义什么叫流失','进阶','了解分类目标与特征；区分过去和未来。','','用过去7天行为，预测接下来7天是否完全没有活跃。','将logins_last7、minutes_last7与active_next7分成输入和标签来源。',[
        '本课将未来7天无活跃定义为标签1，有活跃定义为0。这是练习口径，不代表所有产品都应这样定义。',
        '过去7天登录次数和停留分钟数是输入；active_next7只用于构造标签，不能放进输入。',
        '所有注册用户使用相同的特征截止点和未来观察窗口；还要确认未来7天已经完整观察。'
      ],users+`signed['churn'] = 1-signed['active_next7']\nX = signed[['logins_last7','minutes_last7']]\ny = signed['churn']\nprint(X.head())\nprint(y.head())`,'输入2列；churn＝1表示未来7天没有活跃。',number('未来7天没有活跃，标签应填几？',1,'正确。active_next7＝0，因此churn＝1。','标签等于1减去active_next7，不要把未来列放进输入。'),['m05','p08']),
      lesson('classify','做一次流失分类演练','进阶','理解标签、训练集和测试集；补读逻辑回归。','','用逻辑回归输出测试用户的流失分数。','前8位注册用户用于训练，后4位留作演示测试。',[
        '本例按用户保留独立测试记录，用Pipeline确保缩放只在训练集拟合。',
        '12位用户极少，仅用于理解数据流程。实际项目还需按时间留出未来样本、检查类别分布和概率校准。',
        '模型分数不是确定事实；用户也不会因为分数高就必然流失。'
      ],users+`from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\nX = signed[['logins_last7','minutes_last7']]\ny = 1-signed['active_next7']\nmodel = make_pipeline(StandardScaler(), LogisticRegression(random_state=42))\nmodel.fit(X.iloc[:8], y.iloc[:8])\nprint(model.predict_proba(X.iloc[8:])[:,1])\nprint('真实标签', y.iloc[8:].tolist())`,'得到4个测试用户分数，并与真实标签对照；不能据此声称具有可靠预测能力。',number('用于演示测试的用户有几位？',4,'正确。后4位没有参与拟合。','训练使用前8位注册用户，总计12位注册用户。'),['m05','m06','p08']),
      lesson('threshold','多提醒一个人值得吗','进阶','理解分类分数；知道误报和漏报。','提醒名额有限，降低风险阈值会多联系几个人？','比较阈值0.7和0.5下的触达人数。','分数0.2、0.6、0.8分别与两个阈值比较。',[
        '本课三个分数是独立的阈值演示，不冒充上一课模型的实际输出。',
        '阈值从0.7降到0.5，触达人数从1变成2。但不知道真实标签和干预收益时，无法判定降低阈值更好。',
        '精确率、召回率、触达成本和用户体验需要一起考虑；不能只追求找出更多人。'
      ],`scores = [0.2,0.6,0.8]\nfor threshold in [0.7,0.5]:\n    print(threshold, sum(score >= threshold for score in scores))`,'阈值0.7触达1人；阈值0.5触达2人。',number('阈值降至0.5后触达几人？',2,'正确。0.6和0.8达到阈值。','按大于或等于阈值判断。'),['m06']),
      lesson('ab-design','怎样知道提醒有用','进阶','能区分相关性与干预效果。','用户收到提醒后回来了。他本来会不会也回来？','明确分组单位、主要指标和观察周期。','先写下：按用户随机分组，两组各观察相同的7天。',[
        'A组保持原有体验，B组增加提醒。按用户固定分组，避免同一用户今天在A、明天在B。',
        '主要指标可选未来7天活跃率，同时观察退订或投诉。指标和结束规则应在看结果前确定。',
        '不能把“本来就愿意接受提醒的人”与其他人直接比较，那样分组可能有系统差异。'
      ],`import random\nids = list(range(200))\nrandom.Random(42).shuffle(ids)\ngroup_a, group_b = ids[:100], ids[100:]\nprint(len(group_a), len(group_b))\nprint('两组是否重叠', bool(set(group_a) & set(group_b)))`,'演示分成两组，每组100人，无重叠；这段分组代码不包含真实实验结果。',number('演示中每组有多少人？',100,'正确。200位不同用户分为两组。','先确认总用户数与组数；不要重复分配同一用户。'),['p05']),
      lesson('ab-result','涨了两点就算成功吗','进阶','理解随机分组与转化率。','注册页实验中，A组100人有10人购买，B组100人有12人购买。这个差异足以说明新版有效吗？','区分百分点、相对变化与统计不确定性。','先分别计算10÷100与12÷100，再比较差值。',[
        'A组转化率10%，B组12%，差2个百分点；相对提升为20%。两个表达不能混写。',
        '这是注册页购买实验的给定汇总结果，与上一课提醒实验的活跃指标不同，不能混成同一实验。',
        '小样本差异有较大不确定性。还需预设检验方法、样本量、观察周期并核查分流，不能仅凭12大于10宣布成功。'
      ],`a, b = 10/100, 12/100\nprint('百分点', (b-a)*100)\nprint('相对提升', (b-a)/a)\n# 这两项描述性计算不等于统计显著性检验。`,'差2个百分点，相对提升20%；不能仅据此认定长期效果。',number('转化率相差多少个百分点？',2,'正确。12%−10%＝2个百分点。','不要把相对提升20%填成百分点差。'),['p05','m04']),
      lesson('report','给产品一份可靠结论','进阶','完成漏斗、留存、分类与实验演练。','','分别陈述观察结果、预测限制和实验结论。','先写三个小标题：哪里减少、谁可能不活跃、干预是否有效。',[
        '漏斗和留存描述已经发生的行为；分类预测未来标签；随机实验用于评估干预效果。三者回答不同问题。',
        '列出各自数据来源：20位访客、12位注册用户，以及独立给定的实验汇总，不能混用分母。',
        '明确下一步是补数据、调整预测还是开展实验，不把小样本演示包装成已验证的商业结论。'
      ],users+`report = signed.groupby('signup_day').agg(users=('user_id','nunique'), returned=('return_next_day','sum'))\nreport['retention'] = report['returned']/report['users']\nreport.to_csv('cohort_retention.csv')\nprint(report)`,'导出队列留存表；报告分别交代描述、预测和因果验证的边界。',number('当前访客数据共有多少位不同访客？',20,'正确。注册用户12位是其中一个子集。','打开原始users.csv，统计不同user_id；别只看注册子表。'),['p11','m28'])
    ]}
  ];
})();
