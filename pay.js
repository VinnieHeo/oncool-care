/* 선정 이후 기록 (2026-11-12 · 11-25 지급 구분·소급 · 월별 서류) · 1단계: 월별 냉·난방비 지급 명단 · 협회 실적 입력 항목 · 수령증(협회 별첨 1 원본 양식) · 편집 비밀번호 전용 */
window.PAY=(function(){
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=s=>document.querySelector(s);
const ORG="안양시만안종합사회복지관";
const TABS=[["2026-11","11월","11/27","2026-11-27"],["2026-12","12월","12/10","2026-12-10"],["2027-01","1월","1/10","2027-01-10"],["2027-02","2월","2/10","2027-02-10"]];
const ENG=["전기","도시가스","등유·연탄·LPG","기타"],MTH=["대상자 명의 계좌이체","기타"];
const engOf=h=>h==="도시가스"?"도시가스":h==="전기"?"전기":["기름(등유) 보일러","LPG","연탄"].includes(h)?"등유·연탄·LPG":"";
const b8=b=>{if(!/^\d{6}$/.test(b||""))return "";let y=+b.slice(0,2);y+=y>new Date().getFullYear()%100?1900:2000;return `${y}-${b.slice(2,4)}-${b.slice(4,6)}`};
const dot=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||"");return m?`${m[1]}. ${m[2]}. ${m[3]}.`:""};
const won=n=>n||n===0?Number(n).toLocaleString("ko-KR")+"원":"";
let R=null,T=()=>"",GC=()=>[],GR=()=>[],ME=()=>"",PAYS=[],tab=0,all=false,sel=null,msg="";
const typeNo=c=>CS.typeOf(c)||"";
function rows(){const M={};GR().forEach(x=>M[x.id]=x);
  return GC().filter(c=>!(M[c.referral_id]||{}).is_test).filter(c=>all?["선정","위원회상정","서류완비"].includes(c.stage):c.stage==="선정").map(c=>[c,M[c.referral_id]||{}])
    .sort((a,b)=>(a[0].household_code||"~").localeCompare(b[0].household_code||"~")||(a[1].receipt_no-b[1].receipt_no))}
function dueAt(c,i){const a=CS.amounts(c);if(!a)return null;const x=a.list.find(([m])=>m===TABS[i][2]);return x?x[1]:0}
const due=c=>dueAt(c,tab);
const recAt=(c,i)=>PAYS.find(p=>p.case_id===c.id&&p.month===TABS[i][0]&&p.season==="난방"),rec=c=>recAt(c,tab);
/* 11/24 협회 공지: 협회 선정 가구는 그달 지급일에 지급 · 지급일 뒤 같은 달 안에 선정되면 다음 지급일에 소급 · 협회 심사중은 지급하지 않음 */
const kw=c=>c.kaswc_approved?String(c.kaswc_approved).slice(0,10):"";
function stOf(c,i=tab){const k=kw(c);if(!k)return "wait";return k>TABS[i][3]&&k.slice(0,7)===TABS[i][0]&&TABS[i+1]?"back":"pay"}
const carry=c=>tab>0&&stOf(c,tab-1)==="back"?(dueAt(c,tab-1)||0):0;
function badge(c){const s=stOf(c);return s==="wait"?'<span class="pb wt">협회 심사중</span>':s==="back"?`<span class="pb bk">${TABS[tab+1][2]} 소급</span>`:`<span class="pb ok">${TABS[tab][2]} 지급${carry(c)?" · 소급 포함":""}</span>`}
let ACS={};const ac=c=>ACS[c.id]||null,acM=c=>{const a=ac(c);if(a&&a.kind==="현금")return '<span class="pw">현금 지급 · 사유서</span>';return a&&a.no?`${a.kind==="세대원"?"가족("+esc(a.rel||"세대원")+") ":""}${esc(a.bank||"")} ${esc(window.ACCT?ACCT.mask(a.no):"")}${a.st==="읽기만 됨"?' <span class="pw">확인 필요</span>':""}`:'<span class="pn">없음</span>'};
async function load(){try{PAYS=await R("oncool_ed_payments",{p_token:T()})||[];ACS=await R("oncool_ed_accts",{p_token:T()})||{}}catch(x){msg="불러오지 못했습니다: "+x.message}
  try{PDOCS=await R("oncool_ed_pay_docs",{p_token:T()})||[]}catch(_){PDOCS=[]}}
/* 월별 서류 (11/25): 추천 선생님이 수령증 서명·고지서·납부 내역·모니터링 메모, 직원이 이체확인증 · 12/16 v18: 협회 공지(12/7 수정)·입력 화면에 이체확인증 없음 → 목록에서 뺌 */
let PDEL="";/* 12/18 v19: 직원도 월별 서류 지우기(확인 한 번 더) */
let PDOCS=[];const PDK=[["rcpt","수령증 서명"],["bill","고지서"],["paid","통장·영수증"],["memo","안심 체크"]];
const pdNeed=m=>["rcpt","bill","paid","memo"];
const pdOf=(c,m)=>{const o={};PDOCS.filter(d=>d.case_id===c.id&&d.month===m).forEach(d=>o[d.kind]=d);return o};
/* 12/16 v17: 서류에서 자동으로 정하는 값 · 수령증 수취 = 수령증 서명 파일 · 사용량 = 고지서(또는 없음 사유)에 적은 값 */
const autoRc=(c,m)=>{const d=pdOf(c,m).rcpt;return d&&!(d.meta&&d.meta.none)?"수취":"미수취"};
const autoUse=(c,m)=>{const o=pdOf(c,m),b=o.bill&&o.bill.meta&&o.bill.meta.usage;if(b)return String(b).trim();const x=Object.values(o).find(d=>d.meta&&d.meta.usage);return x?String(x.meta.usage).trim():""};
const nUse=u=>String(u||"").replace(/\s+/g,"").toLowerCase();
/* 안심 체크 (11/26): 추천 선생님이 휴대폰으로 체크 · 확인자 전자서명 → 협회 모니터링 입력 문장 */
const ckJ=a=>(a||[]).join(", ");
const chkSum=m=>[m.how,(m.t1||m.t2)?`실내 ${[m.t1&&"거실 "+m.t1+"℃",m.t2&&"침실 "+m.t2+"℃"].filter(Boolean).join("·")}`:"",m.vent?"환기 "+m.vent:"",m.health?"건강 "+m.health:""].filter(Boolean).join(" · ");
function chkText(m,by){const dt=m.at?new Date(m.at):null,p=n=>String(n).padStart(2,"0"),when=dt&&!isNaN(dt)?`${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())} ${p(dt.getHours())}:${p(dt.getMinutes())}`:"";
  const s=[`실내온도 ${[m.t1&&"거실 "+m.t1+"℃",m.t2&&"침실 "+m.t2+"℃"].filter(Boolean).join(", ")}, 환기 ${m.vent||"-"}.`,`난방기기 ${m.heat||"-"}, 난방 ${m.use||"-"} 사용.`,`건강 ${m.health||"-"}${(m.sym||[]).length?" (증상: "+ckJ(m.sym)+")":""}.`,(m.risk||[]).length?`고위험 요인: ${ckJ(m.risk)}${m.med?" / 복용약: "+m.med:""}.`:"",(m.home||[]).length?`주거: ${ckJ(m.home)}.`:"",`안내: ${ckJ(m.told)}.`,`조치: ${ckJ(m.act)||"-"}.`,`특이사항: ${m.note||"없음"}`].filter(Boolean).join(" ");
  return [["구분",m.how==="유선"?"유선 안부확인":"가정방문"],["방문 일시",when],["진행 인력",`기타 (생활지원사${by?" "+by:""})`],["활동 내용·상담 요약",s]].map(([a,b])=>a+"\t"+b).join("\n")}
