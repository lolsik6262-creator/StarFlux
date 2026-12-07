
const TG = window.Telegram?.WebApp;
const state = {
  profile: null,
  tasks: [],
  mandatory: {ok:true, channels:[], missing:[]},
  leaders: [],
  referrals: [],
  refMeta: {},
  transactions: [],
  withdraws: [],
  withdrawStatus: null,
  achievements: [],
  admin: {stats:null, settings:null, tasks:[], comps:[], withdraws:[], channels:[], users:[], promos:[]},
  busy: {},
  wheelTimer: null,
};

const $ = (id) => document.getElementById(id);
const q = (s, r=document) => r.querySelector(s);
const qa = (s, r=document) => Array.from(r.querySelectorAll(s));
const fmt = (n) => Number(n||0).toLocaleString('ru-RU');
const sleep = (ms) => new Promise(res=>setTimeout(res,ms));

function toast(msg, type='info'){
  const t = $('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>{ t.className='toast'; }, 2600);
}
function haptic(kind='light'){
  try{
    if(!TG?.HapticFeedback) return;
    if(['success','error','warning'].includes(kind)) TG.HapticFeedback.notificationOccurred(kind);
    else TG.HapticFeedback.impactOccurred(kind);
  }catch{}
}
function esc(s){
  return String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#039;");
}
function fmtDate(iso){
  if(!iso) return '—';
  try{ const d=new Date(iso); if(isNaN(d.getTime())) return iso; return d.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}catch{return iso;}
}
function nameOf(u){
  if(!u) return 'Игрок';
  return u.nickname || u.first_name || (u.username ? '@'+u.username : 'User'+u.user_id);
}
function getStartParam(){
  try{ const sp = TG?.initDataUnsafe?.start_param || ''; if(sp) return sp; }catch{}
  const url = new URL(window.location.href);
  return url.searchParams.get('tgWebAppStartParam') || url.searchParams.get('start') || '';
}

async function api(path, opts={}){
  const headers = Object.assign({'Content-Type':'application/json'}, opts.headers||{});
  try{ if(TG?.initData) headers['X-Telegram-Init-Data'] = TG.initData; }catch{}
  const sp = getStartParam(); if(sp) headers['X-Start-Param'] = sp;
  if(!headers['X-Telegram-Init-Data']){
    let devId = localStorage.getItem('dev_user_id');
    if(!devId){ devId = String(10000 + Math.floor(Math.random()*90000)); localStorage.setItem('dev_user_id', devId); }
    headers['X-Dev-User-Id'] = devId;
  }
  const res = await fetch(path, {method: opts.method||'GET', headers, body: opts.body?JSON.stringify(opts.body):undefined});
  const data = await res.json().catch(()=>({ok:false,message:'Ошибка ответа сервера'}));
  if(!res.ok || data.ok === false){
    throw new Error(data.message || data.error || 'Ошибка запроса');
  }
  return data;
}

function setBusy(key, val){ state.busy[key]=val; }
function isBusy(key){ return !!state.busy[key]; }


function showPage(name){
  qa('.page').forEach(p=>p.classList.toggle('active', p.id === `page-${name}`));
  qa('.nav-btn[data-page]').forEach(b=>b.classList.toggle('active', b.dataset.page === name));
  localStorage.setItem('active_page', name);
  if(name==='earn'){ loadTasks(); refreshGameMeta(); }
  if(name==='friends'){ loadReferrals(); }
  if(name==='withdraw'){ loadWithdraw(); }
  if(name==='profile'){ loadProfile(); loadTransactions(); }
  if(name==='admin'){ loadAdminStats(); }
  window.scrollTo({top:0, behavior:'smooth'});
}

function switchEarnTab(name){
  qa('[data-earn-tab]').forEach(b=>b.classList.toggle('active', b.dataset.earnTab===name));
  qa('.earn-panel').forEach(p=>p.classList.toggle('active', p.id === `earn-${name}`));
}
function switchAdminTab(name){
  qa('[data-admin-tab]').forEach(b=>b.classList.toggle('active', b.dataset.adminTab===name));
  qa('.admin-panel').forEach(p=>p.classList.toggle('active', p.id === `admin-${name}`));
  if(name==='stats') loadAdminStats();
  if(name==='withdraws') loadAdminWithdraws();
  if(name==='tasks'){ loadAdminTasks(); loadAdminComps(); }
  if(name==='channels') loadAdminChannels();
  if(name==='users') loadAdminUsers();
  if(name==='settings') loadAdminSettings();
}

function setBalance(v){
  const n = fmt(v);
  ['topBalance','heroBalance','withdrawBalance','pBalance'].forEach(id=>{ const el=$(id); if(el) el.textContent=n; });
  if(state.profile?.user) state.profile.user.balance = Number(v||0);
}

function renderProfile(){
  const p = state.profile; if(!p) return;
  const u = p.user;
  const nick = nameOf(u);
  $('miniAvatar').textContent = u.avatar || '🚀';
  $('miniNick').textContent = nick;
  $('profileAvatar').textContent = u.avatar || '🚀';
  $('profileName').textContent = nick;
  $('profileUsername').textContent = u.username ? '@'+u.username : `ID ${u.user_id}`;
  setBalance(u.balance);
  $('statEarned').textContent = fmt(u.total_earned);
  $('statToday').textContent = fmt(p.stats?.earned_today || 0);
  $('statRefs').textContent = fmt(p.stats?.refs_qualified || 0);
  $('statTasks').textContent = fmt(p.stats?.tasks_done || 0);
  $('pEarned').textContent = fmt(u.total_earned);
  $('pWithdrawn').textContent = fmt(u.total_withdrawn || 0);
  $('rankVal').textContent = p.stats?.rank ? '#'+p.stats.rank : '#—';
  $('heroSub').textContent = `Привет, ${nick}! Выполняй задания, играй в мини-игры и приглашай друзей — звёзды копятся быстро.`;

  const sp = p.settings_public || {};
  $('withdrawMinText').textContent = `Минимум: ${fmt(sp.min_withdraw||500)} ⭐`;
  $('refRewardBadge').textContent = `+${fmt(sp.ref_reward_referrer||100)} ⭐`;
  $('refQualifyText').textContent = fmt(sp.ref_qualify_earn||100);
  $('supportLine').textContent = sp.support_username ? `Поддержка: @${String(sp.support_username).replace(/^@/,'')}` : 'Поддержка: через администратора проекта.';

  // withdraw notice on home
  const notice = $('withdrawNotice');
  if(sp.withdraws_open === false){
    notice.style.display = 'flex';
    $('withdrawNoticeText').textContent = sp.withdraw_closed_text || 'Вывод временно закрыт.';
    const link = $('withdrawNoticeLink');
    if(sp.withdraw_channel_link){ link.href = sp.withdraw_channel_link; link.style.display='inline-block'; link.textContent = sp.withdraw_channel_title || 'Перейти в канал'; }
    else link.style.display='none';
  } else {
    notice.style.display = 'none';
  }

  // admin visibility
  const adminBtn = document.querySelector('[data-page="admin"]');
  if(u.is_admin){
    if(!adminBtn){
      const b=document.createElement('button');
      b.className='nav-btn'; b.dataset.page='admin'; b.innerHTML='<span class="nav-ic">⚙️</span><span class="nav-tx">Админ</span>';
      b.addEventListener('click', ()=>showPage('admin'));
      $('nav').appendChild(b);
    }
    $('page-admin').style.display=''; // section exists
  } else {
    if(adminBtn) adminBtn.remove();
  }
}


function showModal(title, text, actions=[]){
  $('modalTitle').textContent = title;
  $('modalText').textContent = text;
  const box = $('modalActions'); box.innerHTML='';
  actions.forEach(a=>{
    const b=document.createElement('button');
    b.className = `btn ${a.class||'btn-secondary'}`;
    b.textContent = a.text;
    b.onclick = ()=>{ hideModal(); a.onClick && a.onClick(); };
    box.appendChild(b);
  });
  $('modalRoot').style.display='flex';
}
function hideModal(){ $('modalRoot').style.display='none'; }

function openGameModal(title, html){
  $('gameModalTitle').textContent = title;
  $('gameModalBody').innerHTML = html;
  $('gameModal').style.display='flex';
}
function closeGameModal(){ $('gameModal').style.display='none'; state.wheelSpinning=false; }

function renderAvatarPick(selected){
  const box = $('avatarPick');
  const avatars = ['🚀','😎','🔥','🦊','🐼','👾','🦁','💎','⚡','🌟','🎯','🪐','🐯','🎮','🍀','🧠'];
  box.innerHTML = avatars.map(a=>`<button class="avatar-opt ${a===selected?'selected':''}" data-avatar="${esc(a)}">${a}</button>`).join('');
  qa('.avatar-opt', box).forEach(btn=>btn.addEventListener('click', ()=>{
    qa('.avatar-opt', box).forEach(x=>x.classList.remove('selected'));
    btn.classList.add('selected');
    box.dataset.selected = btn.dataset.avatar;
  }));
  box.dataset.selected = selected || avatars[0];
}

function showOnboarding(force=false){
  const u = state.profile?.user;
  if(!u) return;
  if(u.profile_completed && !force) return;
  const title = $('onboardModal').querySelector('.modal-title');
  const kicker = $('onboardModal').querySelector('.modal-kicker');
  kicker.textContent = force ? 'Обновление профиля' : 'Добро пожаловать в StarHub';
  title.textContent = force ? 'Редактировать профиль' : 'Настрой профиль';
  $('onboardNick').value = u.nickname || u.first_name || '';
  renderAvatarPick(u.avatar || '🚀');
  $('onboardModal').style.display='flex';
}
function hideOnboarding(){ $('onboardModal').style.display='none'; }

async function saveOnboarding(){
  const nick = $('onboardNick').value.trim();
  const avatar = $('avatarPick').dataset.selected || '🚀';
  if(nick.length < 2){ toast('Ник слишком короткий', 'error'); return; }
  const btn = $('btnSaveOnboard'); btn.disabled=true;
  try{
    const r = await api('/api/profile/update', {method:'POST', body:{nickname:nick, avatar}});
    state.profile = r.profile;
    renderProfile();
    hideOnboarding();
    toast('Профиль сохранён', 'success');
    haptic('success');
  }catch(e){ toast(e.message, 'error'); haptic('error'); }
  finally{ btn.disabled=false; }
}


async function loadMe(){
  const r = await api('/api/me');
  state.profile = r.profile;
  renderProfile();
  showOnboarding(false);
  // preload leaderboard
  loadLeaders();
  refreshGameMeta();
}

async function loadLeaders(){
  try{
    const r = await api('/api/leaderboard');
    state.leaders = r.leaders || [];
    renderLeaders();
  }catch(e){ $('leaderList').innerHTML = `<div class="muted">Не удалось загрузить</div>`; }
}
function renderLeaders(){
  const box = $('leaderList');
  if(!state.leaders.length){ box.innerHTML = '<div class="muted">Пока пусто. Стань первым!</div>'; return; }
  box.innerHTML = state.leaders.slice(0,10).map(u=>`
    <div class="leader-item">
      <div class="leader-rank">${u.rank}</div>
      <div class="leader-ava">${esc(u.avatar||'🚀')}</div>
      <div class="leader-name"><b>${esc(u.name)}</b><span>заработано за всё время</span></div>
      <div class="leader-val">${fmt(u.total_earned)} ⭐</div>
    </div>`).join('');
}

async function loadTransactions(){
  try{
    const r = await api('/api/transactions');
    state.transactions = r.transactions || [];
    renderTransactions();
  }catch(e){ $('txList').innerHTML = `<div class="muted">Не удалось загрузить</div>`; }
}
function txTitle(t){
  const map = {daily_bonus:'Ежедневный бонус', tap:'Тап-игра', wheel:'Колесо фортуны', dice:'Кубик удачи', scratch:'Скретч-карта', chest:'Сундук', task_reward:'Награда за задание', referral_bonus:'Реферальный бонус', referral_welcome:'Бонус за приглашение', promo:'Промокод', withdraw_request:'Заявка на вывод', withdraw_refund:'Возврат вывода', admin_adjust:'Корректировка баланса', achievement:'Достижение'};
  return map[t.type] || t.type;
}
function renderTransactions(){
  const box = $('txList');
  if(!state.transactions.length){ box.innerHTML='<div class="muted">Операций пока нет</div>'; return; }
  box.innerHTML = state.transactions.map(t=>{
    const amt = Number(t.amount||0);
    const cls = amt >= 0 ? 'plus' : 'minus';
    const sign = amt >= 0 ? '+' : '';
    return `<div class="tx-item"><div><div class="tx-title">${esc(txTitle(t))}</div><div class="tx-meta">${fmtDate(t.created_at)}</div></div><div class="tx-amount ${cls}">${sign}${fmt(amt)} ⭐</div></div>`;
  }).join('');
}


/* ---------- Game status/meta ---------- */
async function refreshGameMeta(){
  // fire and forget individually
  loadTapMeta(); loadWheelMeta(); loadDiceMeta(); loadScratchMeta(); loadChestMeta(); loadDailyMeta();
}
async function loadTapMeta(){
  try{ const r=await api('/api/tap/status'); const t=r.tap; const el=$('metaTap'); if(el) el.textContent = t.left>0 ? `Осталось ${t.left} тапов` : 'Лимит на сегодня исчерпан';
    const pill=$('pillTap'); if(pill) pill.textContent = t.can_tap ? 'Готово' : (t.left>0 ? fmtTime(t.cooldown_remaining) : 'Завтра');
    state.tap=t;
  }catch{}
}
async function loadWheelMeta(){
  try{ const r=await api('/api/wheel/status'); const t=r.wheel; const el=$('metaWheel'); if(el) el.textContent = t.left>0 ? `Спинов сегодня: ${t.left}/${t.limit}` : 'Лимит исчерпан';
    const pill=$('pillWheel'); if(pill) pill.textContent = t.can_spin ? 'Крутить' : (t.left>0 ? fmtTime(t.cooldown_remaining) : 'Завтра');
    state.wheel=t;
  }catch{}
}
async function loadDiceMeta(){
  try{ const r=await api('/api/dice/status'); const t=r.dice; const el=$('metaDice'); if(el) el.textContent = t.left>0 ? `Бросков: ${t.left}/${t.limit}` : 'Лимит исчерпан';
    const pill=$('pillDice'); if(pill) pill.textContent = t.can_play ? 'Играть' : (t.left>0 ? fmtTime(t.cooldown_remaining) : 'Завтра');
    state.dice=t;
  }catch{}
}
async function loadScratchMeta(){
  try{ const r=await api('/api/scratch/status'); const t=r.scratch; const el=$('metaScratch'); if(el) el.textContent = t.left>0 ? `Карт: ${t.left}/${t.limit}` : 'Лимит исчерпан';
    const pill=$('pillScratch'); if(pill) pill.textContent = t.can_play ? 'Открыть' : (t.left>0 ? fmtTime(t.cooldown_remaining) : 'Завтра');
    state.scratch=t;
  }catch{}
}
async function loadChestMeta(){
  try{ const r=await api('/api/chest/status'); const t=r.chest; const el=$('metaChest'); if(el) el.textContent = t.can_open ? 'Сундук готов!' : `Через ${fmtDur(t.cooldown_remaining)}`;
    $('homeChestSub').textContent = t.can_open ? 'Сундук готов — забери награду!' : `Откроется через ${fmtDur(t.cooldown_remaining)}`;
    state.chest=t;
  }catch{}
}
async function loadDailyMeta(){
  try{ const r=await api('/api/daily/status'); const t=r.daily; const el=$('metaDaily'); if(el) el.textContent = t.claimed_today ? `Серия: ${t.streak} дн.` : `Награда: +${t.next_reward} ⭐`;
    $('homeDailySub').textContent = t.claimed_today ? `Серия ${t.streak} дн. — приходите завтра` : `Можно забрать +${t.next_reward} ⭐`;
    $('btnClaimDailyHome').textContent = t.claimed_today ? 'Получено' : 'Забрать';
    $('btnClaimDailyHome').disabled = !!t.claimed_today;
    state.daily=t;
  }catch{}
}
function fmtTime(sec){ sec=Math.max(0,Number(sec||0)); const m=Math.floor(sec/60), s=sec%60; return m>0?`${m}м ${String(s).padStart(2,'0')}с`:`${s}с`; }
function fmtDur(sec){ sec=Math.max(0,Number(sec||0)); const h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60); if(h>0) return `${h}ч ${String(m).padStart(2,'0')}м`; return `${m}м`; }


