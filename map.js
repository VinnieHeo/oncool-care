/* 12/17 지도 탭 v1 · 선정 가구 위치(OSM 바탕) · 좌표는 로그인 RPC(oncool_ed_geo)로만 받음 · 외부 스크립트 없음 */
window.MAPV=(function(){
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HOME={lat:37.4027873,lng:126.9135904},TS=256;
let R,T,GC,GR,GEO=[],PAYS=[],PDOCS=[],loaded=false,sel=null,flt="all",fDong="",fType="",q="",msg="";
let z=15,cx=0,cy=0,W=0,H=0,inited=false;
const lon2x=(lng,zz)=>(lng+180)/360*TS*2**zz,lat2y=(lat,zz)=>{const s=Math.sin(lat*Math.PI/180);return(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*TS*2**zz};
const x2lon=(x,zz)=>x/(TS*2**zz)*360-180,y2lat=(y,zz)=>{const n=Math.PI-2*Math.PI*y/(TS*2**zz);return 180/Math.PI*Math.atan(0.5*(Math.exp(n)-Math.exp(-n)))};
const dist=(a,b)=>{const r=6371e3,p=Math.PI/180,dl=(b.lat-a.lat)*p,dn=(b.lng-a.lng)*p,h=Math.sin(dl/2)**2+Math.cos(a.lat*p)*Math.cos(b.lat*p)*Math.sin(dn/2)**2;return Math.round(2*r*Math.asin(Math.sqrt(h)))};
const km=m=>m<1000?m+"m":(m/1000).toFixed(1)+"km";
const NEED=["rcpt","bill","paid","memo"];
function month(){const ms=[...new Set(PAYS.map(p=>p.month))].sort();return ms[ms.length-1]||""}
function list(){const RM={};(GR()||[]).forEach(r=>RM[r.id]=r);const G={};GEO.forEach(g=>G[g.case_id]=g);const m=month();
  const L=(GC()||[]).filter(c=>c.stage==="선정"&&G[c.id]).map(c=>{const r=RM[c.referral_id]||{},g=G[c.id],hr=Array.isArray(r.housing_risk)?r.housing_risk:[],en=Array.isArray(c.eff_needs)?c.eff_needs:[];
    const high=c.heat_risk==="높음",brk=r.heater_broken==="예",u=r.urgency;
    const s=hr.length*2+(high?2:0)+(brk?1:0)+(u==="상"?1:u==="중"?.5:0)+(en.some(x=>/단열|열화상/.test(x))?1:0);
    const p=PAYS.find(x=>x.case_id===c.id&&x.month===m&&x.season!=="냉방"),dk=new Set(PDOCS.filter(d=>d.case_id===c.id&&d.month===m).map(d=>d.kind)),got=NEED.filter(k=>dk.has(k)).length;
    return{c,r,g,hr,en,high,brk,s,m:dist(HOME,g),p,got,diag:g.diag,type:window.CS?CS.typeOf(c):""}}).sort((a,b)=>b.s-a.s||a.m-b.m);
  L.forEach((x,i)=>x.no=i+1);return L}
function shown(L){return L.filter(x=>(flt==="all"||(flt==="high"&&x.high)||(flt==="rep"&&x.brk)||(flt==="diag"&&x.diag)||(flt==="doc"&&x.got<NEED.length))&&(!fDong||x.r.dong===fDong)&&(!fType||x.type===fType)&&(!q||(x.r.elder_name||"").includes(q)||String(x.no)===q))}
async function load(){const[g,p,d]=await Promise.all([R("oncool_ed_geo",{p_token:T()}),R("oncool_ed_payments",{p_token:T()}),R("oncool_ed_pay_docs",{p_token:T()})]);GEO=g||[];PAYS=p||[];PDOCS=d||[];loaded=true}
function pinSVG(x){const col=x.high?"#d9480f":"#2563eb";return `<svg width="30" height="38" viewBox="0 0 30 38"><path d="M15 37 C15 37 2 22 2 14 A13 13 0 1 1 28 14 C28 22 15 37 15 37Z" fill="${col}" stroke="${x.diag?"#7c3aed":"#fff"}" stroke-width="${x.diag?3.5:2}"/><text x="15" y="18.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">${x.no}</text>${x.brk?'<circle cx="25" cy="5" r="4.5" fill="#f59e0b" stroke="#fff" stroke-width="1.5"/>':""}${x.got>=NEED.length?'<circle cx="5" cy="5" r="4.5" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>':""}</svg>`}
function frame(){const v=$("#vw-map");if(!v)return;
  v.innerHTML=`<div class="mp-wrap"><div class="mp-map" id="mp_map"><div class="mp-tiles" id="mp_tiles"></div><svg class="mp-ov" id="mp_ov"></svg><div class="mp-pins" id="mp_pins"></div>
   <div class="mp-fl" id="mp_fl"></div>
   <div class="mp-zm"><button type="button" data-mz="1" aria-label="확대">+</button><button type="button" data-mz="-1" aria-label="축소">−</button><button type="button" data-mhome>복지관</button><button type="button" data-mfit>전체</button></div>
   <div class="mp-lg"><span><i style="background:#d9480f"></i>위험 높음</span><span><i style="background:#2563eb"></i>보통</span><span><i style="background:#f59e0b"></i>수리비 후보</span><span><i style="background:#16a34a"></i>이번 달 서류 4/4</span><span><i class="ring"></i>진단 예정</span></div>
   <div class="mp-cnt" id="mp_cnt"></div><div class="mp-attr">© OpenStreetMap</div></div>
   <aside class="mp-side" id="mp_side"></aside></div>`;
  const el=$("#mp_map");let drag=null,pts=new Map(),pinch=null;
  el.addEventListener("pointerdown",e=>{if(e.target.closest("button,select,input,.mp-pin"))return;el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===1)drag={x:e.clientX,y:e.clientY,cx,cy,moved:false};else if(pts.size===2){const[a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z};drag=null}});
  el.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),nz=Math.round(pinch.z+Math.log2(d/pinch.d));if(nz!==z)zoomAt(nz,(a.x+b.x)/2,(a.y+b.y)/2);return}
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;cx=drag.cx-dx;cy=drag.cy-dy;draw()}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size)drag=null};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
  el.addEventListener("wheel",e=>{e.preventDefault();zoomAt(z+(e.deltaY<0?1:-1),e.clientX,e.clientY)},{passive:false});
  new ResizeObserver(()=>{const r=el.getBoundingClientRect();if(r.width&&(r.width!==W||r.height!==H)){const lng=x2lon(cx,z),lat=y2lat(cy,z);W=r.width;H=r.height;if(!inited){inited=true;fit()}else{cx=lon2x(lng,z);cy=lat2y(lat,z);draw()}}}).observe(el)}
