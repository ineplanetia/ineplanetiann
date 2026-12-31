// заставка: 4 секунды при каждом открытии
(()=>{
const d=document.createElement('div');d.className='intro';
d.innerHTML=`<i class="tile t1">${ic('gift')}</i><i class="tile t2">${ic('cart')}</i><i class="tile t3">${ic('box')}</i><svg viewBox="0 0 200 200" class="astro" aria-hidden="true"><rect x="62" y="84" width="76" height="70" rx="28" fill="#dcd8f5"/><circle cx="100" cy="66" r="42" fill="#f4f2ff"/><ellipse cx="102" cy="66" rx="30" ry="26" fill="#1b1150"/><path d="M84 56q10-14 30-8" stroke="#a98bff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M134 100q30-6 34-42" stroke="#dcd8f5" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M66 100l-22 30" stroke="#dcd8f5" stroke-width="18" stroke-linecap="round"/><rect x="24" y="128" width="42" height="44" rx="6" fill="#6b3df5"/><path d="M34 130q11-26 22 0" stroke="#b79cff" stroke-width="4" fill="none"/><path d="M82 150v34M120 150l14 30" stroke="#dcd8f5" stroke-width="22" stroke-linecap="round"/></svg><h1>Ineplanetian</h1><small></small><p></p><button type="button"></button>`;
document.body.append(d);d.querySelector('p').textContent=t('h1')+' '+t('h2');d.querySelector('small').textContent=t('tag');
let stop=null,done=false;const b=d.querySelector('button');b.textContent=t('skip');
const close=()=>{if(done)return;done=true;d.classList.add('out');setTimeout(()=>{stop?.();d.remove()},600)};
b.onclick=close;setTimeout(close,4500);
if(st.d3)import('./scene.js?v=4').then(m=>{if(!done)stop=m.start(d)}).catch(()=>{});
})();
