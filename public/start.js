// adres/#KOD otwiera tablicę, sam adres pokazuje stronę główną
const kod = decodeURIComponent(location.hash.slice(1)).trim().toUpperCase(), strona = document.getElementById('strona');
addEventListener('hashchange', () => location.reload());
if (!kod) strona.hidden = false;
else {
  const r = await fetch('/kod/' + encodeURIComponent(kod)).catch(() => null);
  if (r?.ok) {
    const { logged, name } = await r.json(), css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/board.css' }), root = document.createElement('div');
    await new Promise(ok => { css.onload = css.onerror = ok; document.head.append(css); });
    document.getElementById('styl').remove(); document.title = 'Tablica'; document.documentElement.style.height = '100%'; document.body.style.cssText = 'margin:0;height:100%;overflow:hidden'; root.style.height = '100%'; document.body.replaceChildren(root);
    const { createBoard } = await import('./board.js');
    // nazwa korepetytora jest zapisana na koncie, nazwa gościa w jego przeglądarce
    const saveName = async name => {
      const r = await fetch('/konto/nazwa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }).catch(() => { throw Error('Brak połączenia z serwerem. Spróbuj ponownie.'); }), j = await r.json();
      if (!r.ok) throw Error(j.error); return j.name;
    };
    window.board = await createBoard(root, { boardId: kod, shareUrl: `${location.origin}/#${kod}`, ...(logged && { home: '/panel', userName: name, saveName }) });
  } else {
    const [t, d] = !r ? ['Brak połączenia', 'Sprawdź internet i odśwież stronę.'] : r.status === 429 ? ['Odczekaj minutę', 'Było za dużo nietrafionych kodów. Potem otwórz link jeszcze raz.'] : r.status >= 500 ? ['Tablica chwilowo nie działa', 'Spróbuj odświeżyć stronę za chwilę.'] : ['Nie ma takiej tablicy', 'Sprawdź, czy link jest cały. Jeśli tak, poproś korepetytora o aktualny.'];
    strona.querySelector('h1').textContent = t; const ps = strona.querySelectorAll('section p'); ps[0].textContent = d; ps[1].remove(); strona.hidden = false;
  }
}