function pdCell(c){const m=TABS[tab][0],o=pdOf(c,m),n=pdNeed(m),g=n.filter(k=>o[k]).length,al=o.memo&&o.memo.meta&&o.memo.meta.alert?'<span class="pn">확인 필요</span> ':"";return al+(g===n.length?'<span class="pk">완료</span>':`<span class="${g?"pw":"pn"}">${g}/${n.length}</span>`)}
async function pdOpen(c,m,k){const d=pdOf(c,m)[k],B=BUNDLE.B();let p=d&&d.meta&&d.meta.path;
  if(!p){const f=await B.list(c.id,`m/${m}/${k}`);if(f.length)p=`${c.id}/m/${m}/${k}/${f[f.length-1].name}`}
  if(!p)throw new Error("올린 파일이 없습니다");return B.open(c.id,p)}
function defaults(c,i=tab,to){const t=typeNo(c);/* 11/13 협회 질의응답: 11월 안에 선정되면 11월분을 12월에 소급 · 달이 지난 뒤 기록하면 다음 지급일·소급으로 채움 */
  const a=ac(c)||{},end=new Date(+TABS[i][0].slice(0,4),+TABS[i][0].slice(5,7),0,23,59),late=to!=null||stOf(c,i)==="back"||(new Date()>end&&TABS[i+1]),how=a.kind==="현금"?"현금 지급 (현금지급 사유서 첨부)":a.kind==="세대원"?`세대원(${a.rel||"가족"}) 명의 계좌이체`:"";
  return {case_id:c.id,season:"난방",month:TABS[i][0],amount:dueAt(c,i),paid_on:to!=null?TABS[to][3]:late?TABS[i+1][3]:TABS[i][3],method:t==="4"||a.kind==="현금"||a.kind==="세대원"?"기타":"대상자 명의 계좌이체",receipt:"미수취",energy:engOf(c.v_heating)||"",usage:"",note:`${TABS[i][1]}분 난방비 ${late?"소급 ":""}지급${how?" · "+how:""}`,kaswc:false}}
function listHTML(L){const S={n:0,sum:0,paid:0,norc:0,nokw:0,wt:0,bk:0};
  const tr=L.map(([c,r])=>{const p=rec(c),a=due(c),t=typeNo(c),st=stOf(c),cy=carry(c);if(st==="wait")S.wt++;if(st==="back"||cy)S.bk++;if(a&&st==="pay"){S.n++;S.sum+=(p&&p.amount!=null?+p.amount:a)+cy}
    /* 12/11: 이 달 지급이 아닌 가구(다음 달 소급·이 달 대상 아님)는 명단과 지급 시점만 보여 줌 */
    if(st==="back"||(a===0&&st==="pay")){const j=TABS.findIndex((x,k)=>k>tab&&dueAt(c,k)>0),lb=st==="back"?`<span class="pb bk">${TABS[tab+1][2]} 소급</span>`:`<span class="pb na">${j>0?TABS[j][2]+"부터 지급":"대상 아님"}</span>`;
      return `<tr class="py-off${sel===c.id?" on":""}" data-pc="${c.id}"><td>${lb}</td><td>${esc(c.household_code||"")}</td><td><b>${esc(r.elder_name)}</b>${(window.TELS?TELS.b(r):"")}</td><td>${t?t+"유형":"유형 미정"} · ${esc(c.v_household_size||"?")}인</td><td colspan="10"></td></tr>`}
    if(p&&p.paid_on)S.paid++;if(p&&p.receipt!=="수취")S.norc++;if(p&&!p.kaswc_at)S.nokw++;
    return `<tr class="${sel===c.id?"on":""}" data-pc="${c.id}"><td>${badge(c)}</td><td>${esc(c.household_code||"")}</td><td><b>${esc(r.elder_name)}</b>${(window.TELS?TELS.b(r):"")}</td><td>${t?t+"유형":"유형 미정"} · ${esc(c.v_household_size||"?")}인</td><td>${a===null?'<span class="pw">유형·인원 필요</span>':a===0?'<span class="pm">대상 월 아님</span>':st==="pay"?won(p&&p.amount!=null?p.amount:a)+(p&&p.amount!=null&&+p.amount!==a?' <span class="pw">계산과 다름</span>':"")+(cy?` <small class="pm">+ ${TABS[tab-1][1]}분 ${won(cy)}</small>`:""):`<span class="pm">(${won(a)}) ${st==="back"?TABS[tab+1][2]+"에 지급":"합계 제외"}</span>`}</td>
    <td>${p&&p.paid_on?esc(p.paid_on.slice(5).replace("-","/")):""}</td><td>${p?esc(p.method||""):""}</td><td>${t==="4"?'<span class="pm">필요 없음</span>':acM(c)}</td><td>${p?(p.receipt==="수취"?'<span class="pk">수취</span>':'<span class="pn">미수취</span>')+(p.receipt!==autoRc(c,TABS[tab][0])?' <span class="pw">서류와 다름</span>':""):""}</td><td>${st==="pay"&&p&&p.paid_on?pdCell(c):""}</td><td>${p?esc(p.energy||""):""}</td><td>${p?esc(p.usage||""):""}</td><td>${p?(p.kaswc_at?'<span class="pk">입력 완료</span>':'<span class="pw">입력 전</span>'):""}</td><td>${window.CHK?esc(CHK.forPay(c.id,TABS[tab][0])||""):""}</td></tr>`}).join("");
  return `<div class="py-sum"><div>대상 가구<b>${L.length}</b></div><div>이번 달 지급 예정<b>${won(S.sum)}</b></div><div>협회 심사중<b class="pw">${S.wt}</b></div><div>소급 대상<b>${S.bk}</b></div><div>지급 기록<b class="pk">${S.paid}</b></div><div>수령증 미수취<b class="pn">${S.norc}</b></div><div>협회 입력 전<b class="pw">${S.nokw}</b></div></div>
  ${L.length?`<div class="py-tw"><table class="py-t"><tr><th>지급 구분</th><th>가구코드</th><th>대상자</th><th>유형·인원</th><th>이번 달 금액</th><th>지급일</th><th>지급 방식</th><th>계좌</th><th>수령증</th><th>월별 서류</th><th>주 사용처</th><th>사용량</th><th>협회 입력</th><th>온쿨체크</th></tr>${tr}</table></div>`:`<p class="py-e">${all?"표시할 가구가 없습니다.":"아직 ‘선정’ 단계인 가구가 없습니다. 사례판정 후 단계를 ‘선정’으로 바꾸면 여기에 나타납니다."}</p>`}`}
