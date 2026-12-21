// محرّك RGB2CMYK (منقول كما هو من تطبيق RGB2CMYK) + بطاقة الطباعة لمسؤول الماكينة
import { sb, S, esc } from './core.js';
var Engine = (function(){
  var D50=[0.9642,1,0.8249];
  var PAPERS={
    coated:{name:'ورق كوشيه (Papier couché)',tac:300,n:2.0,lab:{W:[95,0,-2],C:[55,-37,-50],M:[48,74,-3],Y:[89,-5,93],CM:[24,22,-46],CY:[50,-65,27],MY:[47,68,48],CMY:[23,0,0],K:[16,0,0]}},
    gris:{name:'كرتون ظهر رمادي (Blanc gris)',tac:300,n:2.15,lab:{W:[92,0,0],C:[55,-37,-50],M:[48,74,-3],Y:[89,-5,93],CM:[24,22,-46],CY:[50,-65,27],MY:[47,68,48],CMY:[23,0,0],K:[18,0,0]}},
    bois:{name:'كرتون ظهر خشبي (Blanc bois)',tac:300,n:2.05,lab:{W:[93,0,1],C:[55,-37,-50],M:[48,74,-3],Y:[89,-5,93],CM:[24,22,-46],CY:[50,-65,27],MY:[47,68,48],CMY:[23,0,0],K:[16,0,0]}},
    auto:{name:'أوتوكولون (Autocollant)',tac:280,n:2.1,lab:{W:[94,0,-3],C:[55,-37,-50],M:[48,74,-3],Y:[89,-5,93],CM:[24,22,-46],CY:[50,-65,27],MY:[47,68,48],CMY:[23,0,0],K:[18,0,0]}},
    extra:{name:'إكسترا بلون (Offset extra blanc)',tac:280,n:2.45,lab:{W:[94,2,-8],C:[60,-26,-44],M:[56,61,-2],Y:[89,-4,78],CM:[39,10,-36],CY:[55,-41,9],MY:[54,55,26],CMY:[36,0,0],K:[31,1,1]}}
  };
  var GCR={light:{s:.45,p:1.5},medium:{s:.2,p:1.2},heavy:{s:0,p:1}};
  function lab2xyz(L){var fy=(L[0]+16)/116,fx=fy+L[1]/500,fz=fy-L[2]/200;function f(t){return t>6/29?t*t*t:3*(6/29)*(6/29)*(t-4/29);}return[D50[0]*f(fx),D50[1]*f(fy),D50[2]*f(fz)];}
  function xyz2lab(X){function f(t){return t>0.008856?Math.cbrt(t):7.787*t+16/116;}var fx=f(X[0]/D50[0]),fy=f(X[1]/D50[1]),fz=f(X[2]/D50[2]);return[116*fy-16,500*(fx-fy),200*(fy-fz)];}
  function s2l(v){v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);}
  function l2s(v){v=v<=0?0:v>=1?1:v;return 255*(v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055);}
  function rgb2xyz(r,g,b){var R=s2l(r),G=s2l(g),B=s2l(b);return[0.4360747*R+0.3850649*G+0.1430804*B,0.2225045*R+0.7168786*G+0.0606169*B,0.0139322*R+0.0971045*G+0.7141733*B];}
  function xyz2rgb(X){return[l2s(3.1338561*X[0]-1.6168667*X[1]-0.4906146*X[2]),l2s(-0.9787684*X[0]+1.9161415*X[1]+0.0334540*X[2]),l2s(0.0719453*X[0]-0.2289914*X[1]+1.4052427*X[2])];}
  function cl(v){return v<0?0:v>1?1:v;}

  function Model(paperKey,gcrKey,tac){
    var P=PAPERS[paperKey],n=P.n,keys=['W','C','M','CM','Y','CY','MY','CMY'];
    var W=lab2xyz(P.lab.W),Kx=lab2xyz(P.lab.K),prim=[];
    for(var kb=0;kb<2;kb++)for(var i=0;i<8;i++){var X=lab2xyz(P.lab[keys[i]]);if(kb){X=[X[0]*Kx[0]/W[0],X[1]*Kx[1]/W[1],X[2]*Kx[2]/W[2]];}prim.push([Math.pow(X[0],1/n),Math.pow(X[1],1/n),Math.pow(X[2],1/n)]);}
    function fwd(c,m,y,k){var x=0,yy=0,z=0;for(var i=0;i<16;i++){var w=((i&1)?c:1-c)*((i&2)?m:1-m)*((i&4)?y:1-y)*((i&8)?k:1-k);if(w===0)continue;var p=prim[i];x+=w*p[0];yy+=w*p[1];z+=w*p[2];}return[Math.pow(x,n),Math.pow(yy,n),Math.pow(z,n)];}
    var T=tac/100,cmyMax=Math.min(1,Math.max(0,(T-1)/3));
    var B=fwd(cmyMax,cmyMax,cmyMax,1);
    function target(r,g,b){var X=rgb2xyz(r,g,b);return xyz2lab([B[0]+X[0]/D50[0]*(W[0]-B[0]),B[1]+X[1]/D50[1]*(W[1]-B[1]),B[2]+X[2]/D50[2]*(W[2]-B[2])]);}
    function err(x,k,t){var L=xyz2lab(fwd(x[0],x[1],x[2],k));return[L[0]-t[0],L[1]-t[1],L[2]-t[2]];}
    function solve(t,k,x){
      x=x.slice();var r=err(x,k,t),e=Math.hypot(r[0],r[1],r[2]),lam=0.01;
      for(var it=0;it<30&&e>0.2;it++){
        var J=[[0,0,0],[0,0,0],[0,0,0]];
        for(var j=0;j<3;j++){var h=x[j]>0.99?-1e-3:1e-3,xx=x.slice();xx[j]+=h;var r2=err(xx,k,t);for(var q=0;q<3;q++)J[q][j]=(r2[q]-r[q])/h;}
        var A=[[0,0,0],[0,0,0],[0,0,0]],g=[0,0,0];
        for(var a=0;a<3;a++){for(var b=0;b<3;b++){var s=0;for(var q2=0;q2<3;q2++)s+=J[q2][a]*J[q2][b];A[a][b]=s;}var sg=0;for(var q3=0;q3<3;q3++)sg+=J[q3][a]*r[q3];g[a]=-sg;}
        for(var d=0;d<3;d++)A[d][d]*=1+lam;
        var dl=solve3(A,g);if(!dl)break;
        var nx=[cl(x[0]+dl[0]),cl(x[1]+dl[1]),cl(x[2]+dl[2])],nr=err(nx,k,t),ne=Math.hypot(nr[0],nr[1],nr[2]);
        if(ne<e){x=nx;r=nr;lam=Math.max(1e-4,lam/3);if(e-ne<0.01){e=ne;break;}e=ne;}else{lam*=4;if(lam>1e3)break;}
      }
      return{x:x,e:e};
    }
    function solve3(A,b){var det=A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1])-A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0])+A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0]);if(Math.abs(det)<1e-12)return null;
      function rep(c){var M=A.map(function(r){return r.slice();});for(var i=0;i<3;i++)M[i][c]=b[i];return M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);}
      return[rep(0)/det,rep(1)/det,rep(2)/det];}
    var G=GCR[gcrKey];
    function kOf(r,g,b){var v=1-Math.max(r,g,b)/255;return v<=G.s?0:Math.pow((v-G.s)/(1-G.s),G.p);}
    function proof(c,m,y,k){return xyz2rgb(fwd(c,m,y,k));}
    function convert(r,g,b){
      var t=target(r,g,b),k=kOf(r,g,b),d=1-k||1;
      var x0=[cl((1-r/255-k)/d),cl((1-g/255-k)/d),cl((1-b/255-k)/d)];
      var s=solve(t,k,x0),c=s.x[0],m=s.x[1],y=s.x[2],raw=c+m+y+k;
      if(raw>T&&c+m+y>0){var f=Math.max(0,T-k)/(c+m+y);c*=f;m*=f;y*=f;}
      var pr=proof(c,m,y,k);
      return[c,m,y,k,raw,s.e,pr[0],pr[1],pr[2]];
    }
    // K-only for neutral pixels
    var kLut=new Float32Array(256),kPr=new Uint8Array(256);
    for(var v=0;v<256;v++){var tL=target(v,v,v)[0],lo=0,hi=1;for(var it=0;it<24;it++){var mid=(lo+hi)/2;if(xyz2lab(fwd(0,0,0,mid))[0]>tL)lo=mid;else hi=mid;}var kk=v>=253?0:(lo+hi)/2;kLut[v]=kk;kPr[v]=Math.round(xyz2rgb(fwd(0,0,0,kk))[1]);}
    return{convert:convert,kLut:kLut,kPr:kPr,tac:tac,paper:P,fwd:fwd,proof:proof};
  }

  var N=21,STR=9;
  function buildLut(model){
    var L=new Float32Array(N*N*N*STR),i=0;
    for(var b=0;b<N;b++)for(var g=0;g<N;g++)for(var r=0;r<N;r++){var o=model.convert(r*255/(N-1),g*255/(N-1),b*255/(N-1));for(var q=0;q<STR;q++)L[i++]=o[q];}
    return L;
  }
  // returns {cmyk:Uint8Array(4/px,0-255=0-100%), raw:Uint16Array(%), de:Uint8Array, proof:Uint8ClampedArray RGBA}
  function run(model,lut,src,w,h,grayK,wantExtras){
    var n=w*h,cmyk=new Uint8Array(n*4),raw=wantExtras?new Uint16Array(n):null,de=wantExtras?new Uint8Array(n):null,pf=wantExtras?new Uint8ClampedArray(n*4):null;
    var S=(N-1)/255,NN=N*N,out=new Float32Array(STR),kLut=model.kLut,kPr=model.kPr;
    for(var p=0;p<n;p++){
      var a=src[p*4+3]/255,r=src[p*4]*a+255*(1-a),g=src[p*4+1]*a+255*(1-a),b=src[p*4+2]*a+255*(1-a);
      var mx=Math.max(r,g,b),mn=Math.min(r,g,b),j=p*4;
      if(grayK&&mx-mn<=4){var v=Math.round((r+g+b)/3),kk=kLut[v];cmyk[j]=cmyk[j+1]=cmyk[j+2]=0;cmyk[j+3]=Math.round(kk*255);
        if(wantExtras){raw[p]=Math.round(kk*100);de[p]=0;pf[j]=pf[j+1]=pf[j+2]=kPr[v];pf[j+3]=255;}continue;}
      var fr=r*S,fg=g*S,fb=b*S,ir=Math.min(N-2,fr|0),ig=Math.min(N-2,fg|0),ib=Math.min(N-2,fb|0),tr=fr-ir,tg=fg-ig,tb=fb-ib;
      var i000=((ib*N+ig)*N+ir)*STR,dr=STR,dg=N*STR,db=NN*STR;
      var w000=(1-tr)*(1-tg)*(1-tb),w100=tr*(1-tg)*(1-tb),w010=(1-tr)*tg*(1-tb),w110=tr*tg*(1-tb),w001=(1-tr)*(1-tg)*tb,w101=tr*(1-tg)*tb,w011=(1-tr)*tg*tb,w111=tr*tg*tb;
      var L=lut;
      for(var q=0;q<STR;q++){var o=i000+q;out[q]=w000*L[o]+w100*L[o+dr]+w010*L[o+dg]+w110*L[o+dr+dg]+w001*L[o+db]+w101*L[o+dr+db]+w011*L[o+dg+db]+w111*L[o+dr+dg+db];}
      cmyk[j]=Math.round(out[0]*255);cmyk[j+1]=Math.round(out[1]*255);cmyk[j+2]=Math.round(out[2]*255);cmyk[j+3]=Math.round(out[3]*255);
      if(wantExtras){raw[p]=Math.round(out[4]*100);de[p]=Math.min(255,Math.round(out[5]));pf[j]=out[6];pf[j+1]=out[7];pf[j+2]=out[8];pf[j+3]=255;}
    }
    return{cmyk:cmyk,raw:raw,de:de,proof:pf};
  }
  function tiff(cmyk,w,h,dpi){
    var nT=14,ifd=8,bps=ifd+2+nT*12+4,xr=bps+8,yr=xr+8,dat=yr+8;
    var buf=new ArrayBuffer(dat+cmyk.length),dv=new DataView(buf),p=ifd;
    dv.setUint16(0,0x4949,true);dv.setUint16(2,42,true);dv.setUint32(4,ifd,true);dv.setUint16(p,nT,true);p+=2;
    function tag(id,type,count,val){dv.setUint16(p,id,true);dv.setUint16(p+2,type,true);dv.setUint32(p+4,count,true);if(type===3&&count===1)dv.setUint16(p+8,val,true);else dv.setUint32(p+8,val,true);p+=12;}
    tag(256,4,1,w);tag(257,4,1,h);tag(258,3,4,bps);tag(259,3,1,1);tag(262,3,1,5);tag(273,4,1,dat);tag(277,3,1,4);tag(278,4,1,h);tag(279,4,1,cmyk.length);tag(282,5,1,xr);tag(283,5,1,yr);tag(284,3,1,1);tag(296,3,1,2);tag(332,3,1,1);
    dv.setUint32(p,0,true);
    for(var i=0;i<4;i++)dv.setUint16(bps+i*2,8,true);
    dv.setUint32(xr,Math.round(dpi),true);dv.setUint32(xr+4,1,true);dv.setUint32(yr,Math.round(dpi),true);dv.setUint32(yr+4,1,true);
    new Uint8Array(buf,dat).set(cmyk);
    return buf;
  }
  // composite of selected inks (mask: [c,m,y,k] booleans) -> RGBA
  function compose(model,cmyk,n,mask,out){
    var cache={};
    for(var p=0;p<n;p++){var j=p*4,c=mask[0]?cmyk[j]:0,m=mask[1]?cmyk[j+1]:0,y=mask[2]?cmyk[j+2]:0,k=mask[3]?cmyk[j+3]:0;
      var key=((c>>2)<<18)|((m>>2)<<12)|((y>>2)<<6)|(k>>2),v=cache[key];
      if(v===undefined){var r=xyz2rgb(model.fwd(c/255,m/255,y/255,k/255));v=cache[key]=(Math.round(r[0])<<16)|(Math.round(r[1])<<8)|Math.round(r[2]);}
      out[j]=v>>16;out[j+1]=(v>>8)&255;out[j+2]=v&255;out[j+3]=255;}
  }
  return{Model:Model,buildLut:buildLut,run:run,tiff:tiff,compose:compose,PAPERS:PAPERS};
})();
const RECIPES = {"coated": {"prof": "Coated FOGRA39", "tvi": "13–16%", "den": [1.45, 1.4, 1.05, 1.8], "lpi": "150–175", "rich": "C40 M30 Y30 K100", "powder": "ناعمة 15–20 ميكرون، قليلة", "water": "pH 4.8–5.3، ماء قليل", "tip": "اللامع يجف ببطء: لا تقلبه قبل أن يجف. المطفي يُخدش بسهولة، فزد البودرة قليلاً.", "tac": 300, "gcr": "medium"}, "gris": {"prof": "Coated FOGRA39", "tvi": "15–18%", "den": [1.4, 1.35, 1.0, 1.7], "lpi": "150", "rich": "C40 M30 Y30 K100", "powder": "خشنة 30–40 ميكرون، متوسطة", "water": "pH 4.8–5.3، ماء متوسط", "tip": "اضبط سماكة الكرتون في الماكينة بدقة. تجنّب الدرجات الفاتحة جداً تحت 5%. لا يُطبع على الظهر الرمادي.", "tac": 300, "gcr": "medium"}, "bois": {"prof": "Coated FOGRA39", "tvi": "14–17%", "den": [1.45, 1.4, 1.05, 1.75], "lpi": "150–175", "rich": "C40 M30 Y30 K100", "powder": "خشنة 30–40 ميكرون", "water": "pH 4.8–5.3", "tip": "سطحه قريب من الكوشيه. الورنيش بعد الطباعة يحمي اللون عند الطي والقص.", "tac": 300, "gcr": "medium"}, "auto": {"prof": "Coated FOGRA39", "tvi": "14–17%", "den": [1.4, 1.35, 1.0, 1.7], "lpi": "150", "rich": "C40 M30 Y30 K100", "powder": "ناعمة وقليلة، ورصّات صغيرة", "water": "أقل ما يمكن", "tip": "أحبار تجف بالأكسدة. اترك الورق 24 ساعة في المطبعة قبل الطباعة. اترك 2 مم بين التصميم وخط القص.", "tac": 280, "gcr": "heavy"}, "extra": {"prof": "PSO Uncoated v3 (FOGRA52)", "tvi": "18–22%", "den": [1.1, 1.05, 1.0, 1.35], "lpi": "133–150", "rich": "C30 M20 Y20 K100", "powder": "قليلة أو بدون", "water": "ماء أكثر قليلاً من الكوشيه", "tip": "الألوان أهدأ بطبيعتها. لا ترفع الحبر لتعويضها، فهذا يسبب التبقيع والتسرّب إلى الظهر.", "tac": 280, "gcr": "heavy"}};

