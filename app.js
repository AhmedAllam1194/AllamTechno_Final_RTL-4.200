
// Theme switch
const themeSel = document.getElementById('themeSwitch');
if(themeSel){
  themeSel.value = (localStorage.getItem('AT_theme') || 'light');
  document.documentElement.setAttribute('data-theme', themeSel.value);
  themeSel.addEventListener('change', ()=> {
    document.documentElement.setAttribute('data-theme', themeSel.value);
    localStorage.setItem('AT_theme', themeSel.value);
  });
}

// Auth check
(function(){
  const u = localStorage.getItem('AT_user');
  if(!u){ location.href='login.html'; return; }
  // Splash after login once
  const showSplash = localStorage.getItem('AT_showSplash') === '1';
  if(showSplash){
    const s = document.getElementById('splash');
    s.hidden = false;
    setTimeout(()=>{ s.hidden = true; localStorage.removeItem('AT_showSplash'); }, 3000);
  }
})();

// Fake dataset (demo)
const demo = {
  orders:[
    {id:1001, company:'مطاعم السعادة', item:'A-101', status:'قيد التنفيذ', type:'bike', driver:'محمود', price:1.5, lat:29.37, lng:47.97},
    {id:1002, company:'حلويات الشفاء', item:'A-102', status:'تم التسليم', type:'car', driver:'علي', price:2.2, lat:29.37, lng:48.00},
    {id:1003, company:'مطاعم السعادة', item:'A-103', status:'معلق', type:'bike', driver:'سالم', price:0.7, lat:29.33, lng:48.05},
    {id:1004, company:'مطاعم السعادة', item:'A-104', status:'قيد التنفيذ', type:'bike', driver:'محمود', price:1.1, lat:29.36, lng:47.99}
  ],
  drivers:[
    {name:'محمود', phone:'50000001', status:'متاح', rating:4.7},
    {name:'علي', phone:'50000002', status:'مشغول', rating:4.5},
    {name:'سالم', phone:'50000003', status:'متاح', rating:4.3}
  ],
  accounts:[
    {date:'2025-08-10', type:'قبض', amount:120.5, note:'دفعة شركة السعادة'},
    {date:'2025-08-10', type:'صرف', amount:50, note:'بنزين'}
  ]
};

// KPI fill
function refreshKPIs(){
  const done = demo.orders.filter(o=>o.status==='تم التسليم').length;
  const pend = demo.orders.filter(o=>o.status==='معلق').length;
  const prog = demo.orders.filter(o=>o.status==='قيد التنفيذ').length;
  const rev  = demo.orders.filter(o=>o.status==='تم التسليم').reduce((s,o)=>s+o.price,0).toFixed(2);
  document.getElementById('kpiDone').textContent=done;
  document.getElementById('kpiPending').textContent=pend;
  document.getElementById('kpiInprog').textContent=prog;
  document.getElementById('revToday').textContent=rev;
  document.getElementById('bestCell').textContent = 'محمود / 8';
}
refreshKPIs();

// Chart
let bar;
function loadChart(){
  const ctx = document.getElementById('bar3d');
  if(!ctx) return;
  const data = {labels:['معلق','قيد','تم'], datasets:[{label:'الطلبات', data:[
    demo.orders.filter(o=>o.status==='معلق').length,
    demo.orders.filter(o=>o.status==='قيد التنفيذ').length,
    demo.orders.filter(o=>o.status==='تم التسليم').length
  ]}]};
  if(bar) bar.destroy();
  bar = new Chart(ctx,{type:'bar', data, options:{plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true}}}});
}
loadChart();

// Map
let map;
function loadMap(){
  const el = document.getElementById('map'); if(!el) return;
  map = L.map(el).setView([29.37, 48.00], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);
  demo.orders.forEach(o=>{
    const m = L.marker([o.lat,o.lng]).addTo(map);
    m.bindPopup(`${o.item} — ${o.status}`);
  });
}
loadMap();