function zoomAt(nz,px,py){nz=Math.max(12,Math.min(19,nz));if(nz===z)return;const r=$("#mp_map").getBoundingClientRect(),ox=px-r.left-W/2,oy=py-r.top-H/2,lng=x2lon(cx+ox,z),lat=y2lat(cy+oy,z);z=nz;cx=lon2x(lng,z)-ox;cy=lat2y(lat,z)-oy;draw()}
function center(lat,lng,zz){if(zz)z=zz;cx=lon2x(lng,z);cy=lat2y(lat,z);draw()}
function fit(){const L=shown(list());const P=L.length?L.map(x=>x.g):[HOME];P.push(HOME);let best=15;for(let zz=18;zz>=12;zz--){const xs=P.map(p=>lon2x(p.lng,zz)),ys=P.map(p=>lat2y(p.lat,zz));if(Math.max(...xs)-Math.min(...xs)<W-80&&Math.max(...ys)-Math.min(...ys)<H-150){best=zz;break}best=zz}
  z=best;const xs=P.map(p=>lon2x(p.lng,z)),ys=P.map(p=>lat2y(p.lat,z));cx=(Math.max(...xs)+Math.min(...xs))/2;cy=(Math.max(...ys)+Math.min(...ys))/2+20;draw()}
function draw(){const tl=$("#mp_tiles");if(!tl||!W)return;const x0=cx-W/2,y0=cy-H/2,n=2**z,need=new Set();
  for(let tx=Math.floor(x0/TS);tx<=Math.floor((x0+W)/TS);tx++)for(let ty=Math.floor(y0/TS);ty<=Math.floor((y0+H)/TS);ty++){if(ty<0||ty>=n)continue;const k=`${z}/${((tx%n)+n)%n}/${ty}`;need.add(k);let im=tl.querySelector(`img[data-k="${k}"]`);
    if(!im){im=document.createElement("img");im.dataset.k=k;im.alt="";im.draggable=false;im.referrerPolicy="strict-origin-when-cross-origin";im.onerror=()=>{im.style.visibility="hidden"};im.src=`https://tile.openstreetmap.org/${k}.png`;tl.appendChild(im)}im.style.transform=`translate(${Math.round(tx*TS-x0)}px,${Math.round(ty*TS-y0)}px)`}
  tl.querySelectorAll("img").forEach(im=>{if(!need.has(im.dataset.k))im.remove()});
  const hx=lon2x(HOME.lng,z)-x0,hy=lat2y(HOME.lat,z)-y0,mpp=156543.03392*Math.cos(HOME.lat*Math.PI/180)/n;
  $("#mp_ov").innerHTML=[500,1000,1500].map(m=>{const r=m/mpp;return `<circle cx="${hx}" cy="${hy}" r="${r}" fill="none" stroke="#1e3a8a" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="6 5"/><text x="${hx+r*.71+4}" y="${hy-r*.71}" fill="#1e3a8a" font-size="11" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3">${km(m)}</text>`}).join("");
  const L=shown(list());$("#mp_pins").innerHTML=`<div class="mp-home" style="transform:translate(${hx-14}px,${hy-14}px)">복</div>`+L.map(x=>{const px=lon2x(x.g.lng,z)-x0,py=lat2y(x.g.lat,z)-y0;if(px<-40||py<-40||px>W+40||py>H+40)return"";
    return `<button type="button" class="mp-pin${x.c.id===sel?" on":""}" data-mpin="${x.c.id}" style="transform:translate(${px-15}px,${py-37}px)" title="${esc(x.no+". "+(x.r.elder_name||""))}">${pinSVG(x)}${z>=17?`<span class="mp-nm">${esc(x.r.elder_name||"")}</span>`:""}</button>`}).join("")}