/* ---------- Game modal router ---------- */
function openGame(name){
  if(name==='tap') return openTapGame();
  if(name==='wheel') return openWheelGame();
  if(name==='dice') return openDiceGame();
  if(name==='scratch') return openScratchGame();
  if(name==='chest') return openChestGame();
  if(name==='daily') return openDailyGame();
}

async function openTapGame(){
  openGameModal('Тап-ферма', `
    <div class="game-box">
      <div class="game-stat-row">
        <div class="gstat" id="tapLeft">Осталось: ...</div>
        <div class="gstat" id="tapCd">Готово</div>
      </div>
      <button class="tap-btn" id="tapBtn"><span class="tap-ic">⭐</span><span class="tap-tx">TAP</span></button>
      <div class="game-hint">Жми на кнопку, чтобы собирать звёзды. Есть лимит в день и короткая перезарядка.</div>
      <div class="result-big" id="tapResult"></div>
    </div>`);
  $('tapBtn').addEventListener('click', doTap);
  await refreshTapUI();
}
async function refreshTapUI(){
  try{
    const r=await api('/api/tap/status'); const t=r.tap; state.tap=t;
    const left=$('tapLeft'); const cd=$('tapCd'); const btn=$('tapBtn');
    if(left) left.textContent = `Осталось: ${t.left}/${t.limit}`;
    if(cd) cd.textContent = t.cooldown_remaining>0 ? `КД: ${fmtTime(t.cooldown_remaining)}` : 'Готово';
    if(btn) btn.disabled = !t.can_tap;
    // schedule refresh while modal open
    if($('gameModal').style.display!=='none' && t.cooldown_remaining>0){
      setTimeout(()=>{ if($('tapBtn')) refreshTapUI(); }, 1000);
    }
  }catch{}
}
async function doTap(e){
  if(isBusy('tap')) return; setBusy('tap', true);
  const btn=$('tapBtn'); if(btn) btn.disabled=true;
  try{
    const r=await api('/api/tap', {method:'POST'});
    const res=r.result;
    spawnFloat(`+${res.reward} ⭐`, e?.clientX, e?.clientY);
    $('tapResult').textContent = `+${res.reward} ⭐`;
    $('tapResult').className='result-big win';
    setBalance(res.balance);
    haptic('light');
    toast(`+${res.reward} ⭐`, 'success');
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ setBusy('tap', false); await refreshTapUI(); await loadTapMeta(); }
}
function spawnFloat(text, x, y){
  const el=document.createElement('div'); el.className='tap-float'; el.textContent=text;
  el.style.left = (x || window.innerWidth/2) + 'px';
  el.style.top = (y || window.innerHeight/2) + 'px';
  document.body.appendChild(el); setTimeout(()=>el.remove(), 900);
}