// Menu interactions
document.querySelectorAll('.nav-item.has-children').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    btn.parentElement.classList.toggle('open');
  });
});
document.querySelectorAll('[data-page]').forEach(el=>{
  el.addEventListener('click', (e)=>{
    const p = el.getAttribute('data-page');
    if(!p) return;
    e.preventDefault();
    route(p);
  });
});
document.getElementById('logoutBtn')?.addEventListener('click', ()=>{
  localStorage.removeItem('AT_user'); location.href='login.html';
});

function route(page){
  document.getElementById('crumb').textContent = pageName(page);
  document.querySelectorAll('.nav-item').forEach(i=>i.classList.remove('active'));
  // mark parent if exists
  const mark = document.querySelector(`.nav-item[data-page="${page}"]`);
  if(mark) mark.classList.add('active');
  renderPage(page);
}

function pageName(k){
  const map = {
    'home':'الرئيسية','orders':'قائمة الطلبات','assign':'إسناد الطلبات',
    'drivers':'إدارة السائقين','shifts':'جداول الشيفتات','performance':'تتبّع الأداء',
    'fleet':'المركبات','service-oil':'تغيير الزيت','service-fuel':'بنزين','service-general':'صيانة عامة',
    'accounts':'الحسابات','contracts':'العقود','movements':'حركة الحسابات',
    'reports':'التقارير','theme':'إعدادات المظهر','dev':'إعدادات المطوّر',
    'report-today':'تقرير اليوم','report-range':'تقرير من/إلى'
  };
  return map[k]||k;
}

function renderTable(headers, rows){
  const search = document.createElement('div');
  search.className = 'searchbar';
  const q = document.createElement('input'); q.placeholder='بحث...';
  search.appendChild(q);
  const wrap = document.createElement('div');
  const tbl = document.createElement('table'); tbl.className='tbl';
  const thead = document.createElement('thead'); const tr = document.createElement('tr');
  headers.forEach(h=>{ const th=document.createElement('th'); th.textContent=h; tr.appendChild(th); });
  thead.appendChild(tr); tbl.appendChild(thead);
  const tb = document.createElement('tbody');
  function renderBody(){
    tb.innerHTML='';
    rows().filter(r=>{
      const t = q.value.trim();
      return !t || JSON.stringify(r).includes(t);
    }).forEach(r=>{
      const tr=document.createElement('tr');
      headers.forEach(h=>{ const td=document.createElement('td'); td.textContent=r[h]??''; tr.appendChild(td);});
      tb.appendChild(tr);
    });
  }
  q.addEventListener('input', renderBody);
  renderBody();
  tbl.appendChild(tb);
  wrap.appendChild(search); wrap.appendChild(tbl);
  return wrap;
}

function renderPage(page){
  const title = document.getElementById('dynTitle');
  const body = document.getElementById('dynBody');
  title.textContent = pageName(page);
  body.innerHTML = '';

  if(page==='home'){ body.innerHTML = '<p>هذه نظرة عامة سريعة.</p>'; return; }

  if(page==='orders'){
    body.appendChild(renderTable(
      ['id','company','item','status','driver','price'],
      ()=> demo.orders.map(o=>({id:o.id,company:o.company,item:o.item,status:o.status,driver:o.driver,price:o.price}))
    ));
    return;
  }

  if(page==='assign'){
    const c = document.createElement('div'); c.className='searchbar';
    const rest = document.createElement('input'); rest.placeholder='ابحث باسم المطعم';
    const drv = document.createElement('input'); drv.placeholder='ابحث باسم السائق';
    const btn = document.createElement('button'); btn.textContent='إسناد الآن'; btn.className='pill';
    c.append(rest, drv, btn); body.appendChild(c);
    body.appendChild(renderTable(
      ['id','company','status','driver'],
      ()=> demo.orders.map(o=>({id:o.id,company:o.company,status:o.status,driver:o.driver}))
    ));
    return;
  }

  if(page==='drivers'){
    body.appendChild(renderTable(
      ['name','phone','status','rating'],
      ()=> demo.drivers
    ));
    return;
  }

  if(page==='accounts'){
    body.appendChild(renderTable(
      ['date','type','amount','note'],
      ()=> demo.accounts
    ));
    return;
  }

  // placeholders for others
  body.innerHTML = '<p>هذه الصفحة جاهزة لتفعيل المميزات الخاصة بها.</p>';
}

// default
route('home');