function chrome(){const L=list(),S=shown(L),f=$("#mp_fl");if(!f)return;const ds=[...new Set(L.map(x=>x.r.dong).filter(Boolean))].sort(),c=k=>L.filter(k).length;
  const chip=(k,l,n)=>`<button type="button" class="mp-ch${flt===k?" on":""}" data-mf="${k}">${l} ${n}</button>`;
  f.innerHTML=chip("all","전체",L.length)+chip("high","위험 높음",c(x=>x.high))+chip("rep","수리비 후보",c(x=>x.brk))+chip("diag","진단 예정",c(x=>x.diag))+chip("doc","서류 미완료",c(x=>x.got<NEED.length))+
   `<select class="mp-ch" id="mp_dong" aria-label="동"><option value="">동 전체</option>${ds.map(d=>`<option${d===fDong?" selected":""}>${esc(d)}</option>`).join("")}</select><select class="mp-ch" id="mp_type" aria-label="유형"><option value="">유형 전체</option>${["1","2","3","4"].map(t=>`<option value="${t}"${t===fType?" selected":""}>${t}유형</option>`).join("")}</select><input class="mp-ch mp-q" id="mp_q" placeholder="이름·번호 찾기" value="${esc(q)}">`;
  const b=[500,1000,1500].map(m=>S.filter(x=>x.m<=m).length);$("#mp_cnt").textContent=`표시 ${S.length}가구 · 500m ${b[0]} · 1km ${b[1]} · 1.5km ${b[2]} · 그 밖 ${S.length-b[2]}`}
