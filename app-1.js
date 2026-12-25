const $ = id => document.getElementById(id);
const TRADES = ['بناء','فلاحة','كهرباء','سباكة','دهان','نجارة','حدادة','نقل','محلات','أعمال منزلية','أخرى'];
const say = t => { $('msg').textContent = t; };
const db = (window.supabase && SUPABASE_URL && SUPABASE_KEY) ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
let tab = 'job', posts = [];

TRADES.forEach(t => $('trade').add(new Option(t)));
$('fTrade').add(new Option('كل الحرف', ''));
TRADES.forEach(t => $('fTrade').add(new Option(t)));

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function btn(text, fn) { const b = el('button', text); b.onclick = fn; return b; }
function link(text, href) { const a = el('a', text, 'btn'); a.href = href; return a; }

function card(p) {
  const a = el('article');
  a.append(el('h3', p.title),
    el('small', `${p.trade} - ${p.district} - ${new Date(p.created_at).toLocaleDateString('ar-DZ')}`),
    el('p', p.details));
  const row = el('div', '', 'row');
  a.append(row);
  return [a, row];
}

function render() {
  const t = $('fTrade').value, d = $('fDistrict').value.trim();
  const found = posts.filter(p => p.kind === tab && (!t || p.trade === t) && p.district.includes(d));
  $('list').replaceChildren(...found.map(p => {
    const [a, row] = card(p);
    row.append(link('اتصل', 'tel:' + p.phone),
      link('واتساب', 'https://wa.me/213' + p.phone.slice(1)),
      btn('تبليغ', async () => {
        const reason = prompt('ما المشكلة في هذا الإعلان؟');
        if (!reason) return;
        const { error } = await db.from('reports').insert({ post_id: p.id, reason: reason.slice(0, 300) });
        say(error ? 'لم يُرسل التبليغ، حاول مجدداً.' : 'وصل تبليغك إلى المشرف.');
      }));
    return a;
  }));
  if (!found.length) $('list').append(el('p', 'لا توجد إعلانات بعد. كن أول من يضيف.'));
}

async function load() {
  if (!db) return say('التطبيق غير مربوط بقاعدة البيانات. املأ ملف config.js');
  const { data, error } = await db.from('posts').select('*').eq('status', 'approved').order('created_at', { ascending: false });
  if (error) return say('تعذر تحميل الإعلانات. تحقق من الاتصال.');
  posts = data; render();
}

function show(name) {
  say('');
  ['browse','add','admin'].forEach(s => $(s).hidden = s !== (name === 'job' || name === 'worker' ? 'browse' : name));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  if (name === 'job' || name === 'worker') { tab = name; render(); }
}
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => show(b.dataset.tab));
$('fTrade').onchange = $('fDistrict').oninput = render;

$('send').onclick = async () => {
  const p = { kind: $('kind').value, trade: $('trade').value };
  ['title','district','phone','details'].forEach(k => p[k] = $(k).value.trim());
  if (!p.title || !p.district) return say('اكتب العنوان والحي.');
  if (!/^0[567]\d{8}$/.test(p.phone)) return say('رقم الهاتف يجب أن يكون 10 أرقام ويبدأ بـ 05 أو 06 أو 07.');
  if (!$('adult').checked) return say('يجب الموافقة على الشرط قبل الإرسال.');
  if (!db) return say('التطبيق غير مربوط بقاعدة البيانات.');
  $('send').disabled = true;
  const { error } = await db.from('posts').insert(p);
  $('send').disabled = false;
  if (error) return say('لم يُرسل الإعلان. قد يكون الرقم محظوراً أو الاتصال ضعيفاً.');
  ['title','district','phone','details'].forEach(k => $(k).value = '');
  say('أُرسل إعلانك، وسيظهر بعد موافقة المشرف.');
};

async function ok(query) {
  const { error } = await query;
  say(error ? 'فشلت العملية.' : 'تم.');
  await adminPanel(); await load();
}

async function adminPanel() {
  const { data: { session } } = await db.auth.getSession();
  $('login').hidden = !!session;
  $('panel').replaceChildren();
  if (!session) return;
  const all = await db.from('posts').select('*').order('created_at', { ascending: false });
  const reps = await db.from('reports').select('*');
  if (all.error || reps.error) return say('تعذر تحميل لوحة المشرف.');
  $('panel').append(btn('خروج', async () => { await db.auth.signOut(); adminPanel(); }));
  all.data.forEach(p => {
    const [a, row] = card(p);
    const mine = reps.data.filter(r => r.post_id === p.id);
    a.insertBefore(el('small', `${p.status === 'approved' ? 'منشور' : 'ينتظر الموافقة'} - ${p.phone}`), row);
    mine.forEach(r => a.insertBefore(el('p', 'تبليغ: ' + r.reason), row));
    if (p.status !== 'approved') row.append(btn('اقبل', () => ok(db.from('posts').update({ status: 'approved' }).eq('id', p.id))));
    row.append(link('اتصل للتأكد', 'tel:' + p.phone),
      btn('احذف', () => confirm('حذف الإعلان؟') && ok(db.from('posts').delete().eq('id', p.id))),
      btn('احظر الرقم', async () => {
        if (!confirm('حظر الرقم وحذف كل إعلاناته؟')) return;
        const { error } = await db.from('banned').upsert({ phone: p.phone });
        if (error) return say('فشل الحظر.');
        ok(db.from('posts').delete().eq('phone', p.phone));
      }));
    $('panel').append(a);
  });
}

$('enter').onclick = async () => {
  if (!db) return say('التطبيق غير مربوط بقاعدة البيانات.');
  const { error } = await db.auth.signInWithPassword({ email: $('email').value, password: $('pass').value });
  if (error) return say('البريد أو كلمة السر غير صحيحة.');
  say(''); adminPanel();
};
function route() { if (location.hash === '#admin') { show('admin'); if (db) adminPanel(); } }
window.onhashchange = route;
load(); route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
