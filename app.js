const STORAGE_KEY = 'debtFreeWinterMission_v1';
const rupiah = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);
const months = ['Januari','Februari','Maret','April','Mei','Juni'];
const shortMonths = ['JAN','FEB','MAR','APR','MEI','JUN'];
const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const iso = (y,m,d) => `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const formatDate = s => new Date(`${s}T12:00:00`).toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'});
const defaults = {salary:2000000,expenses:300000,daily:35000,reminderTime:'20:00',notifications:false,paid:{},customDates:{},deposits:{},habits:{}};
let state = loadState();
let selectedMonth = 0;
let swRegistration = null;
let toastTimer;
function loadState(){try{return {...defaults,...JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')};}catch{return {...defaults};}}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}

function buildPayments(){
  const p=[]; let id=0;
  const add=(platform,label,amount,date,meta={})=>{const key=`pay-${++id}`;p.push({id:key,platform,label,amount,date,baseDate:date,...meta});};
  // Indodana: nominal Rp125.000 cicilan kedua sementara dipasang 28 Februari karena 30 Februari tidak ada.
  add('INDODANA','Cicilan Rp167.000 · 1/2',167000,iso(2027,2,17));
  add('INDODANA','Cicilan Rp167.000 · 2/2',167000,iso(2027,3,17));
  [1,2,3,4].forEach((n)=>add('INDODANA',`Cicilan Rp676.000 · ${n}/4`,676000,iso(2027,n,27)));
  add('INDODANA','Cicilan Rp125.000 · 1/2',125000,iso(2027,1,30));
  add('INDODANA','Cicilan Rp125.000 · 2/2 · TANGGAL PERLU KONFIRMASI',125000,iso(2027,2,28),{provisional:true});
  // Spinjam installment series.
  [1,2].forEach((m,n)=>add('SPINJAM','Cicilan Rp263.572 · '+n+'/2',263572,iso(2027,m,1)));
  [1,2,3,4].forEach((m,n)=>add('SPINJAM','Cicilan Rp109.822 · '+n+'/4 (tgl 1)',109822,iso(2027,m,1)));
  [1,2,3,4,5].forEach((m,n)=>add('SPINJAM','Cicilan Rp219.644 · '+n+'/5 (tgl 15)',219644,iso(2027,m,15)));
  [1,2,3,4,5].forEach((m,n)=>add('SPINJAM','Cicilan Rp109.822 · '+n+'/5 (tgl 20)',109822,iso(2027,m,20)));
  add('SPINJAM','Cicilan Rp309.082 · 1/1',309082,iso(2027,1,21));
  [1,2,3,4,5,6].forEach((m,n)=>add('SPINJAM','Cicilan Rp109.822 · '+n+'/6 (tgl 23)',109822,iso(2027,m,23)));
  [1,2,3,4,5,6].forEach((m,n)=>add('SPINJAM','Cicilan Rp109.822 · '+n+'/6 (tgl 24)',109822,iso(2027,m,24)));
  [1,2,3,4,5,6].forEach((m,n)=>add('SPINJAM','Cicilan Rp175.715 · '+n+'/6',175715,iso(2027,m,26)));
  // SPayLater
  [716949,559331,406792,287822,129017].forEach((amount,i)=>add('SPAYLATER',`Tagihan SPayLater · ${i+1}/5`,amount,iso(2027,i+2,1)));
  return p;
}
let payments=buildPayments();
function paymentDate(p){return state.customDates[p.id]||p.date;}
function isPaid(p){return !!state.paid[p.id];}
function getAllTotal(){return payments.reduce((s,p)=>s+p.amount,0);}
function getPaidTotal(){return payments.reduce((s,p)=>s+(isPaid(p)?p.amount:0),0);}
function monthPayments(m){return payments.filter(p=>{const d=paymentDate(p).split('-').map(Number);return d[0]===2027&&d[1]===m+1;}).sort((a,b)=>paymentDate(a).localeCompare(paymentDate(b))||a.platform.localeCompare(b.platform));}
function monthlyDue(m){return monthPayments(m).reduce((s,p)=>s+p.amount,0);}
function dailyTargetForMonth(m){return state.daily*new Date(2027,m+1,0).getDate();}
function monthlyFund(m){return Math.max(0,state.salary-state.expenses)+dailyTargetForMonth(m);}
function forecast(){let balance=0;return months.map((name,m)=>{balance+=monthlyFund(m)-monthlyDue(m);return {name,due:monthlyDue(m),fund:monthlyFund(m),balance};});}
function renderDashboard(){
  const total=getAllTotal(),paid=getPaidTotal(),count=payments.filter(isPaid).length,pct=total?Math.round(paid/total*100):0;
  $('#totalDebt').textContent=rupiah(total);$('#paidCount').textContent=`${count} / ${payments.length}`;$('#progressPercent').textContent=`${pct}%`;$('#progressFill').style.width=`${pct}%`;$('#paidAmount').textContent=`${rupiah(paid)} dibayar`;$('#remainingAmount').textContent=`${rupiah(total-paid)} tersisa`;
  $('#todayDate').textContent=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('#dailyTargetLabel').textContent=rupiah(state.daily);$('#dailyRuleText').textContent=`${rupiah(state.daily)} / hari`;
  const savedToday=Number(state.deposits[todayISO()]||0);const savedTotal=Object.values(state.deposits).reduce((sum,value)=>sum+(Number(value)||0),0);const savedDays=Object.keys(state.deposits).length;$('#savingStatus').textContent=savedToday?`Setoran hari ini tercatat: ${rupiah(savedToday)}.`:'Belum ada setoran tercatat hari ini.';$('#savingTotal').textContent=`Akumulasi setoran: ${rupiah(savedTotal)} · ${savedDays} hari tercatat`;
  const next=payments.filter(p=>!isPaid(p)).sort((a,b)=>paymentDate(a).localeCompare(paymentDate(b)))[0];
  if(next){const d=paymentDate(next);$('#nextPayment').innerHTML=`<strong>${rupiah(next.amount)}</strong><span>${next.platform} · ${next.label}</span>`;const days=Math.ceil((new Date(`${d}T00:00:00`)-new Date(`${todayISO()}T00:00:00`))/86400000);$('#nextCountdown').textContent=days<0?`${Math.abs(days)} HARI TERLEWAT`:days===0?'JATUH TEMPO HARI INI':`${days} HARI LAGI`;}
  else{$('#nextPayment').innerHTML='<strong>ALL CLEAR!</strong><span>Semua cicilan dalam daftar sudah ditandai lunas.</span>';$('#nextCountdown').textContent='MISSION COMPLETE';}
}
function renderMonthTabs(){
  $('#monthTabs').innerHTML=months.map((m,i)=>`<button class="month-tab ${i===selectedMonth?'active':''}" role="tab" aria-selected="${i===selectedMonth}" data-month="${i}">${shortMonths[i]}</button>`).join('');
  $('#monthTabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selectedMonth=Number(b.dataset.month);renderMonthTabs();renderMonth();}));
}
function renderMonth(){
  const list=monthPayments(selectedMonth),total=list.reduce((s,p)=>s+p.amount,0),paid=list.filter(isPaid).reduce((s,p)=>s+p.amount,0),fund=monthlyFund(selectedMonth);
  $('#monthSummary').innerHTML=`<div><div class="month-name">${months[selectedMonth]} 2027</div><div class="month-meta">${list.filter(isPaid).length} dari ${list.length} pembayaran selesai · ${rupiah(paid)} sudah dibayar</div></div><div><div class="month-total">${rupiah(total)}</div><div class="month-meta">Total kewajiban bulan ini</div></div><div class="month-fund">TARGET DANA BULANAN<br><b style="color:var(--ink);font-size:13px">${rupiah(fund)}</b><br>Proyeksi selisih: <b style="color:${fund+carryIn(selectedMonth)-total>=0?'var(--green)':'var(--red)'}">${rupiah(fund+carryIn(selectedMonth)-total)}</b></div>`;
  if(!list.length){$('#paymentList').innerHTML='<div class="empty-state">Tidak ada cicilan di bulan ini.</div>';return;}
  $('#paymentList').innerHTML=list.map(p=>{
    const d=paymentDate(p),day=Number(d.slice(-2)),paidFlag=isPaid(p),overdue=!paidFlag&&d<todayISO();
    return `<article class="payment-row ${paidFlag?'is-paid':''}"><div class="payment-date"><b>${String(day).padStart(2,'0')}</b><small>${shortMonths[selectedMonth]}</small></div><div class="payment-info"><b>${escapeHTML(p.label)}</b><small>${formatDate(d)}${overdue?' · TERLEWAT':''}</small><span class="platform-tag">${p.platform}${p.provisional&&!state.customDates[p.id]?' · ':''}${p.provisional&&!state.customDates[p.id]?'<span class="provisional">TANGGAL PERLU KONFIRMASI</span>':''}</span></div><div class="payment-amount">${rupiah(p.amount)}</div><label class="payment-check"><input type="checkbox" data-pay="${p.id}" ${paidFlag?'checked':''}> ${paidFlag?'LUNAS':'LUNASI'}</label>${p.provisional?`<button class="payment-edit" data-edit-date="${p.id}">Ubah tanggal</button>`:''}</article>`;
  }).join('');
  $('#paymentList').querySelectorAll('[data-pay]').forEach(input=>input.addEventListener('change',()=>{state.paid[input.dataset.pay]=input.checked;saveState();renderAll();toast(input.checked?'Pembayaran ditandai lunas.':'Status pembayaran dibatalkan.');}));
  $('#paymentList').querySelectorAll('[data-edit-date]').forEach(btn=>btn.addEventListener('click',()=>editPaymentDate(btn.dataset.editDate)));
}
function carryIn(m){const f=forecast();return m===0?0:f[m-1].balance;}
function renderPlan(){
  $('#salaryText').textContent=rupiah(state.salary);$('#expenseText').textContent=rupiah(state.expenses);$('#salaryDebtText').textContent=rupiah(Math.max(0,state.salary-state.expenses));
  $('#expenseBar').style.width=`${Math.min(100,state.salary?state.expenses/state.salary*100:0)}%`;$('#salaryDebtBar').style.width=`${Math.min(100,state.salary?Math.max(0,state.salary-state.expenses)/state.salary*100:0)}%`;
  const rows=forecast(),max=Math.max(...rows.map(x=>Math.max(0,x.balance)),1);
  $('#forecastList').innerHTML=rows.map(r=>`<div class="forecast-row"><span>${r.name.slice(0,3).toUpperCase()}</span><div class="forecast-bar"><i style="width:${Math.max(0,r.balance)/max*100}%"></i></div><b>${rupiah(r.balance)}</b></div>`).join('');
}
function renderHabits(){document.querySelectorAll('[data-habit]').forEach(input=>{input.checked=!!state.habits[`${todayISO()}-${input.dataset.habit}`];});}
function renderAll(){renderDashboard();renderMonthTabs();renderMonth();renderPlan();renderHabits();syncReminderUI();}
function editPaymentDate(id){const p=payments.find(x=>x.id===id);const old=paymentDate(p);const entered=prompt('Masukkan tanggal jatuh tempo yang benar (YYYY-MM-DD). Contoh: 2027-02-28',old);if(!entered)return;if(!/^2027-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(entered)||Number.isNaN(new Date(`${entered}T12:00:00`).getTime())||new Date(`${entered}T12:00:00`).getMonth()!==Number(entered.slice(5,7))-1){toast('Format tanggal tidak valid.');return;}state.customDates[id]=entered;saveState();selectedMonth=Number(entered.slice(5,7))-1;renderAll();toast('Tanggal jatuh tempo diperbarui.');}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function $(sel){return document.querySelector(sel);}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);}
function recordSaving(){const amount=Number(state.daily);if(!amount){toast('Atur target tabungan harian terlebih dahulu.');return;}if(state.deposits[todayISO()]){toast('Setoran hari ini sudah tercatat.');return;}state.deposits[todayISO()]=amount;state.habits[`${todayISO()}-save`]=true;saveState();renderAll();toast(`Setoran ${rupiah(amount)} berhasil dicatat.`);}
function setupHabits(){document.querySelectorAll('[data-habit]').forEach(input=>input.addEventListener('change',()=>{state.habits[`${todayISO()}-${input.dataset.habit}`]=input.checked;saveState();}));}
function openSettings(){ $('#salaryInput').value=state.salary;$('#expenseInput').value=state.expenses;$('#dailyInput').value=state.daily;$('#reminderInput').value=state.reminderTime;$('#settingsDialog').showModal(); }
function saveSettings(){state.salary=Math.max(0,Number($('#salaryInput').value)||0);state.expenses=Math.max(0,Number($('#expenseInput').value)||0);state.daily=Math.max(0,Number($('#dailyInput').value)||0);state.reminderTime=$('#reminderInput').value||'20:00';$('#reminderTime').value=state.reminderTime;saveState();$('#settingsDialog').close();renderAll();toast('Pengaturan berhasil disimpan.');}

async function enableNotifications(){
  if(!('Notification' in window)){toast('Browser ini tidak mendukung notifikasi.');return;}
  try{
    const permission=await Notification.requestPermission();
    if(permission!=='granted'){state.notifications=false;saveState();syncReminderUI();toast('Izin notifikasi belum diberikan.');return;}
    if('serviceWorker' in navigator && window.isSecureContext){swRegistration=await navigator.serviceWorker.register('./sw.js');}
    state.notifications=true;saveState();syncReminderUI();toast('Pengingat aktif saat website berjalan.');
    showDailyReminder(true);
  }catch(e){toast('Tidak dapat mengaktifkan notifikasi di lingkungan ini.');console.error(e);}
}
function syncReminderUI(){const time=$('#reminderTime');if(time)time.value=state.reminderTime;const button=$('#enableNotifications');if(button)button.textContent=state.notifications?'NOTIFIKASI AKTIF':'AKTIFKAN NOTIFIKASI';const stateEl=$('#notificationState');if(stateEl)stateEl.textContent=state.notifications?'Izin notifikasi aktif. Pengingat berjalan saat website terbuka.':'Notifikasi belum diaktifkan.';}
function showDailyReminder(force=false){if(!state.notifications||!('Notification' in window)||Notification.permission!=='granted')return;const now=new Date(),today=todayISO();const [h,m]=state.reminderTime.split(':').map(Number);const due=now.getHours()>h||(now.getHours()===h&&now.getMinutes()>=m);if((!force&&!due)||localStorage.getItem('dfw_last_notice')===today)return;const title='Debt-Free Mission: tetap fokus!';const options={body:'Jangan boros hari ini. Catat tabungan Rp'+Number(state.daily).toLocaleString('id-ID')+' dan cek pembayaran terdekat.',icon:'./icon.svg',badge:'./icon.svg',tag:'debt-free-daily',renotify:false};if(swRegistration&&swRegistration.showNotification){swRegistration.showNotification(title,options);}else{new Notification(title,options);}localStorage.setItem('dfw_last_notice',today);}
function initServiceWorker(){if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('./sw.js').then(r=>{swRegistration=r;}).catch(err=>console.warn('Service worker tidak terdaftar:',err));}}
function makeSnow(){const layer=$('#snowLayer');const chars=['✦','❄','·','✧'];for(let i=0;i<28;i++){const fl=document.createElement('span');fl.className='snowflake';fl.textContent=chars[Math.floor(Math.random()*chars.length)];fl.style.left=Math.random()*100+'%';fl.style.animationDuration=(12+Math.random()*20)+'s';fl.style.animationDelay=(-Math.random()*25)+'s';fl.style.fontSize=(8+Math.random()*13)+'px';layer.appendChild(fl);}}
function bindUI(){ $('#recordSaving').addEventListener('click',recordSaving);$('#openSettings').addEventListener('click',openSettings);$('#saveSettings').addEventListener('click',saveSettings);$('#cancelSettings').addEventListener('click',()=>$('#settingsDialog').close());$('#enableNotifications').addEventListener('click',enableNotifications);$('#reminderTime').addEventListener('change',()=>{state.reminderTime=$('#reminderTime').value;saveState();toast('Waktu pengingat diperbarui.');});$('#resetData').addEventListener('click',()=>{if(confirm('Reset semua tanda lunas, tabungan, checklist, dan pengaturan website? Data tidak dapat dikembalikan.')){localStorage.removeItem(STORAGE_KEY);localStorage.removeItem('dfw_last_notice');state={...defaults};renderAll();toast('Data website berhasil direset.');}});setupHabits();}

bindUI();makeSnow();initServiceWorker();renderAll();
setInterval(()=>showDailyReminder(false),30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showDailyReminder(false);});