function side(){const s=$("#mp_side");if(!s)return;const L=list(),x=L.find(v=>v.c.id===sel);document.querySelector(".mp-wrap").classList.toggle("has",!!x);
  if(!x){s.innerHTML=`<div class="mp-empty"><b>핀을 눌러 가구를 보세요</b><p>번호는 중요도 순위예요 (주거 위험·위험도·기구 고장·긴급도·단열 요청).</p><p>${msg?esc(msg):""}</p></div>`;return}
  const m=month(),p=x.p,mm=m?+m.slice(5):"",age=x.c.v_birth||x.r.birth?(()=>{const y=+(String(x.c.v_birth||x.r.birth).replace(/\D/g,"").slice(0,4));return y>1900?(new Date().getFullYear()-y)+"세":""})():"";
  const tag=(t,k)=>`<span class="mp-c ${k||""}">${esc(t)}</span>`;
  s.innerHTML=`<button type="button" class="mp-x" data-mclose aria-label="닫기">✕</button>
   <div><h2><span class="mp-no">${x.no}</span>${esc(x.r.elder_name||"")} ${(window.TELS?TELS.e(x.r):"")} <small>${esc([x.r.dong,x.type?x.type+"유형":"",(x.c.v_household_size||x.r.household_size||"")+"인",age].filter(Boolean).join(" · "))}</small></h2>
   <div class="mp-sub">${esc(x.r.address||"")} · 복지관에서 직선 ${km(x.m)}</div></div>
   <div>${x.high?tag("위험 높음","h"):""}${x.hr.map(h=>tag(h)).join("")}${x.brk?tag("수리비 후보 · 난방기구 고장","r"):""}${x.r.housing_tenure?tag(x.r.housing_tenure):""}${x.r.urgency?tag("긴급도 "+x.r.urgency):""}${x.diag?tag("진단 예정 "+x.diag.slice(5).replace("-","/"),"p"):""}</div>
   <div class="mp-box"><h4>${mm}월 기록</h4><div class="mp-kv"><span>지급</span><b>${p?`${esc((p.paid_on||"").slice(5).replace("-","/"))} · ${Number(p.amount||0).toLocaleString()}원`:"기록 없음"}</b><span>서류</span><span>${x.got}/${NEED.length}${x.got<NEED.length?" · "+NEED.filter(k=>!PDOCS.some(d=>d.case_id===x.c.id&&d.month===m&&d.kind===k)).map(k=>({rcpt:"수령증",bill:"고지서",paid:"통장·영수증",memo:"안심 체크"})[k]).join("·")+" 남음":""}</span><span>사용량</span><span>${esc(p&&p.usage||"-")}</span></div></div>
   ${x.r.risk_note||x.c.visit_note?`<div class="mp-box"><h4>메모</h4>${x.r.risk_note?`<p>${esc(x.r.risk_note)}</p>`:""}${x.c.visit_note?`<p class="mp-sub">방문: ${esc(x.c.visit_note)}</p>`:""}</div>`:""}
   ${x.en.length||x.c.eff_note?`<div class="mp-box"><h4>요청한 효율개선</h4>${esc(x.en.join(", "))}${x.c.eff_note?`<p class="mp-sub">${esc(x.c.eff_note)}</p>`:""}</div>`:""}
   <div class="mp-box"><h4>추천 · 담당</h4><div class="mp-kv"><span>추천</span><span>${esc([x.r.worker_org,x.r.worker_name].filter(Boolean).join(" ")||"-")}${(window.TELS&&x.r.worker_phone)?" "+TELS.w(x.r).replace(/^<span class="etel w">추천 [^<]*/,'<span class="etel w">'):""}</span><span>협회 승인</span><span>${esc(x.c.kaswc_approved||"-")}</span></div></div>
   <div class="mp-btns"><button type="button" class="mp-b pr" data-mrec>선정 이후 기록 열기</button><a class="mp-b" href="https://map.kakao.com/link/to/${encodeURIComponent("방문지")},${x.g.lat},${x.g.lng}" target="_blank" rel="noopener">카카오맵 길찾기</a>
    ${x.diag?`<button type="button" class="mp-b" data-mdiag="">진단 예정 해제</button>`:`<label class="mp-b">진단 예정 <input type="date" id="mp_dd" value="2026-12-21"></label><button type="button" class="mp-b" data-mdiag="set">표시</button>`}</div>
   ${msg?`<div class="mp-msg">${esc(msg)}</div>`:""}`}
function paint(){if(!$("#vw-map"))return;if(!$("#mp_map"))frame();chrome();draw();side()}
function show(on){const v=$("#vw-map"),b=$("#vt-map");if(!v)return;
  if(on){document.querySelectorAll(".vtabs [role=tab]").forEach(t=>{if(t.id==="vt-map")return;t.setAttribute("aria-selected",false);const w=document.getElementById(t.id.replace(/^vt-/,"vw-"));if(w)w.hidden=true});["#vw-ref","#vw-case","#vw-q"].forEach(s=>{const x=$(s);if(x)x.hidden=true})}
  v.hidden=!on;b.setAttribute("aria-selected",on);if(on){paint();load().then(()=>{msg="";paint();if(inited)fit()}).catch(x=>{msg="불러오지 못했습니다: "+x.message;paint()})}}