/* ---------- Wheel ---------- */
async function openWheelGame(){
  const prizes = (state.wheel?.prizes) || [
    {"label":"+5","amount":5,"weight":28,"color":"#7c5cff"},
    {"label":"+10","amount":10,"weight":24,"color":"#ff8a5c"},
    {"label":"+15","amount":15,"weight":18,"color":"#3dd6a3"},
    {"label":"+25","amount":25,"weight":14,"color":"#ff6fae"},
    {"label":"+50","amount":50,"weight":10,"color":"#4cc9ff"},
    {"label":"+100","amount":100,"weight":6,"color":"#ffd86b"}
  ];
  const segs = prizes.map((p,i)=>`<div class="wheel-seg" style="--i:${i};--c:${p.color}"><span>${p.label}</span></div>`).join('');
  openGameModal('Колесо фортуны', `
    <div class="wheel-wrap">
      <div class="game-stat-row">
        <div class="gstat" id="wheelLeft">Спины: ...</div>
        <div class="gstat" id="wheelCd">Готово</div>
      </div>
      <div class="wheel-pointer">▼</div>
      <div class="wheel">
        <div class="wheel-inner" id="wheelInner">${segs}</div>
        <div class="wheel-center">⭐</div>
      </div>
      <div class="result-big" id="wheelResult"></div>
      <button class="btn btn-primary btn-full" id="btnSpin"><span class="btn-shine"></span>Крутить колесо</button>
      <div class="game-hint">Один спин — случайный приз. Лимиты обновляются каждый день.</div>
    </div>`);
  $('btnSpin').addEventListener('click', doSpin);
  state.wheelRotation = state.wheelRotation || 0;
  await refreshWheelUI();
}
async function refreshWheelUI(){
  try{
    const r=await api('/api/wheel/status'); const t=r.wheel; state.wheel=t;
    const left=$('wheelLeft'); const cd=$('wheelCd'); const btn=$('btnSpin');
    if(left) left.textContent = `Спины: ${t.left}/${t.limit}`;
    if(cd) cd.textContent = t.cooldown_remaining>0 ? `КД: ${fmtDur(t.cooldown_remaining)}` : 'Готово';
    if(btn) btn.disabled = !t.can_spin || !!state.wheelSpinning;
    if($('gameModal').style.display!=='none' && t.cooldown_remaining>0 && !state.wheelSpinning){
      setTimeout(()=>{ if($('btnSpin')) refreshWheelUI(); }, 1000);
    }
  }catch{}
}
async function doSpin(){
  if(isBusy('wheel') || state.wheelSpinning) return;
  setBusy('wheel', true); state.wheelSpinning=true;
  const btn=$('btnSpin'); if(btn) btn.disabled=true;
  try{
    const r=await api('/api/wheel/spin', {method:'POST'});
    const res=r.result;
    const segAngle = 360/6; // 6 prizes
    const idx = Number(res.prize_index||0);
    // pointer is at top; align selected segment center to top
    const target = 360 - (idx * segAngle + segAngle/2);
    const current = state.wheelRotation || 0;
    // add full spins
    const base = Math.ceil(current/360)*360;
    let next = base + 360*5 + target;
    if(next <= current + 720) next += 360;
    state.wheelRotation = next;
    const inner = $('wheelInner');
    if(inner) inner.style.transform = `rotate(${next}deg)`;
    $('wheelResult').textContent = 'Крутим...';
    $('wheelResult').className='result-big';
    await sleep(4200);
    $('wheelResult').textContent = `+${res.reward} ⭐`;
    $('wheelResult').className='result-big win';
    toast(`Выигрыш: +${res.reward} ⭐`, 'success');
    haptic('success');
    setBalance(res.balance);
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ state.wheelSpinning=false; setBusy('wheel', false); await refreshWheelUI(); await loadWheelMeta(); }
}


/* ---------- Dice ---------- */
async function openDiceGame(){
  openGameModal('Кубик удачи', `
    <div class="game-box">
      <div class="game-stat-row">
        <div class="gstat" id="diceLeft">Бросков: ...</div>
        <div class="gstat" id="diceCd">Готово</div>
      </div>
      <div class="dice-cube" id="diceCube">🎲</div>
      <div class="result-big" id="diceResult">Брось кубик</div>
      <button class="btn btn-primary btn-full" id="btnRollDice"><span class="btn-shine"></span>Бросить кубик</button>
      <div class="game-hint">Чем больше число на кубике, тем больше звёзд. Максимум — 6.</div>
    </div>`);
  $('btnRollDice').addEventListener('click', doRollDice);
  await refreshDiceUI();
}
async function refreshDiceUI(){
  try{
    const r=await api('/api/dice/status'); const t=r.dice; state.dice=t;
    if($('diceLeft')) $('diceLeft').textContent = `Бросков: ${t.left}/${t.limit}`;
    if($('diceCd')) $('diceCd').textContent = t.cooldown_remaining>0 ? `КД: ${fmtTime(t.cooldown_remaining)}` : 'Готово';
    if($('btnRollDice')) $('btnRollDice').disabled = !t.can_play;
    if($('gameModal').style.display!=='none' && t.cooldown_remaining>0){ setTimeout(()=>{ if($('btnRollDice')) refreshDiceUI(); }, 1000); }
  }catch{}
}
async function doRollDice(){
  if(isBusy('dice')) return; setBusy('dice', true);
  const btn=$('btnRollDice'); if(btn) btn.disabled=true;
  const cube=$('diceCube');
  try{
    cube.classList.remove('roll'); void cube.offsetWidth; cube.classList.add('roll');
    const anim = setInterval(()=>{ cube.textContent = ['⚀','⚁','⚂','⚃','⚄','⚅'][Math.floor(Math.random()*6)]; }, 80);
    const r=await api('/api/dice/play', {method:'POST'});
    await sleep(700);
    clearInterval(anim);
    const res=r.result;
    const faces=['⚀','⚁','⚂','⚃','⚄','⚅'];
    cube.textContent = faces[(res.dice||1)-1] || '🎲';
    $('diceResult').textContent = `Выпало ${res.dice} • +${res.reward} ⭐`;
    $('diceResult').className='result-big win';
    toast(`+${res.reward} ⭐ за бросок`, 'success');
    haptic('success');
    setBalance(res.balance);
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ setBusy('dice', false); await refreshDiceUI(); await loadDiceMeta(); }
}