const INKS = [{ k: 'C', n: 'سيان', col: '#00a6e8' }, { k: 'M', n: 'ماجنتا', col: '#ec008c' }, { k: 'Y', n: 'أصفر', col: '#ffe100' }, { k: 'K', n: 'أسود', col: '#222' }];
const PAPER_NAMES = { coated: 'كوشيه', gris: 'كرتون رمادي', bois: 'كرتون خشبي', auto: 'أوتوكولون', extra: 'إكسترا بلون' };
const GCRP = { coated: 'medium', gris: 'medium', bois: 'medium', auto: 'heavy', extra: 'heavy' };
const TACP = { coated: 300, gris: 300, bois: 300, auto: 280, extra: 280 };
const KEYS = 20, MAXP = 900;
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';

function guessPaper(txt) {
  const s = String(txt || '').toLowerCase();
  if (/auto|أوتو|اوتو|لاصق|adh/.test(s)) return 'auto';
  if (/extra|إكسترا|اكسترا/.test(s)) return 'extra';
  if (/رمادي|gris/.test(s)) return 'gris';
  if (/خشب|bois/.test(s)) return 'bois';
  return 'coated';
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); }); }
let pdfLoading = null;
const pdfLib = () => pdfLoading || (pdfLoading = (async () => { await loadScript(PDFJS + 'pdf.worker.min.js'); await loadScript(PDFJS + 'pdf.min.js'); return window.pdfjsLib; })().catch(e => { pdfLoading = null; throw e; }));
const dataToBytes = url => { const b = atob(url.split(',')[1] || ''), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

// بطاقة الطباعة: ملف الطلبية + معلومات الورق + مفاتيح الحبر (بلا اسم زبون ولا أسعار)
export async function openCard(item, files, papers) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:#f4f6fa;z-index:90;overflow:auto;padding:12px 12px 90px';
  ov.dir = 'rtl';
  const close = () => ov.remove();
  const need = Number(item.pieces_per_sheet) > 0 ? Math.ceil(Number(item.quantity) / Number(item.pieces_per_sheet)) : (Number(item.sheets_count) || 0);
  const stock = papers.find(p => p.id === item.paper_item_id);
  const kv = (k, v) => (v || v === 0 ? `<div class="row" style="padding:6px 0"><span>${k}</span><b>${esc(v)}</b></div>` : '');
  const sheet = item.sheet_w_cm && item.sheet_l_cm ? `${Number(item.sheet_w_cm)}×${Number(item.sheet_l_cm)} سم` : '';
  const piece = item.piece_w_cm && item.piece_l_cm ? `${Number(item.piece_w_cm)}×${Number(item.piece_l_cm)} سم` : '';
  const stockLine = stock ? `${stock.sheets_on_hand} ورقة ${need && Number(stock.sheets_on_hand) < need ? '⚠ لا يكفي' : '✔ يكفي'}` : '';
  let paperKey = guessPaper(item.paper), cur = null, srcCanvas = null, model = null, lut = null, res = null, small = null, pdfDoc = null;
  const mask = [1, 1, 1, 1];
  ov.innerHTML = `<div style="max-width:760px;margin:0 auto;display:grid;gap:12px">
  <div style="display:flex;gap:10px;align-items:center"><button class="btn out" id="rb" style="min-height:48px">← رجوع</button><b style="font-size:19px">🎨 RGB2CMYK · ${esc(item.product_name)}</b></div>
  <div class="card" style="box-shadow:none"><b>📄 معلومات الورق</b>
    ${kv('الورق', item.paper)}${kv('الوزن', item.grammage)}${kv('الكمية', item.quantity)}${kv('الورقة الكبيرة', sheet)}${kv('القطعة', piece)}${kv('قطع في الورقة', item.pieces_per_sheet)}${kv('أوراق لازمة', need || '')}${kv('المخزون', stockLine)}${kv('ملاحظات', item.finishing_notes)}</div>
  <div class="card" style="box-shadow:none"><div id="ftabs" style="display:flex;flex-wrap:wrap;gap:8px"></div>
    <label style="display:block;margin-top:8px" id="pgbar" hidden><small>صفحة PDF</small><select id="pg"></select></label>
    <div style="position:relative;margin-top:10px;background:#fff;border-radius:12px;overflow:hidden;text-align:center"><canvas id="cv" style="max-width:100%;max-height:60vh"></canvas><div id="busy" style="position:absolute;inset:0;background:rgba(255,255,255,.7);display:grid;place-items:center;font-weight:700">جارٍ القراءة…</div></div>
    <div id="inks" style="display:flex;gap:8px;margin-top:10px;justify-content:center"></div>
    <div id="readout" class="muted" style="margin-top:8px;text-align:center">المس أي نقطة في الصورة لترى نسب الحبر فيها</div></div>
  <div class="card" style="box-shadow:none"><b>🧾 نوع الورق للحساب</b><div id="pp" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div><div id="recipe" style="margin-top:10px;font-size:14px"></div></div>
  <div class="card" style="box-shadow:none"><b>🎚 مفاتيح الحبر (من اليسار إلى اليمين)</b><div id="stats" class="muted" style="margin:6px 0"></div><div id="zones" style="direction:ltr;overflow-x:auto"></div></div>
  <div class="err" id="err" role="alert"></div></div>`;
  document.body.appendChild(ov);
  const q = s => ov.querySelector(s);
  q('#rb').onclick = close;
  q('#inks').innerHTML = INKS.map((x, i) => `<button class="btn" data-i="${i}" style="min-height:48px;min-width:64px;background:${x.col};color:${i === 2 ? '#222' : '#fff'};border:0">${x.k}</button>`).join('');
  q('#inks').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; const m = mask.slice(); m[i] = m[i] ? 0 : 1; if (!m.some(Boolean)) return; mask[i] = m[i]; b.style.opacity = m[i] ? 1 : .35; draw(); };
  const drawPapers = () => { q('#pp').innerHTML = Object.keys(PAPER_NAMES).map(k => `<button class="chip ${k === paperKey ? 'on' : ''}" data-p="${k}">${PAPER_NAMES[k]}</button>`).join(''); const r = RECIPES[paperKey]; q('#recipe').innerHTML = `<div>البروفايل: <bdi>${esc(r.prof)}</bdi> · حد الحبر <bdi>${r.tac}%</bdi> · كسب النقطة <bdi>${esc(r.tvi)}</bdi></div><div dir="ltr" style="text-align:right">C ${r.den[0]} · M ${r.den[1]} · Y ${r.den[2]} · K ${r.den[3]}</div><div>البودرة: ${esc(r.powder)} · الترطيب: ${esc(r.water)}</div><div class="muted">${esc(r.tip)}</div>`; };
  q('#pp').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; paperKey = b.dataset.p; drawPapers(); compute(true); };
  drawPapers();

  const cv = q('#cv'), ctx2 = cv.getContext('2d', { willReadFrequently: true });
  function readSmall(img) { const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.min(1, MAXP / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s)); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); return { w, h, data: g.getImageData(0, 0, w, h).data }; }
  function compute(rebuild) {
    if (!small) return;
    q('#busy').style.display = 'grid'; q('#busy').textContent = 'جارٍ الحساب…';
    setTimeout(() => {
      try {
        if (rebuild || !model) { model = Engine.Model(paperKey, GCRP[paperKey], TACP[paperKey]); lut = Engine.buildLut(model); }
        res = Engine.run(model, lut, small.data, small.w, small.h, true, true);
        draw(); stats();
      } catch (e) { console.error(e); q('#err').textContent = 'تعذّر الحساب: ' + (e.message || e); }
      q('#busy').style.display = 'none';
    }, 30);
  }
  function draw() {
    if (!res) return; const w = small.w, h = small.h; cv.width = w; cv.height = h;
    const out = ctx2.createImageData(w, h); Engine.compose(model, res.cmyk, w * h, mask, out.data); ctx2.putImageData(out, 0, 0);
  }
  function stats() {
    const n = small.w * small.h, cov = [0, 0, 0, 0], zones = Array.from({ length: KEYS }, () => [0, 0, 0, 0]), zc = new Array(KEYS).fill(0);
    for (let p = 0; p < n; p++) { const j = p * 4, z = Math.min(KEYS - 1, Math.floor((p % small.w) * KEYS / small.w)); zc[z]++; for (let c = 0; c < 4; c++) { const v = res.cmyk[j + c] / 2.55; cov[c] += v; zones[z][c] += v; } }
    const zz = zones.map((z, i) => z.map(v => (zc[i] ? v / zc[i] : 0)));
    q('#stats').innerHTML = `متوسط التغطية: ` + INKS.map((k, i) => `<b style="color:${k.col}">${k.k} ${(cov[i] / n).toFixed(1)}%</b>`).join(' · ');
    q('#zones').innerHTML = `<table style="border-collapse:collapse;font-size:13px;text-align:center"><thead><tr><th>مفتاح</th>${zz.map((_, i) => `<th style="padding:3px 5px">${i + 1}</th>`).join('')}</tr></thead><tbody>${INKS.map((k, c) => `<tr><td style="font-weight:700;color:${k.col};padding:3px 6px">${k.k}</td>${zz.map(z => { const v = Math.round(z[c]); return `<td style="padding:3px 5px;background:rgba(${c === 0 ? '0,166,232' : c === 1 ? '236,0,140' : c === 2 ? '255,225,0' : '34,34,34'},${(v / 100 * .6).toFixed(2)})">${v}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  }
  cv.addEventListener('pointerdown', e => {
    if (!res) return; const r = cv.getBoundingClientRect(), x = Math.min(small.w - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * small.w))), y = Math.min(small.h - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * small.h))), j = (y * small.w + x) * 4;
    const v = [0, 1, 2, 3].map(c => Math.round(res.cmyk[j + c] / 2.55));
    q('#readout').innerHTML = INKS.map((k, i) => `<b style="color:${k.col}">${k.k} ${v[i]}%</b>`).join(' · ') + ` · المجموع <b>${v.reduce((a, b) => a + b, 0)}%</b>`;
  });
  function setSource(img) { srcCanvas = img; small = readSmall(img); compute(true); }
  async function renderPdfPage(n) {
    q('#busy').style.display = 'grid'; q('#busy').textContent = 'جارٍ قراءة الصفحة…';
    const page = await pdfDoc.getPage(n), v1 = page.getViewport({ scale: 1 }), s = Math.min(300 / 72, 3000 / Math.max(v1.width, v1.height)), vp = page.getViewport({ scale: s });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise; setSource(c);
  }
  q('#pg').onchange = e => renderPdfPage(+e.target.value).catch(x => (q('#err').textContent = String(x.message || x)));
  async function openFile(f) {
    q('#err').textContent = ''; q('#busy').style.display = 'grid'; q('#busy').textContent = 'جارٍ التحميل…'; q('#pgbar').hidden = true; res = null;
    q('#ftabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.f === f.id));
    const { data, error } = await sb.from('order_print_files').select('data,mime,name').eq('id', f.id).single();
    if (error || !data) { q('#busy').style.display = 'none'; q('#err').textContent = 'تعذّر تحميل الملف' + (error ? ': ' + error.message : ''); return; }
    try {
      if (/pdf/i.test(data.mime)) {
        const lib = await pdfLib(); pdfDoc = await lib.getDocument({ data: dataToBytes(data.data), isEvalSupported: false }).promise;
        const n = pdfDoc.numPages; q('#pg').innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}">صفحة ${i + 1} من ${n}</option>`).join(''); q('#pgbar').hidden = n < 2;
        await renderPdfPage(1);
      } else {
        const img = new Image(); img.onload = () => setSource(img); img.onerror = () => { q('#busy').style.display = 'none'; q('#err').textContent = 'تعذّرت قراءة الصورة'; }; img.src = data.data;
      }
    } catch (e) { q('#busy').style.display = 'none'; q('#err').textContent = 'تعذّرت قراءة الملف: ' + (e.message || e); }
  }
  q('#ftabs').innerHTML = files.map(f => `<button class="chip" data-f="${f.id}">${esc(f.name)}</button>`).join('');
  q('#ftabs').onclick = e => { const b = e.target.closest('[data-f]'); if (b) openFile(files.find(x => x.id === b.dataset.f)); };
  if (files.length) openFile(files[0]);
}
