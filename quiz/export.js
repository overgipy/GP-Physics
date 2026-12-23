// 匯出審題稿：全部題型各一例，圖改為文字描述
const fs=require('fs'),vm=require('vm');const c=vm.createContext({});
vm.runInContext(['figures.js','engine.js','bank/ch03-newton.js','bank/ch03-newton-2.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+';this.B=BANK;this.E=Engine;this.K=KIND',c);
const ch=c.B[0],LV={1:'基礎',2:'進階'};
const tb=s=>s.replace(/<table>.*?<\/table>/g,t=>'\n\n'+[...t.matchAll(/<tr>(.*?)<\/tr>/g)].map((m,i)=>{const x=[...m[1].matchAll(/<t[hd]>(.*?)<\/t[hd]>/g)].map(y=>y[1]);return `| ${x.join(' | ')} |`+(i?'':'\n|'+x.map(()=>' --- |').join(''))}).join('\n')+'\n\n').replace(/<\/?b>/g,'**');
const alt=s=>s.match(/aria-label="([^"]*)/)?.[1];
let o=`# 李捷物理題庫 審題稿：${ch.book}〈${ch.title}〉

## 給審題 AI 的指示

你是台灣高中物理科的審題老師，熟悉 108 課綱選修物理與學測、分科測驗。以下共 ${ch.items.length} 種題型，各附一個例題，數字由程式隨機產生。重力加速度一律取 10 m/s²，圖以文字描述。請先自行解題，再與標示的正解比對，逐題檢查：

1. 正解是否正確；單選題是否只有一個正確選項；多選題與受力圖的每個選項判斷是否正確。
2. 題幹條件是否充足、有無歧義，數值是否合理。
3. 每個錯誤選項（或常見錯誤答案）的說明是否正確。
4. 「找錯誤」題：標示的步驟是否確實是最早出錯的一步。
5. 原理與推理是否正確、完整，用語是否符合台灣高中課本，難度是否恰當。

請只列出需要修改的題型，沒有問題的列在最後一行。不確定的請註明「不確定」，不要硬找問題。每題依下列格式回覆：

題號 題型名稱：待修改。問題：……。建議改成：……
`,sec='';
for(const it of ch.items){if(it.sec!==sec){sec=it.sec;o+=`\n## ${sec}\n`}
 const qs=c.E.make(it,20261223);o+=`\n### ${it.id} ${it.name}（${it.type}・${LV[it.lv]}）\n`;
 if(qs[0].stem)o+=`\n**題幹**　${tb(qs[0].stem)}\n`+(qs[0].fig?`\n（圖：${alt(qs[0].fig)}）\n`:'');
 for(const q of qs){let f=q.stem?'':alt(q.fig);
  if(it.id==='C2')f=`由左到右三個木塊為 ${q.v.m.join(' kg、')} kg，左邊兩塊之間的繩張力為 T₁，右邊兩塊之間為 T₂，拉力作用在最右側木塊`;
  if(it.id==='E1')f='小球在圓的最右側，逆時針運動。甲：圖中向上（切線）；乙：向右（沿半徑向外）；丙：右上方 45°；丁：向下（切線）';
  o+=`\n${q.part?`**第 ${q.part} 小題**　`:''}【${c.K[q.kind]}】${tb(q.q)}\n`+(f?`\n（圖：${f}）\n`:'')+'\n';
  if(q.kind==='fill')o+=`正解：${+q.ans.toFixed(2)} ${q.u}\n\n`+q.miss.map(m=>`- 常見錯誤 ${+m[0].toFixed(2)}：${m[1]}`).join('\n')+'\n';
  else if(q.kind==='order')o+=q.opts.map((x,i)=>`- ${'ABCD'[i]}. ${x.t}`).join('\n')+`\n\n正解順序：${c.E.rank(q).map(i=>'ABCD'[i]).join('→')}\n`;
  else o+=q.opts.map((x,i)=>`- ${q.kind==='step'?'步驟 '+(i+1):'ABCDE'[i]}. ${q.kind==='pic'?'（圖形：'+alt(x.t)+'）':x.t.replace(/<\/?b>/g,'**').trim()}${x.ok?'　【正解】':''}${x.why?'　說明：'+x.why:''}`).join('\n')+'\n';
  o+=`\n原理：${q.why[0]}\n\n推理：${q.why[1]}\n`}}
fs.writeFileSync(process.argv[2]||'審題稿.md',o);console.log(o.length,/undefined|NaN|<\w|null/.test(o));