/* ---------- Scratch ---------- */
async function openScratchGame(){
  openGameModal('Скретч-карта', `
    <div class="game-box">
      <div class="game-stat-row">
        <div class="gstat" id="scratchLeft">Карт: ...</div>
        <div class="gstat" id="scratchCd">Готово</div>
      </div>
      <div class="scratch-grid" id="scratchGrid"></div>
      <div class="result-big" id="scratchResult">Открой карту</div>
      <button class="btn btn-primary btn-full" id="btnScratchPlay"><span class="btn-shine"></span>Новая карта</button>
      <div class="game-hint">Нажми «Новая карта», затем открой все клетки. Совпадения дают больше звёзд.</div>
    </div>`);
  renderScratchGrid(null, true);
  $('btnScratchPlay').addEventListener('click', doScratchPlay);
  await refreshScratchUI();
}
function renderScratchGrid(grid, covered){
  const box=$('scratchGrid'); if(!box) return;
  const cells = grid || Array(9).fill('⭐');
  box.innerHTML = cells.map((v,i)=>`<div class="scratch-cell ${covered?'covered':'revealed'}" data-i="${i}"><span>${esc(v)}</span></div>`).join('');
  if(covered && grid){
    // reveal on click
    qa('.scratch-cell', box).forEach(cell=>cell.addEventListener('click', ()=>{
      cell.classList.remove('covered'); cell.classList.add('revealed');
      checkScratchReveal();
    }));
  }
}
function checkScratchReveal(){
  const cells = qa('.scratch-cell');
  if(!cells.length) return;
  const all = cells.every(c=>c.classList.contains('revealed'));
  if(all){
    // nothing extra; result already shown
  }
}
async function refreshScratchUI(){
  try{
    const r=await api('/api/scratch/status'); const t=r.scratch; state.scratch=t;
    if($('scratchLeft')) $('scratchLeft').textContent = `Карт: ${t.left}/${t.limit}`;
    if($('scratchCd')) $('scratchCd').textContent = t.cooldown_remaining>0 ? `КД: ${fmtDur(t.cooldown_remaining)}` : 'Готово';
    if($('btnScratchPlay')) $('btnScratchPlay').disabled = !t.can_play;
    if($('gameModal').style.display!=='none' && t.cooldown_remaining>0){ setTimeout(()=>{ if($('btnScratchPlay')) refreshScratchUI(); }, 1000); }
  }catch{}
}
async function doScratchPlay(){
  if(isBusy('scratch')) return; setBusy('scratch', true);
  const btn=$('btnScratchPlay'); if(btn) btn.disabled=true;
  try{
    const r=await api('/api/scratch/play', {method:'POST'});
    const res=r.result;
    renderScratchGrid(res.grid, true);
    $('scratchResult').textContent = 'Открывай клетки...';
    $('scratchResult').className='result-big';
    // auto-reveal with small animation
    const cells = qa('.scratch-cell');
    for(let i=0;i<cells.length;i++){
      await sleep(90);
      cells[i].classList.remove('covered'); cells[i].classList.add('revealed');
    }
    $('scratchResult').textContent = `Совпадений: ${res.best_match} • +${res.reward} ⭐`;
    $('scratchResult').className='result-big win';
    toast(`+${res.reward} ⭐`, 'success');
    haptic('success');
    setBalance(res.balance);
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ setBusy('scratch', false); await refreshScratchUI(); await loadScratchMeta(); }
}


/* ---------- Chest / Daily ---------- */
async function openChestGame(){
  openGameModal('Сундук удачи', `
    <div class="game-box">
      <div style="font-size:72px; line-height:1;">🎁</div>
      <div class="result-big" id="chestResult">Сундук с наградой</div>
      <div class="game-stat-row"><div class="gstat" id="chestCd">...</div></div>
      <button class="btn btn-primary btn-full" id="btnChestOpen"><span class="btn-shine"></span>Открыть сундук</button>
      <div class="game-hint">Бесплатная награда раз в несколько часов.</div>
    </div>`);
  $('btnChestOpen').addEventListener('click', doOpenChest);
  await refreshChestUI();
}
async function refreshChestUI(){
  try{
    const r=await api('/api/chest/status'); const t=r.chest; state.chest=t;
    if($('chestCd')) $('chestCd').textContent = t.can_open ? 'Готов к открытию' : `Откроется через ${fmtDur(t.cooldown_remaining)}`;
    if($('btnChestOpen')) $('btnChestOpen').disabled = !t.can_open;
    if($('gameModal').style.display!=='none' && t.cooldown_remaining>0){ setTimeout(()=>{ if($('btnChestOpen')) refreshChestUI(); }, 1000); }
  }catch{}
}
async function doOpenChest(){
  if(isBusy('chest')) return; setBusy('chest', true);
  try{
    const r=await api('/api/chest/open', {method:'POST'});
    const res=r.result;
    $('chestResult').textContent = `+${res.reward} ⭐`;
    $('chestResult').className='result-big win';
    toast(`Сундук: +${res.reward} ⭐`, 'success');
    haptic('success');
    setBalance(res.balance);
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ setBusy('chest', false); await refreshChestUI(); await loadChestMeta(); }
}

async function openDailyGame(){
  openGameModal('Ежедневный бонус', `
    <div class="game-box" style="align-items:stretch">
      <div class="center">
        <div style="font-size:64px; line-height:1; margin-bottom:8px;">🔥</div>
        <div class="result-big" id="dailyResult">Забирай бонус каждый день</div>
        <div class="muted small mt8" id="dailyHint">Серия увеличивает награду.</div>
      </div>
      <div class="daily-row" id="dailyModalRow"></div>
      <button class="btn btn-primary btn-full" id="btnDailyClaim"><span class="btn-shine"></span>Забрать бонус</button>
    </div>`);
  $('btnDailyClaim').addEventListener('click', doClaimDaily);
  await refreshDailyUI();
}
async function refreshDailyUI(){
  try{
    const r=await api('/api/daily/status'); const t=r.daily; state.daily=t;
    const row=$('dailyModalRow');
    if(row){
      const base=t.base||25, bonus=t.bonus_per_day||10;
      const curStreak = t.streak||0;
      row.innerHTML = Array.from({length:7}).map((_,i)=>{
        const day=i+1;
        const reward = base + i*bonus;
        const claimed = t.claimed_today ? day <= curStreak : day <= curStreak;
        const active = (!t.claimed_today && day === curStreak+1) || (t.claimed_today && day === curStreak);
        return `<div class="day-pill ${claimed?'claimed':''} ${active?'active':''}"><div class="d">День ${day}</div><div class="v">+${reward}</div></div>`;
      }).join('');
    }
    if($('dailyHint')) $('dailyHint').textContent = t.claimed_today ? `Серия: ${t.streak} дн. Возвращайся завтра.` : `Сегодня ты получишь +${t.next_reward} ⭐`;
    const btn=$('btnDailyClaim'); if(btn){ btn.disabled=!!t.claimed_today; btn.textContent = t.claimed_today ? 'Уже получено' : `Забрать +${t.next_reward} ⭐`; }
  }catch{}
}
async function doClaimDaily(){
  if(isBusy('daily')) return; setBusy('daily', true);
  try{
    const r=await api('/api/daily/claim', {method:'POST'});
    const res=r.result;
    $('dailyResult').textContent = `+${res.reward} ⭐`;
    $('dailyResult').className='result-big win';
    toast(`Ежедневный бонус: +${res.reward} ⭐`, 'success');
    haptic('success');
    setBalance(res.balance);
    await loadMeSilently();
  }catch(err){ toast(err.message,'error'); haptic('error'); }
  finally{ setBusy('daily', false); await refreshDailyUI(); await loadDailyMeta(); }
}


async function loadMeSilently(){
  try{
    const r = await api('/api/me');
    state.profile = r.profile;
    renderProfile();
  }catch{}
}

