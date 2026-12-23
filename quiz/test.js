// 驗算：不沿用題庫的公式，改用解聯立方程式、數值積分、二分法或位置差分。
const fs=require('fs'),vm=require('vm');const c=vm.createContext({console});
vm.runInContext(['figures.js','engine.js','bank/ch03-newton.js','bank/ch03-newton-2.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+';this.B=BANK;this.E=Engine',c);
const G=10,S={30:.5,37:.6,53:.8},C={37:.8,53:.6};
const solve=(A,b)=>{const n=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let j=i;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];for(let j=0;j<n;j++)if(j!==i){const k=A[j][i]/A[i][i];for(let q=i;q<=n;q++)A[j][q]-=k*A[i][q]}}return A.map((r,i)=>r[n]/r[i])};
const acc=f=>{let v=0;for(let i=0;i<1000;i++)v+=f*1e-3;return v};
const circ=(v,R)=>{const w=v/R,h=1e-4,p=t=>[R*Math.cos(w*t),R*Math.sin(w*t)],a=p(-h),b=p(0),d=p(h);return Math.hypot(...[0,1].map(i=>(a[i]-2*b[i]+d[i])/h/h))};
const bis=f=>{let a=0,b=1e5;for(let i=0;i<90;i++){const x=(a+b)/2;f(x)<0?a=x:b=x}return a};   // f 遞增
const slide=(v,a)=>{let x=0,h=1e-5;while(v>0){x+=v*h-a*h*h/2;v-=a*h}return x};
const memo={},M1=(k,f)=>memo[k]??=f();
const per=(m,k)=>M1('p'+m/k,()=>{let x=1,v=0,t=0,h=1e-5;while(x>0){v-=k/m*x*h;x+=v*h;t+=h}return 4*t});
const K={
 A4:v=>acc((v.F-v.f)/v.m),A5:v=>v.m*v.a+v.m*G,A6:v=>v.m*Math.abs(-v.v/(v.t3-v.t2)),A7:v=>v.F/v.a,A8:v=>solve([[v.a,1],[0,1]],[v.F,v.f])[0],
 A15:v=>v.F/v.a,A17:v=>{let u=0;for(let i=0;i<v.t1*1000;i++)u+=v.F1/v.m*1e-3;for(let i=0;i<v.t2*1000;i++)u-=v.F2/v.m*1e-3;return u},A18:v=>{const d=[acc(v.x/v.m),acc(v.y/v.m)];return Math.hypot(...d)},
 B1:v=>{if(v.F>v.us*v.m*G)throw 1;return v.F},B2:v=>acc((v.F-v.uk*v.m*G)/v.m),B3:v=>{const N=v.m*G-v.F*S[v.th];if(N<=0)throw 1;return N},
 B5:v=>{const [N,a]=solve([[1,0],[v.u,v.m]],[v.m*G*C[v.th],v.m*G*S[v.th]]);if(a<=0)throw 1;return a},B6:v=>solve([[1,0],[-v.u,v.m]],[v.m*G*C[v.th],v.m*G*S[v.th]])[1],B7:v=>v.f/(v.m*G),
 B13:v=>Math.tan(Math.atan2(v.h,v.b)),B14:v=>bis(F=>v.u*F-v.m*G),B15:v=>bis(a=>v.m*a-v.u*v.m*G),B16:v=>{const f=v.m*G*.6;if(f>v.u*v.m*G*.8)throw 1;return f},B17:v=>M1('s'+v.v+v.u,()=>slide(v.v,v.u*G)),
 C1:v=>solve([[v.m1,1],[v.m2,-1]],[v.F,0])[1],C2:v=>solve([[v.m[0],-1,0],[v.m[1],1,-1],[v.m[2],0,1]],[0,0,v.F])[1+v.k],
 C3:v=>Math.abs(solve([[v.p,-1],[v.q,1]],[-v.p*G,v.q*G])[0]),C4:v=>solve([[v.p,-1],[v.q,1]],[-v.p*G,v.q*G])[1],C5:v=>solve([[v.M,-1],[v.m,1]],[0,v.m*G])[1],C6:v=>(v.w+v.p)/2,
 C13:v=>bis(F=>v.m*(F/(v.M+v.m))-v.u*v.m*G),C14:v=>Math.abs(solve([[v.M,-1],[v.m,1]],[-v.M*G*S[v.th],v.m*G])[0]),C16:v=>{const [T,N]=solve([[1,1],[1,-1]],[v.m*G,v.M*G]);if(N<=0)throw 1;return T},
 D1:v=>v.F/(v.L-v.L0),D2:v=>bis(x=>(v.par?2*v.k*x:v.k*x/2)-v.w),D9:v=>bis(k=>-(40*v.m/k)+v.T2),D10:v=>1/((1/v.k)/v.seg),D11:v=>bis(x=>v.k*x-v.m*G-v.m*v.a),
 D12:v=>M1('d'+v.m+v.k+v.A,()=>{let x=v.A,u=0,h=1e-5;while(x>0){u-=v.k/v.m*x*h;x+=u*h}return -u}),
 E2:v=>v.m*circ(v.v,v.R),E3:v=>bis(x=>x*x/v.R-v.u*G),E4:v=>{const [T,a]=solve([[C[v.th],0],[S[v.th],-v.m]],[v.m*G,0]);return v.k?a:T},
 E5:v=>{const T=v.m*circ(v.v,v.R)+(v.top?-1:1)*v.m*G;if(T<=0)throw 1;return T},E13:v=>v.m*circ(2*Math.sqrt(10)*v.R/v.T,v.R)/G*1000,
 E14:v=>{const N=v.th===37?1/.8:1/.6;return bis(x=>x*x/v.R-N*G*S[v.th])},E15:v=>{const N=v.m*G-v.m*circ(v.v,v.R);if(N<=0)throw 1;return N},E16:v=>bis(x=>x*x/v.R-G),E17:v=>bis(x=>v.u*x*x/v.R-G)};
