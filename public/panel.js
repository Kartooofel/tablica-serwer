import { h } from './ui.js';
const $ = s => document.querySelector(s), err = $('.err'), fmt = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
async function api(url, body) {
  err.textContent = ''; let r, j; try { r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json(); } catch { err.textContent = 'Brak połączenia z serwerem. Spróbuj ponownie.'; throw Error('offline'); }
  if (r.status === 401) location.href = '/logowanie'; if (!r.ok) { err.textContent = j.error; throw Error(j.error); } return j;
}
async function load() {
  const l = await api('/tablice'); $('#pusto').hidden = l.length > 0;
  $('ul').replaceChildren(...l.map(b => { const name = b.title || 'Bez nazwy', url = `${location.origin}/#${b.id}`; return h('li', {}, h('a', { href: url }, h('b', {}, name), h('small', {}, `Zmieniona ${fmt.format(b.edited)}${b.online ? `, teraz otwarta (${b.online})` : ''}`)),
    h('button', { 'aria-label': `Kopiuj link do tablicy ${name}`, onclick: async e => { const t = e.currentTarget; try { await navigator.clipboard.writeText(url); t.textContent = 'Skopiowano'; setTimeout(() => { t.textContent = 'Kopiuj link'; }, 2000); } catch { prompt('Link do tablicy:', url); } } }, 'Kopiuj link'),
    h('button', { class: 'del', 'aria-label': `Usuń tablicę ${name}`, onclick: async () => { if (confirm(`Usunąć tablicę „${name}”? Link dla ucznia przestanie działać.`)) { await api('/tablice/usun', { id: b.id }); load(); } } }, 'Usuń')); }));
}
$('.new').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; try { const r = await api('/tablice', { title: e.target.elements.title.value }); e.target.reset(); location.href = '/#' + r.id; } finally { b.disabled = false; } };
$('#wyloguj').onclick = async () => { await api('/konto/logout', {}); location.href = '/'; };
addEventListener('pageshow', e => { if (e.persisted) load(); }); load();