function setup(){if($("#vt-map"))return;const tabs=document.querySelector(".vtabs");if(!tabs)return;
  const b=document.createElement("button");b.type="button";b.setAttribute("role","tab");b.id="vt-map";b.setAttribute("aria-selected","false");b.textContent="지도";tabs.appendChild(b);
  const v=document.createElement("div");v.id="vw-map";v.hidden=true;(document.getElementById("vw-pay")||$("#vw-ref")).after(v);
  b.addEventListener("click",()=>{if(!T()){alert("편집 비밀번호로 들어와야 사용할 수 있습니다.");return}show(true)});
  tabs.addEventListener("click",e=>{const t=e.target.closest("[role=tab]");if(t&&t.id!=="vt-map")show(false)},true);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sel&&!v.hidden){sel=null;msg="";side();draw()}});
  v.addEventListener("click",async e=>{const pin=e.target.closest("[data-mpin]");if(pin){sel=pin.dataset.mpin;msg="";draw();side();return}
    const fc=e.target.closest("[data-mf]");if(fc){flt=fc.dataset.mf;chrome();draw();return}
    const mz=e.target.closest("[data-mz]");if(mz){const r=$("#mp_map").getBoundingClientRect();zoomAt(z+ +mz.dataset.mz,r.left+W/2,r.top+H/2);return}
    if(e.target.closest("[data-mhome]")){center(HOME.lat,HOME.lng,16);return}
    if(e.target.closest("[data-mfit]")){fit();return}
    if(e.target.closest("[data-mclose]")){sel=null;msg="";side();draw();return}
    if(e.target.closest("[data-mrec]")&&sel&&window.PAY&&PAY.open){const vp=$("#vt-pay");show(false);if(vp)vp.click();setTimeout(()=>PAY.open(sel,month()),60);return}
    const dg=e.target.closest("[data-mdiag]");if(dg&&sel){const d=dg.dataset.mdiag?($("#mp_dd")||{}).value:null;if(dg.dataset.mdiag&&!d){msg="날짜를 골라 주세요.";side();return}dg.disabled=true;
      try{await R("oncool_ed_geo_diag",{p_token:T(),p_case:sel,p_diag:d});const g=GEO.find(x=>x.case_id===sel);if(g)g.diag=d;msg=d?"진단 예정으로 표시했어요.":"진단 예정을 해제했어요."}catch(x){msg="저장하지 못했습니다: "+x.message}chrome();draw();side()}});
  v.addEventListener("change",e=>{if(e.target.id==="mp_dong"){fDong=e.target.value;chrome();draw()}if(e.target.id==="mp_type"){fType=e.target.value;chrome();draw()}});
  v.addEventListener("input",e=>{if(e.target.id==="mp_q"){q=e.target.value.trim();draw();const S=shown(list());if(q&&S.length===1){sel=S[0].c.id;center(S[0].g.lat,S[0].g.lng);side()}}});
  const st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st)}