const Kc={n:v=>v.m*(G+v.a),area:v=>{let x=0;for(let i=0;i<v.t3*1000;i++){const t=(i+.5)/1000;x+=1e-3*(t<v.t1?v.v*t/v.t1:t<v.t2?v.v:v.v*(v.t3-t)/(v.t3-v.t2))}return x},mul:v=>v.a*v.b,stop:v=>v.v*v.t+M1('s'+v.v+v.u,()=>slide(v.v,v.u*G)),diff:v=>Math.abs(v.a-v.b),
 k:v=>bis(k=>-(40*v.m/k)+v.T**2),mass:v=>bis(m=>Math.sqrt((m+v.mc)/v.mc)*v.T0-v.T),crit:v=>bis(x=>x*x/v.R-G),top:v=>{const N=v.m*circ(v.v,v.R)-v.m*G;if(N<=0)throw 1;return N}};
let bad=0,tot=0,parts=0;const uniq={},kinds={};
for(const it of c.B[0].items){const u=new Set();let mt=0,stop=false;
 for(let s=1;s<=1000&&!stop;s++)for(const af of [false,true]){tot++;const qs=c.E.make(it,s*104729,af);mt=Math.max(mt,qs[0].tries);if(s===1&&!af){parts+=qs.length;qs.forEach(q=>kinds[q.kind]=(kinds[q.kind]||0)+1)}
  if(!af)u.add(qs.map(q=>q.stem+q.q+q.fig+(q.kind==='multi'?q.opts.map(o=>o.t).sort():q.kind==='order'?q.opts.map(o=>o.t).sort():'')).join());
  for(const q of qs){const E=m=>{bad++;stop=true;console.log(m,it.id,q.part,JSON.stringify(q.v),q.ans,q.opts?.map(o=>o.t.slice(0,40)))};
   const txt=q.stem+q.q+q.fig+q.why.join()+(q.opts||[]).map(o=>o.t+(o.why??'')).join()+(q.miss||[]).join();
   if(/NaN|undefined|Infinity|null|\[object/.test(txt)){E('格式');break}
   if(q.opts&&new Set(q.opts.map(o=>o.t)).size!==q.opts.length){E('重複選項');break}
   if(['one','pic','step'].includes(q.kind)&&(q.opts.length!==4||q.opts.filter(o=>o.ok).length!==1||q.opts.some(o=>!o.ok&&!o.why))){E('選項');break}
   if(q.kind==='multi'&&(q.opts.length!==5||!q.opts.some(o=>o.ok))){E('多選');break}
   if(q.ans!==undefined){const f=q.v?.c?Kc[q.v.c]:K[it.id];if(!f){E('缺驗算');break}
    const e=f(q.v);if(Math.abs(e-q.ans)>2e-3*Math.max(1,e)){E('答案 '+e);break}
    if(q.opts){const sh=parseFloat(q.opts.find(o=>o.ok).t);if(Math.abs(e-sh)>.006+2e-3*e){E('顯示');break}}
    if(q.kind==='fill'){if(!c.E.judge(q,String(+q.ans.toFixed(2))).ok){E('填充');break}if(q.miss.some(m=>c.E.judge(q,String(m[0])).ok)){E('迷思值被判對');break}}}
   if(it.id==='D7'&&s<8){const P=q.opts.map(o=>{const[,m,k]=o.t.match(/m＝(\S+) kg、k＝(\S+) N/);return per(+m,+k)}),r=c.E.rank(q);if(r.some((x,i)=>i&&P[r[i-1]]<=P[x])){E('排序');break}}
   if(q.kind==='order'){const r=c.E.rank(q);if(!c.E.judge(q,r).ok||c.E.judge(q,[...r].reverse()).ok){E('排序評分');break}}
   if(it.id==='D5'){const o=parseFloat(q.opts.find(o=>o.ok).t),w=2*Math.PI/q.v.t,d=(Math.sin(w*(o+1e-5))-Math.sin(w*(o-1e-5)))/2e-5/w;if(Math.abs(d-q.v.dir)>1e-3){E('D5');break}}
   if(it.id==='C15'){const [k,a1,a2]=[q.v.b*G,(q.v.a*G+q.v.b*G)/q.v.a,(q.v.b*G-q.v.b*G)/q.v.b];const t=q.opts.find(o=>o.ok).t;if(Math.abs(parseFloat(t.slice(2))-a1)>.006||a2!==0){E('C15');break}}
  }}
 uniq[it.id]=u.size;if(mt>25)console.log('重抽多',it.id,mt)}
const ty={};c.B[0].items.forEach(i=>ty[i.type]=(ty[i.type]||0)+1);
console.log(c.B[0].items.length,'題型',parts,'小題',tot,'次產生，錯誤',bad,ty,kinds);console.log(JSON.stringify(uniq));
