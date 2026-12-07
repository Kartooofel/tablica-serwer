const $ = s => document.querySelector(s); let land = true;
$('iframe').src = '/' + location.hash;
function fit() {
  let [w, h] = $('#m').value.split('x').map(Number); if (land) [w, h] = [h, w];
  const k = Math.min(1, (innerWidth - 24) / (w + 48), (innerHeight - 60) / (h + 48)), d = $('#dev');
  d.style.width = w + 'px'; d.style.height = h + 'px'; d.style.transform = `scale(${k}) translateX(-50%)`; $('#i').textContent = `skala ${Math.round(k * 100)}%`;
}
$('#r').onclick = () => { land = !land; fit(); }; $('#m').onchange = fit; addEventListener('resize', fit); fit();