/* ---------- Tasks ---------- */
async function loadTasks(){
  try{
    const r = await api('/api/tasks');
    state.tasks = r.tasks || [];
    state.mandatory = r.mandatory || {ok:true, channels:[], missing:[]};
    renderTasks();
    renderMandatory();
  }catch(e){
    $('tasksList').innerHTML = `<div class="muted">Не удалось загрузить задания</div>`;
  }
}
function taskStatusLabel(st){
  return ({new:'Новое', pending:'На проверке', approved:'Выполнено', claimed:'Получено', rejected:'Отклонено'})[st] || st;
}
function renderTasks(){
  const box = $('tasksList');
  if(!state.tasks.length){ box.innerHTML = '<div class="muted">Пока нет активных заданий. Загляни позже.</div>'; return; }
  box.innerHTML = state.tasks.map(t=>{
    const st = t.status || 'new';
    const canSubmit = !['pending','approved','claimed'].includes(st);
    const urlBtn = t.url ? `<button class="btn-xs ghost" data-open-url="${esc(t.url)}">Открыть</button>` : '';
    const actionBtn = canSubmit ? `<button class="btn-xs primary" data-task-submit="${t.id}">${st==='rejected'?'Отправить снова':'Проверить'}</button>` : `<span class="task-status ${esc(st)}">${esc(taskStatusLabel(st))}</span>`;
    return `
      <div class="task-item">
        <div class="task-icon">${esc(t.icon||'🎯')}</div>
        <div class="task-body">
          <div class="task-title">${esc(t.title)}</div>
          <div class="task-desc">${esc(t.description||'')}</div>
          <div class="task-meta">
            <span class="task-reward">+${fmt(t.reward)} ⭐</span>
            <span class="task-status ${esc(st)}">${esc(taskStatusLabel(st))}</span>
          </div>
        </div>
        <div class="task-actions">
          ${urlBtn}
          ${canSubmit ? `<button class="btn-xs primary" data-task-submit="${t.id}">${st==='rejected'?'Повторить':'Выполнить'}</button>` : ''}
        </div>
      </div>`;
  }).join('');
  qa('[data-open-url]', box).forEach(b=>b.addEventListener('click', ()=>{
    const url=b.dataset.openUrl;
    try{ if(TG?.openLink) TG.openLink(url); else window.open(url,'_blank'); }catch{ window.open(url,'_blank'); }
  }));
  qa('[data-task-submit]', box).forEach(b=>b.addEventListener('click', ()=>submitTask(Number(b.dataset.taskSubmit), b)));
}
async function submitTask(taskId, btn){
  if(isBusy('task'+taskId)) return; setBusy('task'+taskId,true);
  if(btn) btn.disabled=true;
  try{
    const r=await api('/api/tasks/submit',{method:'POST', body:{task_id:taskId}});
    toast(r.result?.message || 'Готово', r.result?.status==='approved'?'success':'info');
    haptic('success');
    await loadTasks();
    await loadMeSilently();
  }catch(e){ toast(e.message,'error'); haptic('error'); }
  finally{ setBusy('task'+taskId,false); if(btn) btn.disabled=false; }
}
function renderMandatory(){
  const box=$('mandatoryList');
  const m = state.mandatory || {channels:[], ok:true};
  const ch = m.channels || [];
  if(!ch.length){ box.innerHTML = '<div class="muted">Обязательных каналов нет.</div>'; return; }
  box.innerHTML = ch.map(c=>{
    const st = c.status || 'unknown';
    const label = st==='ok' ? 'Подписан' : (st==='missing' ? 'Не подписан' : 'Проверка вручную');
    const link = c.channel_link ? `<a href="${esc(c.channel_link)}" target="_blank" rel="noopener" style="color:#fff;text-decoration:none">${esc(c.title)}</a>` : esc(c.title);
    return `<div class="channel-item"><div class="channel-name">${link}</div><div class="channel-state ${esc(st)}">${label}</div></div>`;
  }).join('');
}
async function checkSub(){
  const btn=$('btnCheckSub'); btn.disabled=true;
  try{
    const r=await api('/api/referrals/check',{method:'POST'});
    state.mandatory = r.mandatory || state.mandatory;
    renderMandatory();
    if(r.mandatory?.ok) { toast('Подписка подтверждена', 'success'); haptic('success'); }
    else toast('Подпишись на канал и попробуй снова', 'error');
  }catch(e){ toast(e.message,'error'); }
  finally{ btn.disabled=false; }
}


/* ---------- Referrals ---------- */
async function loadReferrals(){
  try{
    const r=await api('/api/referrals');
    state.referrals = r.referrals || [];
    state.refMeta = r;
    renderReferrals();
  }catch(e){ $('refList').innerHTML='<div class="muted">Не удалось загрузить</div>'; }
}
function renderReferrals(){
  const meta = state.refMeta || {};
  if(meta.ref_link) $('refLinkInput').value = meta.ref_link;
  $('refRewardBadge').textContent = `+${fmt(meta.reward_referrer||100)} ⭐`;
  $('refQualifyText').textContent = fmt(meta.qualify_earn||100);
  const list = state.referrals || [];
  const qualified = list.filter(x=>x.reward_paid || x.qualified).length;
  // earned from referrals: sum from transactions is better, but approximate from qualified*reward
  const earned = qualified * Number(meta.reward_referrer||100);
  $('refTotal').textContent = fmt(list.length);
  $('refQualified').textContent = fmt(qualified);
  $('refEarned').textContent = fmt(earned);
  const box=$('refList');
  if(!list.length){ box.innerHTML='<div class="muted">Пока никого нет. Отправь ссылку другу!</div>'; return; }
  box.innerHTML = list.map(r=>{
    const ok = !!(r.reward_paid || r.qualified);
    const status = ok ? '<span class="ref-item-status ok">Активирован</span>' : '<span class="ref-item-status wait">В процессе</span>';
    const sub = ok ? `Награда начислена • ${fmt(r.total_earned||0)} ⭐ заработал` : `Заработал ${fmt(r.total_earned||0)} ⭐ • ждём условия`;
    return `<div class="ref-item">
      <div style="display:flex;align-items:center;gap:10px;min-width:0">
        <div class="leader-ava" style="width:36px;height:36px;font-size:18px">${esc(r.avatar||'🚀')}</div>
        <div style="min-width:0"><div class="ref-item-name">${esc(r.name||('User'+r.user_id))}</div><div class="ref-item-meta">${esc(sub)}</div></div>
      </div>
      ${status}
    </div>`;
  }).join('');
}
async function copyRef(){
  const val = $('refLinkInput').value;
  if(!val || val==='Загрузка...') return;
  try{
    await navigator.clipboard.writeText(val);
    toast('Ссылка скопирована', 'success'); haptic('success');
  }catch{
    $('refLinkInput').select(); document.execCommand('copy');
    toast('Ссылка скопирована', 'success');
  }
}

/* ---------- Withdraw ---------- */
async function loadWithdraw(){
  try{
    const r = await api('/api/withdraw/status');
    state.withdrawStatus = r.withdraw;
    state.withdraws = r.requests || [];
    if(r.balance !== undefined) setBalance(r.balance);
    renderWithdraw();
  }catch(e){ $('withdrawList').innerHTML='<div class="muted">Не удалось загрузить</div>'; }
}
function renderWithdraw(){
  const s = state.withdrawStatus || {};
  const open = !!s.open;
  $('withdrawMinText').textContent = `Минимум: ${fmt(s.min_amount||500)} ⭐`;
  $('withdrawBalance').textContent = fmt(s.balance ?? (state.profile?.user?.balance||0));
  $('withdrawFormWrap').style.display = open ? 'block' : 'none';
  $('withdrawClosedWrap').style.display = open ? 'none' : 'block';
  if(!open){
    $('withdrawClosedText').textContent = s.closed_text || 'Вывод временно закрыт. Следите за новостями в канале.';
    const link = $('withdrawClosedLink');
    if(s.channel_link){ link.href=s.channel_link; link.style.display='inline-flex'; link.textContent = s.channel_title || 'Открыть канал'; }
    else link.style.display='none';
  }
  const box=$('withdrawList');
  const list=state.withdraws||[];
  if(!list.length){ box.innerHTML='<div class="muted">Заявок пока нет</div>'; return; }
  box.innerHTML = list.map(w=>{
    const st=w.status||'pending';
    const label = st==='pending'?'Ожидает':(st==='approved'?'Одобрена':'Отклонена');
    return `<div class="wd-item">
      <div class="wd-top">
        <div><div class="wd-amount">${fmt(w.amount)} ⭐</div><div class="wd-meta">${fmtDate(w.created_at)}</div></div>
        <div class="wd-status ${esc(st)}">${label}</div>
      </div>
      ${w.user_comment ? `<div class="wd-meta">Комментарий: ${esc(w.user_comment)}</div>` : ''}
      ${w.admin_comment ? `<div class="wd-comment"><b>Ответ админа:</b> ${esc(w.admin_comment)}</div>` : ''}
    </div>`;
  }).join('');
}
async function createWithdraw(){
  const amount = Number(($('withdrawAmount').value||'').trim());
  const comment = $('withdrawComment').value.trim();
  if(!amount || amount<=0){ toast('Введите сумму', 'error'); return; }
  const btn=$('btnCreateWithdraw'); btn.disabled=true;
  try{
    const r = await api('/api/withdraw/create', {method:'POST', body:{amount, comment}});
    toast('Заявка создана. Звёзды списаны.', 'success'); haptic('success');
    $('withdrawAmount').value=''; $('withdrawComment').value='';
    setBalance(r.result?.balance ?? state.profile?.user?.balance);
    await loadWithdraw();
    await loadMeSilently();
  }catch(e){ toast(e.message,'error'); haptic('error'); }
  finally{ btn.disabled=false; }
}