function dW(d){if(!d)return "지급 일자를 넣어 주세요";const t=new Date(),td=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`;if(d>td)return "오늘보다 뒤 날짜예요";
  const ok=[TABS[tab][3],TABS[tab+1]&&TABS[tab+1][3]].filter(Boolean),gap=Math.min(...ok.map(x=>Math.abs((new Date(d)-new Date(x))/864e5)));return gap>7?`정해진 지급일(${ok.map(x=>x.slice(5).replace("-","/")).join(" 또는 ")})과 ${Math.round(gap)}일 차이`:""}
let mExp="";function mW(v){return mExp&&v&&v!==mExp?`계좌 정보 기준은 ‘${esc(mExp)}’이에요`:""}
function formHTML(c,r){mExp=defaults(c).method;const p=Object.assign(defaults(c),rec(c)||{}),pp=rec(c)||{},t=typeNo(c);const rad=(n,L,v)=>L.map(x=>`<label><input type="radio" name="py_${n}" value="${esc(x)}"${x===v?" checked":""}> ${esc(x)}</label>`).join("");
  /* 12/9 화면 정리: 진행 단계 · 남은 일 · 지급 정보(왼쪽)/서류(오른쪽) · 아래 버튼 줄 */
  const m=TABS[tab][0],o=pdOf(c,m),n=pdNeed(m),got=n.filter(k=>o[k]).length,al=!!(o.memo&&o.memo.meta&&o.memo.meta.alert),md=d=>d?String(d).slice(5,10).replace("-","/"):"";
  const step=(ok,txt,cls)=>`<span class="py-st ${ok?"ok":cls||""}">${ok?"✓ ":""}${txt}</span>`,ar='<i class="py-ar" aria-hidden="true">›</i>';
  const todo=[...n.filter(k=>!o[k]).map(k=>(PDK.find(x=>x[0]===k)||[0,k])[1]+(k==="xfer"?" 올리기":" 받기")),...(al?["안심 체크 ‘확인 필요’ 살펴보기"]:[]),...(pp.id&&got===n.length&&!pp.docs_ok_at?["서류 확인 완료 누르기"]:[]),...(pp.id&&!pp.kaswc_at?["협회 사이트 입력"]:[])];
  const dueA=due(c),sa=pp.amount!=null&&pp.amount!==""?+pp.amount:null,amW=sa!=null&&dueA!=null&&sa!==dueA?`<small class="py-wn">계산 금액 ${won(dueA)}과 다름</small>`:"";
  const uA=autoUse(c,m),uV=pp.usage?pp.usage:uA,uW=!uV?'<small class="py-wn no">비어 있음 · 협회 입력 필수</small>':uA&&pp.usage&&nUse(pp.usage)!==nUse(uA)?`<small class="py-wn">고지서 값 ${esc(uA)}과 다름 <button type="button" class="py-unl" data-puse="${esc(uA)}">고지서 값으로</button></small>`:uA?'<small class="py-ok">고지서에서 가져옴</small>':"";
  const rA=autoRc(c,m),rW=pp.receipt&&pp.receipt!==rA?`<small class="py-wn">저장된 값 ‘${esc(pp.receipt)}’과 다름 · 저장하면 ‘${rA}’로 바뀜</small>`:rA==="수취"?'<small class="py-ok">수령증 서명 받음</small>':'<small class="py-wn">수령증 서명 파일 없음</small>';
  return `<div class="card py-f"><div class="py-fh"><div><b>${esc(c.household_code||"")} ${esc(r.elder_name)} · ${TABS[tab][1]} 기록</b><small>난방 · ${t?t+"유형":"유형 미정"} · ${esc(c.v_household_size||"?")}인 · 계산 금액 ${won(due(c))}</small>${(window.TELS?TELS.b(r):"")}</div><button type="button" class="sbtn" data-pclose>닫기</button></div>
  <div class="py-steps">${step(!!pp.paid_on,pp.paid_on?"지급 "+md(pp.paid_on):"지급 기록 전","")}${ar}${step(got===n.length,`서류 ${got}/${n.length}`,got?"wt":"no")}${ar}${step(!!pp.docs_ok_at,pp.docs_ok_at?"담당자 확인":"담당자 확인 전","")}${ar}${step(!!pp.kaswc_at,pp.kaswc_at?"협회 입력":"협회 입력 전","")}</div>
  ${todo.length?`<div class="py-todo"><b>남은 일</b> ${todo.map(esc).join(" · ")}</div>`:'<div class="py-todo done"><b>모두 끝났어요</b></div>'}
  <div class="py-cols"><div class="py-g"><b class="py-h">지급 정보</b>
  <div class="py-2"><div class="py-fl"><span>지원 금액(원) <button type="button" class="py-unl" data-punl="amount">직접 고치기</button></span><input id="py_amount" inputmode="numeric" readonly value="${esc(p.amount??"")}">${amW}</div>
  <label class="py-fl"><span>지급 일자</span><input type="date" id="py_paid_on" value="${esc(p.paid_on||"")}"><small class="py-wn" id="py_dw">${dW(p.paid_on)}</small></label></div>
  <label class="py-fl" id="py_arw" hidden><span>금액 고친 사유 (필수)</span><input id="py_areason" maxlength="100" placeholder="예) 가구원 수 변동, 소급분 합산"></label>
  <div class="py-fl"><span>지급 방식</span><div class="py-r">${rad("method",MTH,p.method)}</div><small class="py-wn" id="py_mw">${mW(p.method)}</small></div>
  <div class="py-fl"><span>주 사용처</span><div class="py-r">${rad("energy",ENG,p.energy)}</div></div>
  <div class="py-2"><div class="py-fl"><span>에너지 사용량 ${uA?'<button type="button" class="py-unl" data-punl="usage">직접 고치기</button>':""}</span><input id="py_usage" maxlength="40" placeholder="예) 310 kWh, 48 m³"${uA?" readonly":""} value="${esc(uV)}">${uW}</div>
  <div class="py-fl"><span>수령증 수취 <small class="py-au">서류 기준 자동</small></span><div class="py-r py-lk">${rad("receipt",["수취","미수취"],rA).replace(/<input /g,"<input disabled ")}</div>${rW}</div></div>
  <label class="py-fl"><span>지원 상세 내용</span><input id="py_note" maxlength="300" value="${esc(p.note||"")}"></label>
  <small class="py-who">지원 대상 월 ${TABS[tab][0].replace("-","년 ")}월 · 수행 담당자 ${esc(ME())}</small></div>
  ${pdHTML(c)}</div>
  <div class="py-a py-foot"><label class="py-kw"><input type="checkbox" id="py_kwc"${p.kaswc_at?" checked":""}> 협회 사이트에 입력 완료${p.kaswc_at?` <small>(${esc(String(p.kaswc_at).slice(0,10))})</small>`:""}</label><span class="msg">${esc(msg)}</span><span class="py-btns"><button type="button" class="sbtn" data-prc>수령증 출력</button><button type="button" class="sbtn" data-pcopy>협회 입력용 복사</button><button type="button" class="sbtn pri" data-psave>저장</button></span></div></div>`}
function pdHTML(c){const m=TABS[tab][0],o=pdOf(c,m),n=pdNeed(m),md2=d=>d?String(d).slice(5,10).replace("-","/"):"";
  const pp=rec(c)||{},rv=pp.id?`<div class="py-pdr py-rv"><span class="py-pl">담당자 확인<small>${pp.docs_ok_at?md2(pp.docs_ok_at)+" "+esc(pp.docs_ok_by||"")+(TK.some(k=>o[k]&&String(o[k].at)>String(pp.docs_ok_at))?' · <span class="pw">확인 뒤 새로 올라옴</span>':""):"서류를 다 본 뒤 눌러 주세요"}</small></span><span class="py-c ${pp.docs_ok_at?"ok":"wt"}">${pp.docs_ok_at?"확인 완료":"확인 전"}</span><span>${pp.docs_ok_at?'<button type="button" class="sbtn" data-qundo>확인 취소</button>':`<button type="button" class="sbtn pri" data-qok="${c.id}|${m}">서류 확인 완료</button>`}</span></div>`:"";
  return `<div class="py-pd"><b class="py-h">${TABS[tab][1]}분 서류</b>${PDK.map(([k,l])=>{const d=o[k],req=n.includes(k),none=d&&d.meta&&d.meta.none,alert=k==="memo"&&d&&d.meta&&d.meta.alert;
    const info=d?(none?"사유: "+esc(d.meta.reason||"")+(d.meta.usage?" · 사용량 "+esc(d.meta.usage):"")+" · ":"")+(k==="rcpt"&&d.meta&&d.meta.rel&&d.meta.rel!=="본인"?`대리(${esc(d.meta.who||d.meta.rel)}) · `:"")+(k==="bill"&&d.meta&&d.meta.usage?esc(d.meta.usage)+" · ":"")+(k==="memo"&&d.meta?esc(d.meta.chk?chkSum(d.meta):String(d.meta.text||"").slice(0,60))+" · ":"")+md2(d.at)+" "+esc(d.by||""):(req?"필수":"선택");
    const sig=k==="memo"&&d&&d.meta&&typeof d.meta.sig==="string"&&d.meta.sig.startsWith("data:image/png;base64,")?`<img class="py-sig" alt="확인자 서명" src="${esc(d.meta.sig)}">`:"";
    const chip=d?(alert?'<span class="py-c wt">확인 필요</span>':none?'<span class="py-c wt">없음</span>':'<span class="py-c ok">받음</span>'):(req?'<span class="py-c no">아직</span>':'<span class="py-c">선택</span>');
    return `<div class="py-pdr"><span class="py-pl">${l}<small${!d&&req?' class="pn"':""}>${info}</small></span>${sig}${chip}<span>${d&&k!=="memo"?`<button type="button" class="sbtn" data-pdv="${k}">보기</button>`:""}${d&&k==="memo"&&d.meta&&d.meta.chk?`<button type="button" class="sbtn" data-pdchk>문장 복사</button>`:""}${k==="xfer"?`<label class="sbtn">${d?"다시 올리기":"올리기"}<input type="file" accept="image/*,application/pdf" data-pdx hidden></label>`:""}${d?(PDEL===k?`<button type="button" class="sbtn" data-pddelno>취소</button><button type="button" class="sbtn dz" data-pddelok="${k}">지우기 확인</button>`:`<button type="button" class="sbtn" data-pddel="${k}">지우기</button>`):""}</span></div>`}).join("")}${rv}</div>`}
function formVal(c){const v=n=>(document.querySelector(`input[name="py_${n}"]:checked`)||{}).value||"";
  return {case_id:c.id,season:"난방",month:TABS[tab][0],amount:String($("#py_amount").value).replace(/[^0-9]/g,""),amtUnl:!$("#py_amount").readOnly,paid_on:$("#py_paid_on").value,method:v("method"),receipt:v("receipt"),energy:v("energy"),usage:$("#py_usage").value.trim(),note:$("#py_note").value.trim(),kaswc:$("#py_kwc").checked}}
function kwText(c,p){return [["지원 구분","난방"],["지원 대상 월",TABS[tab][0].replace("-","년 ")+"월"],["지원 금액",String(p.amount||"")],["지급 일자",p.paid_on||""],["지급 방식",p.method||""],["수령증 수취 여부",p.receipt||""],["에너지 비용 주 사용처",p.energy||""],["에너지 사용량",p.usage||""],["지원 상세 내용",p.note||""],["수행 담당자",ME()]].map(([a,b])=>a+"\t"+b).join("\n")}
/* 먼저 확인할 서류 (12/1): 추천 선생님이 올린 월별 서류를 확인할 순서대로 맨 위 카드로 · 4종이 다 오거나 안심 체크 '확인 필요'면 휴대폰 알림(DB 트리거) */
const TK=["rcpt","bill","paid","memo"],QO={alert:0,ready:1,wip:2,done:3};let qMore=false;
const qago=t=>{const d=new Date(t),n=new Date(),hm=d.toTimeString().slice(0,5);return isNaN(d)?"":d.toDateString()===n.toDateString()?"오늘 "+hm:(d.getMonth()+1)+"/"+d.getDate()+" "+hm};
const payOf=(cid,m)=>PAYS.find(x=>x.case_id===cid&&x.month===m&&x.season==="난방")||{};
function queue(){const G={};PDOCS.forEach(d=>{if(!TK.includes(d.kind))return;const k=d.case_id+"|"+d.month;(G[k]=G[k]||{cid:d.case_id,m:d.month,o:{}}).o[d.kind]=d});
  const C={},M={};GC().forEach(c=>C[c.id]=c);GR().forEach(x=>M[x.id]=x);
  return Object.values(G).map(g=>{const c=C[g.cid];if(!c)return null;const r=M[c.referral_id]||{};if(r.is_test)return null;
    const ds=Object.values(g.o),last=ds.reduce((a,d)=>String(d.at||"")>String(a.at||"")?d:a,{}),n=ds.length,p=payOf(c.id,g.m),ok=!!p.docs_ok_at&&String(p.docs_ok_at)>=String(last.at||""),al=!!(g.o.memo&&g.o.memo.meta&&g.o.memo.meta.alert);
    return {c,r,m:g.m,o:g.o,n,last,p,al,st:ok?"done":al?"alert":n>=4?"ready":"wip"}}).filter(Boolean)
   .sort((a,b)=>QO[a.st]-QO[b.st]||String(b.last.at||"").localeCompare(String(a.last.at||"")))}
const mLab=m=>((TABS.find(t=>t[0]===m)||[0,m])[1]);
function qCard(q){
  return `<article class="qc q-${q.st}"><div class="qh"><span class="qb">${q.st==="alert"?"확인 필요":q.st==="ready"?"확인 대기":q.st==="wip"?"올리는 중 "+q.n+"/4":"확인 끝"}</span><b>${esc(q.c.household_code||"")} ${esc(q.r.elder_name||"")}</b><small>${esc(mLab(q.m))}분</small>${(window.TELS?TELS.b(q.r):"")}</div>
  <div class="qd">${PDK.filter(([k])=>TK.includes(k)).map(([k,l])=>{const d=q.o[k],no=d&&d.meta&&d.meta.none;return `<span class="${d?(no?"nn":"y"):"x"}">${d?(no?"없음":"✓"):"–"} ${l}</span>`}).join("")}</div>
  ${q.al?`<p class="qa">${esc(chkSum(q.o.memo.meta)||"안심 체크에 ‘확인 필요’ 표시")}</p>`:""}
  <div class="qf"><small>${esc(q.last.by||"")} · ${qago(q.last.at)}</small><span><button type="button" class="sbtn" data-qopen="${q.c.id}|${q.m}">열기</button>${q.st==="alert"||q.st==="ready"?`<button type="button" class="sbtn pri" data-qok="${q.c.id}|${q.m}">확인 완료</button>`:""}</span></div></article>`}
function qHTML(){const Q=queue(),cnt=s=>Q.filter(q=>q.st===s).length,top=Q.filter(q=>q.st==="alert"||q.st==="ready"),wip=Q.filter(q=>q.st==="wip"),sh=qMore?top:top.slice(0,6);
  if(!Q.length)return `<section class="qbox"><div class="qtop"><b>먼저 확인할 서류</b><small>추천 선생님이 월별 서류를 올리면 여기 맨 위에 카드로 떠요.</small></div></section>`;
  return `<section class="qbox"><div class="qtop"><b>먼저 확인할 서류</b><span class="qn"><i class="a">확인 필요 ${cnt("alert")}</i><i class="r">확인 대기 ${cnt("ready")}</i><i class="w">올리는 중 ${wip.length}</i><i class="d">확인 끝 ${cnt("done")}</i></span></div>
  ${top.length?`<div class="qgrid">${sh.map(qCard).join("")}</div>${top.length>6?`<button type="button" class="sbtn" data-qmore>${qMore?"접기":"카드 "+(top.length-6)+"장 더 보기"}</button>`:""}`:'<p class="qe">지금 확인할 카드가 없어요. 4종이 다 올라오거나 안심 체크에 ‘확인 필요’가 있으면 여기에 떠요.</p>'}
  ${wip.length?`<details class="qwip"><summary>올리는 중 ${wip.length}가구 · 서류 4종 중 일부만 올라옴</summary><div class="qgrid">${wip.map(qCard).join("")}</div></details>`:""}</section>`}
function qBadge(){const b=$("#vt-pay");if(!b)return;const n=queue().filter(q=>q.st==="alert"||q.st==="ready").length;b.innerHTML="선정 이후 기록"+(n?` <i class="qcnt">${n}</i>`:"")}
async function docsOk(cid,m,ok){const n=await R("oncool_ed_pay_docs_ok",{p_token:T(),p_case:cid,p_month:m,p_ok:ok});const i=PAYS.findIndex(x=>x.id===n.id);if(i<0)PAYS.push(n);else PAYS[i]=n}
function openAt(cid,m){const i=TABS.findIndex(t=>t[0]===m);if(i>=0)tab=i;if(!rows().some(([c])=>c.id===cid))all=true;sel=cid;msg="";paint();const tr=document.querySelector(`[data-pc="${cid}"]`);if(tr)tr.scrollIntoView({block:"nearest"})}
async function openCase(cid,m){if(!T())return;show(true);await Promise.all([load(),window.CHK?CHK.ensure().catch(()=>{}):0]);if(!m){const ms=PDOCS.filter(d=>d.case_id===cid).map(d=>d.month).sort();m=ms[ms.length-1]||TABS[tab][0]}openAt(cid,m)}
let drSel=null;function paint(){const v=$("#vw-pay");if(!v)return;const L=rows(),cur=L.find(([c])=>c.id===sel);qBadge();const od=$(".py-dr"),ds=od&&drSel===sel?od.scrollTop:0;
  v.innerHTML=`${qHTML()}<div class="py-top"><div class="py-tabs">${TABS.map((t,i)=>`<button type="button" data-ptab="${i}" class="${i===tab?"on":""}">${t[1]} (${t[2]} 지급)</button>`).join("")}</div>
   <label class="py-all"><input type="checkbox" id="py_all"${all?" checked":""}> 선정 전 가구도 미리 보기</label></div>
   ${listHTML(L)}
   <div class="py-a"><button type="button" class="sbtn" data-pbulk>이번 달 지급 기록 일괄 만들기</button><button type="button" class="sbtn" data-pcsv>지급 명단 엑셀 받기</button><button type="button" class="sbtn" data-prcall>수령증 일괄 출력</button><span class="msg">${cur?"":esc(msg)}</span></div>
   <p class="hint">금액은 유형·가구원 수·지원 시작 월로 자동 계산합니다(천 원 단위 올림, 마지막 달 잔액).<br>가구를 누르면 오른쪽에 협회 실적 입력과 같은 순서의 기록 창이 열립니다(Esc로 닫기).</p>
   ${cur?`<aside class="py-dr" aria-label="${esc(cur[1].elder_name||"")} 기록">${formHTML(cur[0],cur[1])}</aside>`:""}`;
  v.classList.toggle("dr-on",!!cur);drSel=cur?sel:null;const nd=$(".py-dr");if(nd&&ds)nd.scrollTop=ds}
function csv(L){const h=["가구코드","성명","생년월일","유형","가구원수","지원 대상 월","지원 금액","지급 일자","지급 방식","은행","계좌번호","예금주","계좌 확인","수령증","주 사용처","에너지 사용량"];
  const q=s=>`"${String(s??"").replace(/"/g,'""')}"`;
  const E=[];L.forEach(([c,r])=>{if(carry(c))E.push([c,r,tab-1]);if(due(c)&&stOf(c)==="pay")E.push([c,r,tab])});
  const body=E.map(([c,r,i])=>{const p=recAt(c,i)||{};return [c.household_code,r.elder_name,c.v_birth||b8(r.birth),typeNo(c)?typeNo(c)+"유형":"",c.v_household_size,TABS[i][0],p.amount??dueAt(c,i),p.paid_on||TABS[tab][3],p.method||"",(ac(c)||{}).bank||"",(ac(c)||{}).no?`="${ac(c).no}"`:"",(ac(c)||{}).holder||"",(ac(c)||{}).st||"",p.receipt||"",p.energy||"",p.usage||""].map(q).join(",")});
  const blob=new Blob(["﻿"+[h.map(q).join(",")].concat(body).join("\r\n")],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`온앤쿨_지급명단_${TABS[tab][0]}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
/* 수령증: 협회 별첨 1 원본(별첨문서_261106.hwp) 문구·순서·표 그대로, 빈칸만 채움 */
const RCSS=`@font-face{font-family:"AnxB";src:local("휴먼명조"),local("HumanMyeongjo"),local("함초롬바탕"),local("HCR Batang"),local("HCRBatang"),local("바탕"),local("Batang")}
@font-face{font-family:"AnxT";src:local("HY헤드라인M"),local("HYHeadLine-Medium"),local("HYHeadLine M"),local("Malgun Gothic Bold"),local("MalgunGothicBold"),local("맑은 고딕 Bold")}
@page{size:A4;margin:20mm 21mm 15mm}*{box-sizing:border-box}body{margin:0;color:#000;font-family:"AnxB","Nanum Myeongjo",serif;font-size:15pt;line-height:1.6}
.ax{width:168mm;margin:0 auto}.ax+.ax{break-before:page}.ax p{margin:0;min-height:1.6em}.tag{font-size:13pt}
.ttl{width:100%;border-collapse:collapse}.ttl td{padding:0;border:0}.bar1{height:2.3mm;background:linear-gradient(90deg,#ff843a,#ffceb0)}.bar2{height:2.8mm;background:linear-gradient(90deg,#ff843a,#ffceb0)}
.ttl .t{height:14.3mm;text-align:center;font-family:"AnxT","Malgun Gothic",sans-serif;font-size:20pt;line-height:1.3;padding:1.5mm 0}
.sec{font-weight:700}.c{text-align:center}
.tb{width:100%;border-collapse:collapse;table-layout:fixed;border:.5mm double #000}.tb td{width:50%;height:13mm;border:.12mm solid #000;text-align:center;vertical-align:middle;padding:0 2mm}.tb .h{font-weight:700}
.ck{position:relative;display:inline-block}.ck:after{content:"";position:absolute;left:-1.6mm;right:-1.6mm;top:-1mm;bottom:-1mm;border:.45mm solid #000;border-radius:50%}
.bar{position:sticky;top:0;background:#fffbe8;border-bottom:1px solid #e6d58a;padding:8px 12px;font:13px sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between}.bar button{font:inherit;padding:6px 14px;border-radius:8px;border:1px solid #333;background:#111;color:#fff}
@media print{.bar{display:none}}`;
function rcPage(c,r,sig){const p=rec(c)||{},amt=p.amount??due(c),birth=dot(c.v_birth||b8(r.birth));
  return `<div class="ax"><p class="tag">[별첨 1]</p><p class="tag"></p>
  <table class="ttl"><tr><td class="bar1"></td></tr><tr><td class="t">온(溫) 앤 쿨(cool) 사업<br>냉·난방비 수령증</td></tr><tr><td class="bar2"></td></tr></table>
  <p></p><p>&nbsp;&nbsp;본인은 ‘온(溫) 앤 쿨(cool)’ 사업 참여 지원가구의 가구원으로서 기관으로부터 아래와 같이 본 사업 참여에 따른 냉·난방비 지원을 받았음을 확인합니다.</p><p></p>
  <p class="sec">□ 수 령 인</p><p></p>
  <table class="tb"><tr><td class="h">성&nbsp;&nbsp;&nbsp;&nbsp;명</td><td>${esc(r.elder_name)}</td></tr><tr><td class="h">생년월일</td><td>${birth||"0000. 00. 00."}</td></tr></table>
  <p></p><p class="sec">□ 지원내역</p><p></p>
  <table class="tb"><tr><td class="h">지원구분</td><td>냉방비 / <span class="ck">난방비</span></td></tr><tr><td class="h">수 령 일</td><td>${dot(p.paid_on||TABS[tab][3])}</td></tr><tr><td class="h">지원금액</td><td>${amt?Number(amt).toLocaleString("ko-KR")+"원":"000,000원"}</td></tr><tr><td class="h">지원기관</td><td>${ORG}</td></tr></table>
  <p></p><p></p><table class="tb"><tr><td class="h">서&nbsp;&nbsp;&nbsp;&nbsp;명</td><td>${sig&&sig.url?`<img src="${esc(sig.url)}" alt="서명" style="max-height:11mm;max-width:100%;vertical-align:middle">${sig.rel&&sig.rel!=="본인"?`<div style="font-size:9pt">대리 서명: ${esc(sig.who||sig.rel)}</div>`:""}`:""}</td></tr></table><p></p><p class="c">${ORG}</p></div>`}
async function printRc(L){L=L.filter(([c])=>due(c));if(!L.length){alert("이번 달 지급 대상 가구가 없습니다.");return}const w=window.open("","_blank");if(!w){alert("팝업이 차단되어 있습니다. 팝업을 허용해 주세요.");return}
  w.document.write("<p style='font-family:sans-serif;padding:20px'>서명을 불러오는 중…</p>");const m=TABS[tab][0],S={};
  await Promise.all(L.map(async([c])=>{const d=pdOf(c,m).rcpt;if(!d)return;try{S[c.id]={url:await pdOpen(c,m,"rcpt"),rel:d.meta&&d.meta.rel,who:d.meta&&d.meta.who}}catch(_){}}));
  w.document.open();w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>수령증 ${TABS[tab][1]}</title><style>${RCSS}</style></head><body><div class="bar"><span>${L.length}가구 · ${TABS[tab][1]} 난방비 수령증 · 서명 ${Object.keys(S).length}가구</span><button onclick="print()">인쇄</button></div>${L.map(([c,r])=>rcPage(c,r,S[c.id])).join("")}</body></html>`);w.document.close()}
async function save(p){const n=await R("oncool_ed_payment_save",{p_token:T(),p});const i=PAYS.findIndex(x=>x.id===n.id);if(i<0)PAYS.push(n);else PAYS[i]=n;return n}
function show(on){const v=$("#vw-pay"),b=$("#vt-pay");if(!v)return;v.hidden=!on;b.setAttribute("aria-selected",on);
  if(on){["#vt-ref","#vt-case","#vt-q"].forEach(s=>{const x=$(s);if(x)x.setAttribute("aria-selected",false)});["#vw-ref","#vw-case","#vw-q"].forEach(s=>{const x=$(s);if(x)x.hidden=true});msg="";paint();Promise.all([load(),window.CHK?CHK.ensure().catch(()=>{}):0]).then(paint)}}
function setup(){if($("#vt-pay"))return;const tabs=document.querySelector(".vtabs");if(!tabs)return;
  const b=document.createElement("button");b.type="button";b.setAttribute("role","tab");b.id="vt-pay";b.setAttribute("aria-selected","false");b.textContent="선정 이후 기록";tabs.appendChild(b);
  const v=document.createElement("div");v.id="vw-pay";v.hidden=true;$("#vw-ref").after(v);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sel&&!v.hidden&&$(".py-dr")){sel=null;msg="";paint()}});
  b.addEventListener("click",()=>{if(!T()){alert("편집 비밀번호로 들어와야 사용할 수 있습니다.");return}show(true)});
  tabs.addEventListener("click",e=>{const t=e.target.closest("[role=tab]");if(t&&t.id!=="vt-pay")show(false)},true);
  v.addEventListener("change",async e=>{if(e.target.id==="py_all"){all=e.target.checked;sel=null;paint();return}
    if(e.target.id==="py_paid_on"){const w=$("#py_dw");if(w)w.textContent=dW(e.target.value);return}
    if(e.target.name==="py_method"){const w=$("#py_mw");if(w)w.innerHTML=mW(e.target.value);return}
    if(e.target.matches("[data-pdx]")&&e.target.files[0]){const f=e.target.files[0],cur=rows().find(([c])=>c.id===sel);if(!cur)return;const m=TABS[tab][0];
      try{await BUNDLE.B().upload(cur[0].id,`m/${m}/xfer`,f,f.type||"application/pdf");await R("oncool_ed_pay_doc_mark",{p_token:T(),p_case:cur[0].id,p_month:m,p_kind:"xfer",p_meta:{name:f.name}});await load();msg="이체확인증을 올렸습니다."}catch(x){msg="올리지 못했습니다: "+x.message}paint()}});
  v.addEventListener("click",async e=>{const L=rows();
    if(e.target.closest("[data-qmore]")){qMore=!qMore;paint();return}
    const qo=e.target.closest("[data-qopen]");if(qo){const [cid,m]=qo.dataset.qopen.split("|");openAt(cid,m);return}
    const qk=e.target.closest("[data-qok]");if(qk){const [cid,m]=qk.dataset.qok.split("|");qk.disabled=true;try{await docsOk(cid,m,true);msg=sel===cid?"서류 확인 완료로 표시했습니다.":""}catch(x){alert("확인 처리하지 못했습니다: "+x.message)}paint();return}
    if(e.target.closest("[data-qundo]")&&sel){try{await docsOk(sel,TABS[tab][0],false);msg="확인을 취소했습니다."}catch(x){alert("취소하지 못했습니다: "+x.message)}paint();return}
    const tb=e.target.closest("[data-ptab]");if(tb){tab=+tb.dataset.ptab;msg="";paint();return}
    const r=e.target.closest("[data-pc]");if(r){sel=r.dataset.pc;msg="";PDEL="";paint();return}
    if(e.target.closest("[data-pclose]")){sel=null;msg="";paint();return}
    const cur=L.find(([c])=>c.id===sel);
    if(e.target.closest("[data-psave]")&&cur){const fv=formVal(cur[0]),dA=due(cur[0]),pm=e.target.closest(".py-foot").querySelector(".msg");
      if(fv.amtUnl&&fv.amount!==""&&dA!=null&&+fv.amount!==dA){const rs=$("#py_areason").value.trim();if(!rs){pm.textContent="금액을 계산 금액과 다르게 고치려면 사유를 적어 주세요.";$("#py_areason").focus();return}fv.note=(fv.note?fv.note+" · ":"")+`금액 조정(${won(dA)}→${won(+fv.amount)}): ${rs}`}
      if(!fv.amount){pm.textContent="지원 금액이 비어 있어요.";return}delete fv.amtUnl;e.target.disabled=true;try{await save(fv);msg="저장되었습니다."}catch(x){msg="저장하지 못했습니다: "+x.message}paint();return}
    const ul=e.target.closest("[data-punl]");if(ul){const k=ul.dataset.punl,i=$("#py_"+k);if(i){i.readOnly=false;i.focus();i.select&&i.select()}if(k==="amount"){const w=$("#py_arw");if(w)w.hidden=false}ul.remove();return}
    const us=e.target.closest("[data-puse]");if(us){const i=$("#py_usage");if(i)i.value=us.dataset.puse;us.parentNode.remove();return}
    if(e.target.closest("[data-prc]")&&cur){printRc([cur]);return}
    const pdd=e.target.closest("[data-pddel]");if(pdd&&cur){PDEL=pdd.dataset.pddel;msg=`${(PDK.find(x=>x[0]===PDEL)||[0,PDEL])[1]}을(를) 지울까요? ‘지우기 확인’을 누르면 지워지고 추천 선생님이 다시 올려야 해요.`;paint();return}
    if(e.target.closest("[data-pddelno]")){PDEL="";msg="";paint();return}
    const pdk=e.target.closest("[data-pddelok]");if(pdk&&cur){const k=pdk.dataset.pddelok,m=TABS[tab][0];pdk.disabled=true;
      try{await R("oncool_ed_pay_doc_unmark",{p_token:T(),p_case:cur[0].id,p_month:m,p_kind:k});await load();msg=`${(PDK.find(x=>x[0]===k)||[0,k])[1]}을(를) 지웠습니다.`+(k==="rcpt"?" 수령증은 ‘미수취’로 바뀌었어요.":"")}catch(x){msg="지우지 못했습니다: "+x.message}PDEL="";paint();return}
    if(e.target.closest("[data-pdchk]")&&cur){const d=pdOf(cur[0],TABS[tab][0]).memo;try{await navigator.clipboard.writeText(chkText(d.meta,d.by));msg="협회 모니터링 문장을 복사했습니다."}catch(_){msg="복사하지 못했습니다."}paint();return}
    const pv=e.target.closest("[data-pdv]");if(pv&&cur){const dd=pdOf(cur[0],TABS[tab][0])[pv.dataset.pdv];if(dd&&dd.meta&&dd.meta.chk&&dd.meta.path&&window.CHK&&CHK.view){CHK.view(cur[0].id,dd.meta.path);return}const w=window.open("","_blank");try{const u=await pdOpen(cur[0],TABS[tab][0],pv.dataset.pdv);if(w)w.location=u;else location.href=u}catch(x){if(w)w.close();msg=x.message;paint()}return}
    if(e.target.closest("[data-pcopy]")&&cur){const t=kwText(cur[0],formVal(cur[0]));try{await navigator.clipboard.writeText(t);msg="복사했습니다."}catch(_){msg="복사하지 못했습니다."}const m=e.target.parentNode.querySelector(".msg");if(m)m.textContent=msg;return}
    if(e.target.closest("[data-pcsv]")){csv(L);return}
    if(e.target.closest("[data-prcall]")){printRc(L.filter(([c])=>stOf(c)==="pay"));return}
    if(e.target.closest("[data-pbulk]")){const hold=c=>window.CHK&&CHK.forPay(c.id,TABS[tab][0])==="보류·재심",todo=L.filter(([c])=>due(c)&&stOf(c)==="pay"&&!rec(c)&&!hold(c)),back=L.filter(([c])=>carry(c)&&!recAt(c,tab-1)&&!hold(c));if(!todo.length&&!back.length){msg="새로 만들 기록이 없습니다.";paint();return}
      e.target.disabled=true;let ok=0,bk=0;for(const [c] of todo){try{await save(defaults(c));ok++}catch(_){}}for(const [c] of back){try{await save(defaults(c,tab-1,tab));bk++}catch(_){}}msg=`${ok}가구의 ${TABS[tab][1]} 지급 기록${bk?`, ${bk}가구의 ${TABS[tab-1][1]}분 소급 기록`:""}을 만들었습니다. 지급일·수령증을 확인해 주세요.`;paint()}});
  const st=document.createElement("style");st.textContent=`
#vw-pay{display:flex;flex-direction:column;gap:10px}.py-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.py-tabs{display:flex;gap:6px;flex-wrap:wrap}.py-tabs button{font:inherit;font-size:13px;font-weight:700;border-radius:999px;padding:6px 12px;background:var(--surface);border:1px solid var(--line);color:var(--mute);cursor:pointer}.py-tabs button.on{background:var(--pri);color:#fff;border-color:var(--pri)}
.py-all{display:flex;flex-direction:row!important;gap:6px;align-items:center;font-size:13px;font-weight:600}.py-all input,.py-kw input,.py-r input{-webkit-appearance:auto;appearance:auto;width:auto;accent-color:var(--pri)}
.py-sum{display:flex;gap:8px;flex-wrap:wrap}.py-sum div{background:var(--surface);border-radius:12px;padding:8px 14px;box-shadow:var(--lift);font-size:12.5px;color:var(--mute)}.py-sum b{display:block;font-size:18px;color:var(--ink)}
.py-tw{overflow-x:auto;background:var(--surface);border-radius:12px;box-shadow:var(--lift)}.py-t{border-collapse:collapse;width:100%;font-size:13px}.py-t th,.py-t td{padding:8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}.py-t th{font-size:12px;color:var(--mute)}.py-t tr[data-pc]{cursor:pointer}.py-t tr.on td{background:color-mix(in srgb,var(--pri) 10%,transparent)}
.pb{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700}.pb.ok{background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}.pb.wt{background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--amber)}.pb.bk{background:color-mix(in srgb,var(--pri) 12%,transparent);color:var(--pri)}
.pb.na{background:var(--bg);color:var(--mute);border:1px solid var(--line)}.py-off td{color:var(--mute)}
.py-pd{display:flex;flex-direction:column;min-width:0}.py-pdr{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:8px;align-items:center;font-size:13px;padding:8px 0;border-bottom:1px solid var(--line)}.py-pdr .sbtn{cursor:pointer;padding:5px 10px;font-size:12.5px}.py-sig{height:26px;vertical-align:middle;border:1px solid var(--line);border-radius:4px;background:#fff}
.py-pl{display:flex;flex-direction:column;font-weight:700;min-width:0}.py-pl small{font-weight:500;color:var(--mute);font-size:12px;overflow-wrap:anywhere}.py-pl small.pn{color:#c0392b}
.py-c{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--bg);color:var(--mute);white-space:nowrap}.py-c.ok{background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}.py-c.wt{background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--amber)}.py-c.no{background:color-mix(in srgb,#c0392b 12%,transparent);color:#c0392b}
.pk{color:var(--green);font-weight:700}.pn{color:#c0392b;font-weight:700}.pw{color:var(--amber);font-weight:700}.pm{color:var(--mute)}.py-e{color:var(--mute);margin:6px 2px}
.py-a{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.py-f{display:flex;flex-direction:column;gap:12px;max-width:980px}.py-fh{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.py-fh>div{display:flex;flex-direction:column;gap:2px}.py-fh b{font-size:16px}.py-fh small{color:var(--mute);font-size:12.5px}
.py-steps{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--bg)}.py-st{font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:var(--surface);color:var(--mute);border:1px solid var(--line)}.py-st.ok{color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,transparent)}.py-st.wt{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 45%,transparent)}.py-st.no{color:#c0392b;border-color:color-mix(in srgb,#c0392b 40%,transparent)}.py-ar{font-style:normal;color:var(--mute)}
.py-todo{font-size:13px;padding:8px 12px;border-radius:10px;background:color-mix(in srgb,#c0392b 8%,var(--surface));color:#c0392b}.py-todo b{margin-right:4px}.py-todo.done{background:color-mix(in srgb,var(--green) 10%,var(--surface));color:var(--green)}
.py-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px 22px;align-items:start}.py-h{font-size:14px;display:block;margin-bottom:2px}
.py-foot{position:sticky;bottom:0;background:var(--surface);border-top:1px solid var(--line);padding:10px 0 2px;z-index:2}.py-foot .msg{flex:1;font-size:12.5px;color:var(--mute)}.py-btns{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
.py-g{display:flex;flex-direction:column;gap:10px;font-size:13.5px;min-width:0}.py-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.py-fl{display:flex;flex-direction:column;gap:4px;margin:0;min-width:0}.py-fl>span{color:var(--mute);font-weight:700;font-size:12.5px}.py-g input:not([type=radio]){width:100%;min-width:0;box-sizing:border-box;font:inherit}.py-who{color:var(--mute);font-size:12px}
.py-r{display:flex;gap:6px;flex-wrap:wrap}.py-r label{display:flex;flex-direction:row!important;align-items:center;gap:5px;font-weight:600;margin:0;font-size:13px;padding:6px 11px;border:1px solid var(--line);border-radius:8px;cursor:pointer;background:var(--surface)}.py-r label:has(input:checked){border-color:var(--pri);background:color-mix(in srgb,var(--pri) 10%,transparent);color:var(--pri)}.py-r input{position:absolute;opacity:0;width:1px;height:1px}.py-r label:has(input:focus-visible){outline:2px solid var(--pri);outline-offset:1px}.py-kw{display:flex;flex-direction:row!important;align-items:center;gap:6px;font-weight:700;margin:0;font-size:13.5px}
@media(max-width:700px){.py-2{grid-template-columns:1fr}.py-pdr{grid-template-columns:minmax(0,1fr) auto}.py-pdr>.py-sig{display:none}}
.qbox{background:var(--surface);border-radius:14px;box-shadow:var(--lift);padding:12px 14px;display:flex;flex-direction:column;gap:10px;border-top:3px solid var(--pri)}
.qtop{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px}.qtop>b{font-size:16px}.qtop small{color:var(--mute);font-size:12.5px}
.qn{display:flex;gap:6px;flex-wrap:wrap}.qn i{font-style:normal;font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;background:var(--bg)}.qn .a{color:#c0392b}.qn .r{color:var(--pri)}.qn .w{color:var(--amber)}.qn .d{color:var(--green)}
.qgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.qc{border:1px solid var(--line);border-left:4px solid var(--pri);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;font-size:13px;min-width:0}
.qc.q-alert{border-left-color:#c0392b;background:color-mix(in srgb,#c0392b 5%,var(--surface))}.qc.q-wip{border-left-color:var(--amber)}.qc.q-done{border-left-color:var(--green)}
.qh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.qh small{color:var(--mute)}.qb{font-size:11.5px;font-weight:700;border-radius:6px;padding:1px 7px;color:#fff;background:var(--pri)}.q-alert .qb{background:#c0392b}.q-wip .qb{background:var(--amber)}.q-done .qb{background:var(--green)}
.qd{display:flex;flex-wrap:wrap;gap:4px}.qd span{font-size:11.5px;border-radius:6px;padding:1px 6px;background:var(--bg);color:var(--mute)}.qd .y{color:var(--green);font-weight:700}.qd .nn{color:var(--amber);font-weight:700}
.qa{margin:0;font-size:12px;color:#c0392b;font-weight:600}
.qf{display:flex;justify-content:space-between;align-items:center;gap:6px}.qf small{color:var(--mute);font-size:11.5px}.qf span{display:flex;gap:4px}
.qe{margin:0;color:var(--mute);font-size:13px}.qwip summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--mute)}.qwip[open] summary{margin-bottom:8px}
.qcnt{font-style:normal;display:inline-block;min-width:18px;padding:0 5px;border-radius:999px;background:#c0392b;color:#fff;font-size:11px;line-height:18px;text-align:center;margin-left:2px}
.py-rv{border-bottom:none}
.sbtn.dz{background:#c0392b;border-color:#c0392b;color:#fff}
.py-dr{position:fixed;top:0;right:0;bottom:0;width:min(760px,100vw);z-index:60;overflow-y:auto;overscroll-behavior:contain;background:var(--surface);box-shadow:-14px 0 36px rgba(0,0,0,.18);border-left:1px solid var(--line);padding:16px 18px 0;padding-top:max(16px,env(safe-area-inset-top,0px))}
.py-dr .py-f{box-shadow:none;border:0;border-radius:0;background:transparent;padding:0;margin:0;max-width:none}.py-dr .py-foot{padding-bottom:12px}
@media(min-width:1200px){.py-dr{width:min(760px,54vw)}#vw-pay.dr-on{margin-right:min(760px,54vw)}}
.py-unl{font:inherit;font-size:11.5px;font-weight:700;color:var(--pri);background:none;border:1px solid color-mix(in srgb,var(--pri) 40%,transparent);border-radius:6px;padding:0 6px;margin-left:4px;cursor:pointer}
.py-g input[readonly]{background:var(--bg);color:var(--ink);cursor:default}.py-wn{color:var(--amber);font-size:12px;font-weight:600}.py-wn.no{color:#c0392b}.py-ok{color:var(--green);font-size:12px}.py-au{color:var(--mute);font-weight:500;font-size:11.5px}
.py-lk label{cursor:default;opacity:.85}.py-lk label:not(:has(input:checked)){opacity:.45}`;document.head.appendChild(st)}
return {open:openCase,async prime(){if(!T())return;try{await load();qBadge()}catch(_){}},hook(rpcS,tok,getCases,getRows,me){R=rpcS;T=tok;GC=getCases;GR=getRows;ME=me||(()=>"");if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup()}};
})();
