const $ = s => document.querySelector(s), views = ['setup', 'login', 'recover', 'kod'];
function show(v) { for (const x of views) $('#' + x).hidden = x !== v; ($('#' + v + ' input') || $('#' + v + ' h1')).focus(); }
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => show(b.dataset.go);
for (const v of ['setup', 'login', 'recover']) $('#' + v).onsubmit = async e => {
  e.preventDefault(); const f = e.target, err = f.querySelector('.err'), b = f.querySelector('.pri'), d = Object.fromEntries(new FormData(f)); err.textContent = '';
  if ('repeat' in d && d.password !== d.repeat) { err.textContent = 'Hasła nie są takie same.'; f.elements.repeat.focus(); return; }
  b.disabled = true;
  try {
    const r = await fetch('/konto/' + v, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }), j = await r.json();
    if (!r.ok) { err.textContent = j.error; if (v === 'setup' && r.status === 409) show('login'); return; }
    f.reset(); if (!j.code) { location.href = '/panel'; return; }
    $('.kod').textContent = j.code; $('#opis').textContent = (v === 'recover' ? 'Poprzedni kod już nie działa, to jest nowy. ' : '') + 'Pozwoli Ci ustawić nowy login lub hasło, jeśli je zapomnisz. Pokazujemy go tylko teraz.'; show('kod');
  } catch { err.textContent = 'Brak połączenia z serwerem. Spróbuj ponownie.'; } finally { b.disabled = false; }
};
$('#kopiuj').onclick = async e => { try { await navigator.clipboard.writeText($('.kod').textContent); e.target.textContent = 'Skopiowano'; } catch { getSelection().selectAllChildren($('.kod')); e.target.textContent = 'Zaznaczono, skopiuj ręcznie'; } setTimeout(() => { e.target.textContent = 'Kopiuj kod'; }, 2500); };
$('#dalej').onclick = () => { location.href = '/panel'; };
try {
  const r = await fetch('/konto/stan'), j = await r.json();
  if (j.logged) location.replace('/panel'); else { show(r.ok && !j.exists ? 'setup' : 'login'); if (!r.ok) $('#login .err').textContent = j.error; }
} catch { show('login'); $('#login .err').textContent = 'Brak połączenia z serwerem. Odśwież stronę.'; }