function renderAchievements(){
  const box = $('achList');
  const list = (state.profile?.achievements) || [];
  if(!list.length){ box.innerHTML='<div class="muted">Достижений пока нет</div>'; return; }
  box.innerHTML = list.map(a=>{
    const pct = Math.max(0, Math.min(100, Math.floor((a.progress/(a.target||1))*100)));
    return `<div class="ach-item ${a.unlocked?'':'locked'}">
      <div class="ach-icon">${esc(a.icon||'🏅')}</div>
      <div class="ach-body">
        <div class="ach-title">${esc(a.title)}</div>
        <div class="ach-desc">${esc(a.description||'')}</div>
        <div class="ach-bar"><div class="ach-bar-fill" style="width:${pct}%"></div></div>
        <div class="muted small mt8">${fmt(a.progress)}/${fmt(a.target)}</div>
      </div>
      <div class="ach-reward">${a.unlocked ? '✓' : `+${fmt(a.reward)}`}</div>
    </div>`;
  }).join('');
}
async function loadProfile(){
  await loadMeSilently();
  renderAchievements();
}


/* ---------- Admin ---------- */
function adminNeed(){ if(!state.profile?.user?.is_admin){ toast('Нет доступа', 'error'); return false; } return true; }

async function loadAdminStats(){
  if(!adminNeed()) return;
  try{
    const r=await api('/api/admin/stats'); const s=r.stats||{}; state.admin.stats=s;
    $('asUsers').textContent = fmt(s.users_total||0);
    $('asEarned').textContent = fmt(s.earned_total||0);
    $('asWdPending').textContent = fmt(s.withdraw_pending_count||0);
    $('adminStatsExtra').textContent = `Баланс пользователей: ${fmt(s.balances_total||0)} ⭐ • Рефералов: ${fmt(s.referrals_total||0)} (активировано ${fmt(s.referrals_qualified||0)}) • Заданий: ${fmt(s.tasks_total||0)} • Ожидают проверку: ${fmt(s.task_completions_pending||0)} • Выводов на сумму (ожид.): ${fmt(s.withdraw_pending_sum||0)} ⭐`;
  }catch(e){ toast(e.message,'error'); }
}
async function loadAdminWithdraws(){
  if(!adminNeed()) return;
  const status=$('adminWithdrawFilter').value || 'pending';
  const box=$('adminWithdrawList'); box.innerHTML='<div class="muted">Загрузка...</div>';
  try{
    const r=await api('/api/admin/withdraws?status='+encodeURIComponent(status));
    const list=r.requests||[];
    if(!list.length){ box.innerHTML='<div class="muted">Пусто</div>'; return; }
    box.innerHTML = list.map(w=>{
      const st=w.status||'pending';
      const label = st==='pending'?'Ожидает':(st==='approved'?'Одобрена':'Отклонена');
      const actions = st==='pending' ? `
        <div class="admin-actions">
          <button class="btn-xs primary" data-wd-approve="${w.id}">Одобрить</button>
          <button class="btn-xs ghost" data-wd-reject="${w.id}">Отклонить</button>
        </div>` : '';
      return `<div class="admin-item">
        <div class="admin-item-top">
          <div>
            <div class="admin-item-title">#${w.id} • ${fmt(w.amount)} ⭐ • ${esc(w.nickname||w.first_name||('ID '+w.user_id))}</div>
            <div class="admin-item-meta">user_id: ${w.user_id} • @${esc(w.username||'—')} • ${fmtDate(w.created_at)}${w.user_comment?'\nКомментарий: '+esc(w.user_comment):''}${w.admin_comment?'\nОтвет: '+esc(w.admin_comment):''}</div>
          </div>
          <div class="wd-status ${esc(st)}">${label}</div>
        </div>
        ${actions}
      </div>`;
    }).join('');
    qa('[data-wd-approve]', box).forEach(b=>b.addEventListener('click', ()=>adminWithdrawAction(Number(b.dataset.wdApprove),'approve')));
    qa('[data-wd-reject]', box).forEach(b=>b.addEventListener('click', ()=>adminWithdrawAction(Number(b.dataset.wdReject),'reject')));
  }catch(e){ box.innerHTML=`<div class="muted">${esc(e.message)}</div>`; }
}
async function adminWithdrawAction(id, action){
  const comment = prompt(action==='reject' ? 'Причина отклонения (будет видна пользователю):' : 'Комментарий (необязательно):', '') || '';
  try{
    await api('/api/admin/withdraws/action',{method:'POST', body:{id, action, comment}});
    toast(action==='approve'?'Заявка одобрена':'Заявка отклонена, звёзды возвращены', 'success');
    loadAdminWithdraws(); loadAdminStats();
  }catch(e){ toast(e.message,'error'); }
}

async function loadAdminTasks(){
  if(!adminNeed()) return;
  const box=$('adminTasksList'); box.innerHTML='<div class="muted">Загрузка...</div>';
  try{
    const r=await api('/api/admin/tasks'); const list=r.tasks||[];
    if(!list.length){ box.innerHTML='<div class="muted">Заданий нет</div>'; return; }
    box.innerHTML = list.map(t=>`
      <div class="admin-item">
        <div class="admin-item-top">
          <div>
            <div class="admin-item-title">${esc(t.icon||'🎯')} ${esc(t.title)} <span class="muted">(+${fmt(t.reward)} ⭐)</span></div>
            <div class="admin-item-meta">id:${t.id} • тип:${esc(t.type)} • active:${t.active?'yes':'no'} • sort:${t.sort_order||0}${t.url?'\n'+esc(t.url):''}</div>
          </div>
          <div class="chip">${t.active?'Активно':'Выключено'}</div>
        </div>
        <div class="admin-actions">
          <button class="btn-xs ghost" data-task-edit="${t.id}">Редактировать</button>
          <button class="btn-xs ghost" data-task-del="${t.id}">Удалить</button>
        </div>
      </div>`).join('');
    qa('[data-task-edit]', box).forEach(b=>b.addEventListener('click', ()=>{
      const t=list.find(x=>String(x.id)===String(b.dataset.taskEdit)); if(!t) return;
      $('taskId').value=t.id; $('taskTitle').value=t.title||''; $('taskDesc').value=t.description||''; $('taskType').value=t.type||'custom';
      $('taskReward').value=t.reward||0; $('taskUrl').value=t.url||''; $('taskChannelRef').value=t.channel_ref||'';
      $('taskIcon').value=t.icon||'🎯'; $('taskSort').value=t.sort_order||0; $('taskActive').checked=!!t.active;
      toast('Задание загружено в форму');
      window.scrollTo({top:0,behavior:'smooth'});
    }));
    qa('[data-task-del]', box).forEach(b=>b.addEventListener('click', ()=>adminDeleteTask(Number(b.dataset.taskDel))));
  }catch(e){ box.innerHTML=`<div class="muted">${esc(e.message)}</div>`; }
}
function resetTaskForm(){
  ['taskId','taskTitle','taskDesc','taskUrl','taskChannelRef'].forEach(id=>$(id).value='');
  $('taskType').value='custom'; $('taskReward').value=''; $('taskIcon').value='🎯'; $('taskSort').value='0'; $('taskActive').checked=true;
}
async function saveTask(){
  const body = {
    id: $('taskId').value ? Number($('taskId').value) : undefined,
    title: $('taskTitle').value.trim(),
    description: $('taskDesc').value.trim(),
    type: $('taskType').value,
    reward: Number($('taskReward').value||0),
    url: $('taskUrl').value.trim(),
    channel_ref: $('taskChannelRef').value.trim(),
    icon: $('taskIcon').value.trim() || '🎯',
    sort_order: Number($('taskSort').value||0),
    active: $('taskActive').checked,
  };
  if(!body.title){ toast('Введите название', 'error'); return; }
  try{
    await api('/api/admin/tasks/save',{method:'POST', body});
    toast('Задание сохранено','success'); resetTaskForm(); loadAdminTasks();
  }catch(e){ toast(e.message,'error'); }
}
async function adminDeleteTask(id){
  if(!confirm('Удалить задание?')) return;
  try{ await api('/api/admin/tasks/delete',{method:'POST', body:{id}}); toast('Удалено','success'); loadAdminTasks(); }
  catch(e){ toast(e.message,'error'); }
}
async function loadAdminComps(){
  if(!adminNeed()) return;
  const status=$('adminTaskCompFilter').value||'pending';
  const box=$('adminCompsList'); box.innerHTML='<div class="muted">Загрузка...</div>';
  try{
    const r=await api('/api/admin/tasks/completions?status='+encodeURIComponent(status));
    const list=r.completions||[];
    if(!list.length){ box.innerHTML='<div class="muted">Пусто</div>'; return; }
    box.innerHTML=list.map(c=>{
      const st=c.status||'pending';
      const label=st==='pending'?'Ожидает':(st==='approved'?'Одобрено':'Отклонено');
      const actions = st==='pending' ? `<div class="admin-actions"><button class="btn-xs primary" data-comp-approve="${c.id}">Одобрить</button><button class="btn-xs ghost" data-comp-reject="${c.id}">Отклонить</button></div>`:'';
      return `<div class="admin-item"><div class="admin-item-top"><div>
        <div class="admin-item-title">#${c.id} • ${esc(c.task_title||'Задание')} • ${fmt(c.task_reward||c.reward||0)} ⭐</div>
        <div class="admin-item-meta">${esc(c.nickname||c.first_name||'User')} (@${esc(c.username||'—')}, id ${c.user_id})\n${fmtDate(c.created_at)}</div>
      </div><div class="wd-status ${esc(st)}">${label}</div></div>${actions}</div>`;
    }).join('');
    qa('[data-comp-approve]', box).forEach(b=>b.addEventListener('click', ()=>adminReviewComp(Number(b.dataset.compApprove), true)));
    qa('[data-comp-reject]', box).forEach(b=>b.addEventListener('click', ()=>adminReviewComp(Number(b.dataset.compReject), false)));
  }catch(e){ box.innerHTML=`<div class="muted">${esc(e.message)}</div>`; }
}
async function adminReviewComp(id, approve){
  try{
    await api('/api/admin/tasks/review',{method:'POST', body:{id, approve, comment:''}});
    toast(approve?'Одобрено':'Отклонено','success');
    loadAdminComps(); loadAdminStats();
  }catch(e){ toast(e.message,'error'); }
}