const CSS=`#vw-map{margin:0 -4px}.mp-wrap{display:grid;grid-template-columns:1fr 380px;height:calc(100vh - 150px);min-height:520px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface)}
.mp-map{position:relative;overflow:hidden;background:#f2efe9;touch-action:none;cursor:grab;user-select:none}.mp-map:active{cursor:grabbing}
.mp-tiles img{position:absolute;left:0;top:0;width:256px;height:256px;pointer-events:none}.mp-ov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mp-pins{position:absolute;inset:0;pointer-events:none}.mp-pin{position:absolute;left:0;top:0;padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}.mp-pin.on{z-index:5;filter:drop-shadow(0 0 0 #fff) drop-shadow(0 2px 6px rgba(0,0,0,.5))}.mp-pin.on svg{transform:scale(1.25);transform-origin:50% 100%}
.mp-nm{position:absolute;left:50%;top:38px;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:700;background:#fff;color:#162033;border-radius:4px;padding:0 4px}
.mp-home{position:absolute;left:0;top:0;width:28px;height:28px;border-radius:7px;background:#0f172a;color:#fff;font-weight:800;display:grid;place-items:center;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.mp-fl{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:6px;flex-wrap:wrap;z-index:6}
.mp-ch{font:inherit;font-size:12.5px;background:#fff;color:#162033;border:1px solid #d9deea;border-radius:999px;padding:5px 11px;box-shadow:0 1px 3px rgba(0,0,0,.08);cursor:pointer}.mp-ch.on{background:#1e3a8a;color:#fff;border-color:#1e3a8a}.mp-q{cursor:text;width:120px!important}select.mp-ch,input.mp-ch{width:auto!important;min-width:0;height:auto;margin:0;appearance:auto}
.mp-zm{position:absolute;right:10px;top:58px;display:grid;background:#fff;border-radius:9px;box-shadow:0 2px 6px rgba(0,0,0,.15);overflow:hidden;z-index:6}.mp-zm button{font:inherit;font-weight:700;border:0;border-bottom:1px solid #eee;background:#fff;color:#162033;padding:6px 10px;cursor:pointer}.mp-zm button:last-child{border:0;font-size:12px}.mp-zm button:nth-child(3){font-size:12px}
.mp-lg{position:absolute;left:10px;bottom:24px;background:#fff;color:#162033;border-radius:10px;padding:8px 11px;font-size:11.5px;box-shadow:0 2px 8px rgba(0,0,0,.12);display:grid;gap:2px;z-index:6}.mp-lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px}.mp-lg i.ring{border:2.5px solid #7c3aed;box-sizing:border-box}
.mp-cnt{position:absolute;right:10px;bottom:24px;background:#fff;color:#162033;border-radius:10px;padding:7px 11px;font-size:11.5px;box-shadow:0 2px 8px rgba(0,0,0,.12);z-index:6;max-width:60%}
.mp-attr{position:absolute;right:4px;bottom:2px;font-size:10px;color:#555;background:rgba(255,255,255,.75);padding:0 4px;border-radius:3px;z-index:6}
.mp-side{position:relative;border-left:1px solid var(--line);padding:16px;overflow-y:auto;display:flex;flex-direction:column;gap:11px;background:var(--surface)}
.mp-side h2{margin:0;font-size:17px;padding-right:28px}.mp-side h2 small{font-size:12px;color:var(--mute);font-weight:500}.mp-no{display:inline-grid;place-items:center;min-width:24px;height:24px;border-radius:7px;background:#1e3a8a;color:#fff;font-size:12.5px;margin-right:6px;vertical-align:2px}
.mp-sub{color:var(--mute);font-size:12px;margin:3px 0 0}.mp-x{position:absolute;right:10px;top:10px;border:0;background:none;font-size:16px;color:var(--mute);cursor:pointer}
.mp-c{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;margin:0 3px 4px 0;background:#eef2ff;color:#1e3a8a}.mp-c.h{background:#fff1e7;color:#c2410c}.mp-c.r{background:#fef3c7;color:#92400e}.mp-c.p{background:#f3e8ff;color:#6d28d9}
.mp-box{border:1px solid var(--line);border-radius:10px;padding:9px 12px;font-size:13px}.mp-box h4{margin:0 0 5px;font-size:12px;color:var(--mute)}.mp-box p{margin:2px 0}
.mp-kv{display:grid;grid-template-columns:72px 1fr;gap:3px 8px;font-size:12.5px}.mp-kv>span:nth-child(odd){color:var(--mute)}
.mp-btns{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.mp-b{font:inherit;font-size:12.5px;border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none;display:inline-flex;gap:6px;align-items:center}.mp-b.pr{background:#1e3a8a;color:#fff;border-color:#1e3a8a}.mp-b input{font:inherit;font-size:12px;border:0;background:none;color:inherit}
.mp-msg{font-size:12.5px;color:#15803d;font-weight:600}.mp-empty{color:var(--mute);font-size:13px}.mp-empty b{color:var(--ink);font-size:14px}
@media(max-width:860px){.mp-wrap{grid-template-columns:1fr;height:calc(100vh - 130px)}.mp-side{position:absolute;left:0;right:0;bottom:0;max-height:62%;border-left:0;border-top:1px solid var(--line);border-radius:16px 16px 0 0;box-shadow:0 -8px 24px rgba(0,0,0,.18);z-index:20;display:none}.mp-wrap.has .mp-side{display:flex}.mp-wrap{position:relative}.mp-lg{display:none}.mp-cnt{max-width:calc(100% - 20px);left:10px;right:auto}.mp-zm{top:auto;bottom:70px}}`;
return{hook(rpcS,tok,getCases,getRows){R=rpcS;T=tok;GC=getCases;GR=getRows;if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup()}};
})();