/* ---------- Admin: channels/users/settings ---------- */
async function loadAdminChannels(){
  if(!adminNeed()) return;
  const box=$('adminChannelsList'); box.innerHTML='<div class="muted">Загрузка...</div>';
  try{
    const r=await api('/api/admin/channels'); const list=r.channels||[];
    if(!list.length){ box.innerHTML='<div class="muted">Каналов нет</div>'; return; }
    box.innerHTML=list.map(c=>`
      <div class="admin-item">
        <div class="admin-item-top">
          <div>
            <div class="admin-item-title">${esc(c.title)}</div>
            <div class="admin-item-meta">${esc(c.channel_link||'')}\nref: ${esc(c.channel_ref||'')} • chat_id: ${esc(c.chat_id||'—')}</div>
          </div>
          <div class="chip">${c.active?'Активен':'Выключен'}</div>
        </div>
        <div class="admin-actions">
          <button class="btn-xs ghost" data-ch-edit="${c.id}">Редактировать</button>
          <button class="btn-xs ghost" data-ch-del="${c.id}">Удалить</button>
        </div>
      </div>`).join('');
    qa('[data-ch-edit]', box).forEach(b=>b.addEventListener('click', ()=>{
      const c=list.find(x=>String(x.id)===String(b.dataset.chEdit)); if(!c) return;
      $('chId').value=c.id; $('chTitle').value=c.title||''; $('chLink').value=c.channel_link||''; $('chRef').value=c.channel_ref||''; $('chChatId').value=c.chat_id||''; $('chJoinMode').value=c.join_mode||'sub'; $('chActive').checked=!!c.active;
      toast('Канал загружен в форму');
    }));
    qa('[data-ch-del]', box).forEach(b=>b.addEventListener('click', ()=>adminDeleteChannel(Number(b.dataset.chDel))));
  }catch(e){ box.innerHTML=`<div class="muted">${esc(e.message)}</div>`; }
}
function resetChannelForm(){ ['chId','chTitle','chLink','chRef','chChatId'].forEach(id=>$(id).value=''); $('chJoinMode').value='sub'; $('chActive').checked=true; }
async function saveChannel(){
  const body={ id:$('chId').value?Number($('chId').value):undefined, title:$('chTitle').value.trim(), channel_link:$('chLink').value.trim(), channel_ref:$('chRef').value.trim(), chat_id:$('chChatId').value.trim(), join_mode:$('chJoinMode').value, active:$('chActive').checked };
  if(!body.title || !body.channel_link){ toast('Название и ссылка обязательны','error'); return; }
  try{ await api('/api/admin/channels/save',{method:'POST', body}); toast('Канал сохранён','success'); resetChannelForm(); loadAdminChannels(); }
  catch(e){ toast(e.message,'error'); }
}
async function adminDeleteChannel(id){ if(!confirm('Удалить канал?')) return; try{ await api('/api/admin/channels/delete',{method:'POST', body:{id}}); toast('Удалено','success'); loadAdminChannels(); }catch(e){ toast(e.message,'error'); } }

async function loadAdminUsers(){
  if(!adminNeed()) return;
  const qv = $('adminUserQuery').value.trim();
  const box=$('adminUsersList'); box.innerHTML='<div class="muted">Загрузка...</div>';
  try{
    const r=await api('/api/admin/users?q='+encodeURIComponent(qv));
    const list=r.users||[];
    if(!list.length){ box.innerHTML='<div class="muted">Ничего не найдено</div>'; return; }
    box.innerHTML=list.map(u=>`
      <div class="admin-item">
        <div class="admin-item-top">
          <div style="display:flex;gap:10px;align-items:flex-start">
            <div class="leader-ava">${esc(u.avatar||'🚀')}</div>
            <div>
              <div class="admin-item-title">${esc(u.nickname||u.first_name||'User')} <span class="muted">(@${esc(u.username||'—')})</span></div>
              <div class="admin-item-meta">id: ${u.user_id} • баланс: ${fmt(u.balance)} ⭐ • заработано: ${fmt(u.total_earned)} ⭐ • реферер: ${u.referrer_id||'—'}${u.banned?' • BANNED':''}</div>
            </div>
          </div>
          <div class="chip">${u.is_admin?'admin':'user'}</div>
        </div>
        <div class="admin-actions">
          <button class="btn-xs ghost" data-u-add="${u.user_id}" data-amt="100">+100</button>
          <button class="btn-xs ghost" data-u-add="${u.user_id}" data-amt="-100">-100</button>
          <button class="btn-xs ghost" data-u-ban="${u.user_id}" data-banned="${u.banned? '0':'1'}">${u.banned?'Разбанить':'Забанить'}</button>
        </div>
      </div>`).join('');
    qa('[data-u-add]', box).forEach(b=>b.addEventListener('click', ()=>adminAdjustBalance(Number(b.dataset.uAdd), Number(b.dataset.amt))));
    qa('[data-u-ban]', box).forEach(b=>b.addEventListener('click', ()=>adminBanUser(Number(b.dataset.uBan), b.dataset.banned==='1')));
  }catch(e){ box.innerHTML=`<div class="muted">${esc(e.message)}</div>`; }
}
async function adminAdjustBalance(userId, amount){
  try{ await api('/api/admin/user/balance',{method:'POST', body:{user_id:userId, amount, mode:'add'}}); toast('Баланс обновлён','success'); loadAdminUsers(); }
  catch(e){ toast(e.message,'error'); }
}
async function adminBanUser(userId, banned){
  try{ await api('/api/admin/user/ban',{method:'POST', body:{user_id:userId, banned}}); toast(banned?'Пользователь забанен':'Пользователь разбанен','success'); loadAdminUsers(); }
  catch(e){ toast(e.message,'error'); }
}

async function loadAdminSettings(){
  if(!adminNeed()) return;
  try{
    const r=await api('/api/admin/settings'); const s=r.settings||{};
    $('setMinWithdraw').value = s.min_withdraw || 500;
    $('setWithdrawsOpen').checked = String(s.withdraws_open||'1') === '1';
    $('setWithdrawClosedText').value = s.withdraw_closed_text || '';
    $('setWithdrawChannelLink').value = s.withdraw_channel_link || '';
    $('setWithdrawChannelTitle').value = s.withdraw_channel_title || '';
    $('setRefReferrer').value = s.ref_reward_referrer || 100;
    $('setRefReferred').value = s.ref_reward_referred || 50;
    $('setRefQualify').value = s.ref_qualify_earn || 100;
    $('setRefMandatory').checked = String(s.ref_require_mandatory||'1') === '1';
  }catch(e){ toast(e.message,'error'); }
  loadAdminPromos();
}
async function saveSettings(){
  const settings = {
    min_withdraw: String(Number($('setMinWithdraw').value||500)),
    withdraws_open: $('setWithdrawsOpen').checked ? '1':'0',
    withdraw_closed_text: $('setWithdrawClosedText').value.trim(),
    withdraw_channel_link: $('setWithdrawChannelLink').value.trim(),
    withdraw_channel_title: $('setWithdrawChannelTitle').value.trim(),
    ref_reward_referrer: String(Number($('setRefReferrer').value||100)),
    ref_reward_referred: String(Number($('setRefReferred').value||50)),
    ref_qualify_earn: String(Number($('setRefQualify').value||100)),
    ref_require_mandatory: $('setRefMandatory').checked ? '1':'0',
  };
  try{ await api('/api/admin/settings',{method:'POST', body:{settings}}); toast('Настройки сохранены','success'); await loadMeSilently(); }
  catch(e){ toast(e.message,'error'); }
}
async function loadAdminPromos(){
  try{
    const r=await api('/api/admin/promos'); const list=r.promos||[];
    const box=$('adminPromosList');
    if(!list.length){ box.innerHTML='<div class="muted">Промокодов нет</div>'; return; }
    box.innerHTML=list.map(p=>`
      <div class="admin-item">
        <div class="admin-item-top">
          <div>
            <div class="admin-item-title">${esc(p.code)} <span class="muted">(+${fmt(p.reward)} ⭐)</span></div>
            <div class="admin-item-meta">uses: ${fmt(p.uses_count||0)}${p.max_uses!=null?'/'+fmt(p.max_uses):''} • active:${p.active?'yes':'no'}</div>
          </div>
          <button class="btn-xs ghost" data-promo-del="${p.id}">Удалить</button>
        </div>
      </div>`).join('');
    qa('[data-promo-del]', box).forEach(b=>b.addEventListener('click', async()=>{
      if(!confirm('Удалить промокод?')) return;
      try{ await api('/api/admin/promos/delete',{method:'POST', body:{id:Number(b.dataset.promoDel)}}); toast('Удалено','success'); loadAdminPromos(); }catch(e){ toast(e.message,'error'); }
    }));
  }catch{}
}
async function createPromo(){
  const code=$('promoCodeNew').value.trim();
  const reward=Number($('promoRewardNew').value||0);
  const maxUsesRaw=$('promoMaxUsesNew').value.trim();
  const max_uses = maxUsesRaw===''? null : Number(maxUsesRaw);
  if(!code || reward<=0){ toast('Укажи код и награду','error'); return; }
  try{ await api('/api/admin/promos/create',{method:'POST', body:{code, reward, max_uses}}); toast('Промокод создан','success'); $('promoCodeNew').value=''; $('promoRewardNew').value=''; $('promoMaxUsesNew').value=''; loadAdminPromos(); }
  catch(e){ toast(e.message,'error'); }
}


function bindEvents(){
  // nav
  qa('.nav-btn[data-page]').forEach(btn=>btn.addEventListener('click', ()=>showPage(btn.dataset.page)));
  $('brandHome').addEventListener('click', ()=>showPage('home'));
  $('topBalanceChip').addEventListener('click', ()=>showPage('withdraw'));
  $('miniProfileBtn').addEventListener('click', ()=>showPage('profile'));
  $('btnEarn').addEventListener('click', ()=>showPage('earn'));
  $('btnWithdrawHero').addEventListener('click', ()=>showPage('withdraw'));
  $('btnGoWithdraw')?.addEventListener('click', ()=>showPage('withdraw'));

  // earn tabs
  qa('[data-earn-tab]').forEach(btn=>btn.addEventListener('click', ()=>switchEarnTab(btn.dataset.earnTab)));
  // admin tabs
  qa('[data-admin-tab]').forEach(btn=>btn.addEventListener('click', ()=>switchAdminTab(btn.dataset.adminTab)));

  // game cards
  qa('[data-open-game]').forEach(btn=>btn.addEventListener('click', ()=>openGame(btn.dataset.openGame)));

  // onboarding
  $('btnSaveOnboard').addEventListener('click', saveOnboarding);
  $('profileAvatarBtn').addEventListener('click', ()=>showOnboarding(true));
  $('btnEditProfile').addEventListener('click', ()=>showOnboarding(true));

  // modal closes
  $('btnCloseGame').addEventListener('click', closeGameModal);
  $('gameModal').addEventListener('click', (e)=>{ if(e.target === $('gameModal')) closeGameModal(); });
  $('modalRoot').addEventListener('click', (e)=>{ if(e.target === $('modalRoot')) hideModal(); });
  // prevent closing onboard by outside click when not completed
  $('onboardModal').addEventListener('click', (e)=>{
    if(e.target === $('onboardModal') && state.profile?.user?.profile_completed) hideOnboarding();
  });

  // home quick actions
  $('btnOpenChestHome').addEventListener('click', ()=>openGame('chest'));
  $('btnClaimDailyHome').addEventListener('click', ()=>openGame('daily'));
  $('btnRefreshLeaders').addEventListener('click', loadLeaders);

  // earn
  $('btnRefreshTasks').addEventListener('click', loadTasks);
  $('btnCheckSub').addEventListener('click', checkSub);
  $('btnPromoRedeem').addEventListener('click', redeemPromo);
  $('promoInput').addEventListener('keydown', (e)=>{ if(e.key==='Enter') redeemPromo(); });

  // referrals
  $('btnCopyRef').addEventListener('click', copyRef);
  $('btnRefreshRefs').addEventListener('click', loadReferrals);

  // withdraw
  $('btnCreateWithdraw').addEventListener('click', createWithdraw);
  $('btnRefreshWithdraws').addEventListener('click', loadWithdraw);

  // profile
  $('btnRefreshTx').addEventListener('click', loadTransactions);

  // admin
  $('btnAdminRefreshStats').addEventListener('click', loadAdminStats);
  $('btnAdminOpenWithdraws').addEventListener('click', ()=>{ switchAdminTab('withdraws'); });
  $('btnAdminOpenTasks').addEventListener('click', ()=>{ switchAdminTab('tasks'); });
  $('btnAdminRefreshWithdraws').addEventListener('click', loadAdminWithdraws);
  $('adminWithdrawFilter').addEventListener('change', loadAdminWithdraws);
  $('btnSaveTask').addEventListener('click', saveTask);
  $('btnResetTask').addEventListener('click', resetTaskForm);
  $('btnAdminRefreshTasks').addEventListener('click', loadAdminTasks);
  $('btnAdminRefreshComps').addEventListener('click', loadAdminComps);
  $('adminTaskCompFilter').addEventListener('change', loadAdminComps);
  $('btnSaveChannel').addEventListener('click', saveChannel);
  $('btnResetChannel').addEventListener('click', resetChannelForm);
  $('btnAdminSearchUsers').addEventListener('click', loadAdminUsers);
  $('adminUserQuery').addEventListener('keydown', (e)=>{ if(e.key==='Enter') loadAdminUsers(); });
  $('btnSaveSettings').addEventListener('click', saveSettings);
  $('btnCreatePromo').addEventListener('click', createPromo);
}

async function redeemPromo(){
  const code = $('promoInput').value.trim();
  if(!code){ toast('Введите промокод','error'); return; }
  const btn=$('btnPromoRedeem'); btn.disabled=true;
  try{
    const r=await api('/api/promo/redeem',{method:'POST', body:{code}});
    toast(`Промокод активирован: +${r.result?.reward||0} ⭐`,'success');
    haptic('success');
    $('promoInput').value='';
    await loadMeSilently();
  }catch(e){ toast(e.message,'error'); haptic('error'); }
  finally{ btn.disabled=false; }
}

async function init(){
  try{
    if(TG){
      TG.ready();
      TG.expand();
      try{
        TG.setHeaderColor?.('#070812');
        TG.setBackgroundColor?.('#070812');
      }catch{}
    }
  }catch{}

  bindEvents();

  // default page
  const startPage = localStorage.getItem('active_page') || 'home';
  showPage(startPage);

  try{
    await loadMe();
  }catch(e){
    console.error(e);
    toast('Не удалось загрузить профиль. Откройте приложение из Telegram.', 'error');
    // show a basic visible error
    $('heroSub').textContent = 'Ошибка загрузки. Проверьте запуск через Telegram или DEV_MODE.';
  }
}

document.addEventListener('DOMContentLoaded', init);
