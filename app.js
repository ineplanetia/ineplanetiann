const $=s=>document.querySelector(s);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('ip_'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('ip_'+k,JSON.stringify(v))}catch{}};
const st={lang:load('lang',null),sl:load('sl','zh'),role:'b',theme:load('theme','dark'),rate:load('rate',70),d3:load('d3',true),cart:load('cart',[]),orders:load('orders',[]),chats:load('chats',{}),mine:load('mine',[]),shop:load('shop',null)};
let flt={c:'',city:'',max:'',days:''},scene=null;
const lang=()=>st.role==='s'?st.sl:(st.lang||'ru');
const pick=s=>String(s).split('|')[LANGS.indexOf(lang())]??String(s);
const t=k=>pick(S[k]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const all=()=>[...st.mine,...DEMO];
const find=id=>all().find(p=>p.id===id);
const money=v=>`${Math.round(v).toLocaleString('ru')} ₸ / ¥${Math.round(v/st.rate)}`;
const eta=p=>Math.min(...Object.values(DELIVERY).map(d=>d.days[p.country][1]));
let ship=load('ship','post');if(!DELIVERY[ship])ship='post';
const DN=()=>pick('дн.|күн|days|天');
const dName=k=>pick(DELIVERY[k].name);
const dCost=(k,p)=>DELIVERY[k].base+DELIVERY[k].perKg*p.kg;
const dDays=(k,items)=>[0,1].map(n=>Math.max(...items.map(p=>DELIVERY[k].days[p.country][n]))).join('–')+' '+DN();
const approx=k=>DELIVERY[k].known?'':t('approx')+' ';
const sums=()=>{const items=st.cart.map(c=>find(c.id)),goods=st.cart.reduce((s,c)=>s+c.price,0),d=items.reduce((s,p)=>s+dCost(ship,p),0);return{items,goods,d,total:goods+d}};
const summary=()=>{const x=sums();return `<p>${t('goods')}: ${money(x.goods)}<br>${t('deliv')}: ${approx(ship)}${money(x.d)}<br>${t('term')}: ${approx(ship)}${dDays(ship,x.items)}</p><p class="price">${t('total')}: ${approx(ship)}${money(x.total)}</p>`};
const cityName=p=>pick(CITIES[p.country][p.city]);
const catName=c=>c[1]==='export'?t('export'):pick(c[1]);
const btn=(act,label,arg='',cls='b')=>`<button type="button" class="${cls}" data-a="${act}" data-v="${arg}">${label}</button>`;
const opts=(arr,sel)=>arr.map(([v,l])=>`<option value="${v}"${String(v)===String(sel)?' selected':''}>${l}</option>`).join('');

// фото и видео: IndexedDB
const db=new Promise(r=>{try{const q=indexedDB.open('ineplanetian',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
async function putFile(f){const d=await db;if(!d||!f)return null;const id='m'+Date.now();return new Promise(r=>{const x=d.transaction('m','readwrite');x.objectStore('m').put(f,id);x.oncomplete=()=>r(id);x.onerror=x.onabort=()=>r(null)})}
async function showMedia(){const d=await db;if(!d)return;document.querySelectorAll('[data-m]').forEach(el=>{const q=d.transaction('m').objectStore('m').get(el.dataset.m);q.onsuccess=()=>{const f=q.result;if(!f)return;const m=document.createElement(f.type.startsWith('video')?'video':'img');m.className='m';m.src=URL.createObjectURL(f);m.controls=true;el.replaceChildren(m)}})}

const NR=()=>pick('Нет отзывов|Пікір жоқ|No reviews|暂无评价');
const groups=load('groups',{});
const groupBtn=p=>`<div class="row">${btn('cart',t('alone'),p.id,'b alt small')}${groups[p.id]?'':btn('join',t('withg'),p.id,'b small')}</div>${groups[p.id]?`<div class="mut">${t('need')}</div>${btn('second',t('second'),p.id,'b alt small')}`:''}`;
const card=p=>`<div class="card"><a href="#p/${p.id}">${p.media?`<div class="pic" data-m="${p.media}"></div>`:`<div class="pic">${art(p.icon)}</div>`}<div>${esc(pick(p.name))}</div><div class="mut">${t('solo')}: ${money(p.price)}</div><div class="price">${t('pair')}: ${money(p.price*.9)}</div><div class="mut">${p.rate||NR()} · ${esc(cityName(p))}</div></a>${groupBtn(p)}</div>`;
function list(path){
 let r=all().filter(p=>(!path||p.path===path||p.path.startsWith(path+'.'))&&(!flt.c||p.country===flt.c)&&(!flt.c||flt.city===''||p.city==flt.city)&&(!flt.max||p.price<=flt.max)&&(!flt.days||eta(p)<=flt.days));
 r.sort((a,b)=>eta(a)-eta(b));
 return `<div class="row"><select data-f="c">${opts([['',t('country')+': '+t('all')],['kz',t('kz')],['cn',t('cn')]],flt.c)}</select><select data-f="city">${opts([['',t('city')+': '+t('all')],...(CITIES[flt.c]||[]).map((c,i)=>[i,pick(c)])],flt.city)}</select></div>
 <div class="row"><input data-f="max" type="number" placeholder="${t('max')}" value="${flt.max}"><input data-f="days" type="number" placeholder="${t('days')}" value="${flt.days}"></div>
 <div class="grid">${r.map(card).join('')||t('empty')}</div>`;
}
const node=path=>{const [a,b,c]=path.split('.');const x=CATS[a];return b===undefined?catName(x):c===undefined?pick(x[2][b][0]):pick(x[2][b][1][c])};

const retText=o=>t(o.res||'rwait');
const retForm=i=>`<details><summary class="b alt">${t('ret')}</summary><select id="why${i}">${opts(['r1','r2','r3'].map(k=>[k,t(k)]))}</select><label class="mut">${t('proof')}<input id="pr${i}" type="file" accept="image/*,video/*"></label>${btn('ret',t('send'),i)}</details>`;
const V={
home:()=>!load('in',false)?`<section class="welcome" id="hero"><div><h1>${t('h1')}<br><em>${t('h2')}</em></h1>${btn('enter',t('login'),'','b wide')}${btn('enter',t('reg'),'','b alt wide')}<div class="duo"><a href="#cat">${ic('grid')}${t('catalog')}</a><a href="#cat/13">${ic('box')}${t('export')}</a></div><p>${t('nopass')}</p></div></section>`:
`<input id="q" type="search" maxlength="60" placeholder="${t('search')}" value="${esc(query)}"><div class="strip"><a href="#cat">${t('all')}</a>${CATS.map((c,i)=>`<a href="#cat/${i}">${catName(c)}</a>`).join('')}</div><div class="grid" id="feed">${feed()}</div><p class="mut">${t('demo')}</p>`,
admin:()=>`<h2>${t('admin')}</h2>${st.shop?`<div class="card">${esc(st.shop.name)} · ${badge()}<br>${btn('approve',t('okf'),'factory')}${btn('approve',t('oks'),'merchant','b alt')}</div>`:t('empty')}<h3>${t('orders')}</h3>${st.orders.map(o=>`<div class="card">№${esc(o.n)} · ${money(o.sum)}${o.ret?` · ${retText(o)}<br>${esc(t(o.why||'r1'))}${o.proof?`<div data-m="${esc(o.proof)}"></div>`:''}${o.res?'':btn('res',t('yes'),o.n+':rok')+btn('res',t('no'),o.n+':rno','b alt')}`:''}</div>`).join('')||t('empty')}`,
cat:path=>{if(!path)return `<h2>${t('catalog')}</h2><div class="grid">${CATS.map((c,i)=>`<a class="card" href="#cat/${i}"><div class="big">${ic(c[0])}</div>${catName(c)}</a>`).join('')}</div>`;
 const [a,b,c]=path.split('.');const kids=b===undefined?CATS[a][2].map(x=>x[0]):c===undefined?CATS[a][2][b][1]:[];
 return `<h2>${node(path)}</h2><div class="grid">${kids.map((k,i)=>`<a class="card" href="#cat/${path}.${i}">${pick(k)}</a>`).join('')}</div>${list(path)}`},
p:id=>{const p=find(id);if(!p)return t('empty');const rv=load('rv_'+id,[]);return `${p.media?`<div data-m="${p.media}"></div>`:`<div class="pic wide">${art(p.icon)}</div>`}<h2>${esc(pick(p.name))}</h2><div class="mut">${t('solo')}: ${money(p.price)}</div><div class="price">${t('pair')}: ${money(p.price*.9)}</div>
 <p>${t('deliv')} · ${esc(cityName(p))}<br>${Object.keys(DELIVERY).map(k=>`${dName(k)}: ${approx(k)}${money(dCost(k,p))}, ${dDays(k,[p])}`).join('<br>')}<br>${t('duty')}</p>${groupBtn(p)}<a class="b alt" href="#chat/${id}">${t('chat')}</a>
 <h3>${t('reviews')}</h3>${rv.length?'':`<p class="mut">${NR()}</p>`}${rv.map(x=>`<div class="card">${esc(x)}</div>`).join('')}<input id="rv" maxlength="200">${btn('review',t('send'),id)}`},
cart:()=>{if(!st.cart.length)return t('empty');return `<h2>${t('cart')}</h2>${st.cart.map((c,i)=>{const p=find(c.id);return `<div class="card">${esc(pick(p.name))}<div class="price">${money(c.price)}</div>${btn('del',ic('close'),i,'b alt')}</div>`}).join('')}
 <label>${t('deliv')}<select id="ship">${opts(Object.keys(DELIVERY).map(k=>[k,dName(k)]),ship)}</select></label><label>${t('point')}<select id="pt">${CITIES.kz.map(c=>`<option>${pick(c)} №1</option>`).join('')}</select></label>
 <div id="sum">${summary()}</div><p class="mut">${t('duty')}. ${t('demo')}</p>${btn('pay',t('pay'))}`},
orders:()=>`<h2>${t('orders')}</h2>${st.orders.map((o,i)=>`<div class="card">№${o.n} · ${money(o.sum)}<br>${esc(o.ship)} · ${esc(o.pt)}<br>${o.ret?`<b>${retText(o)}</b><br>${esc(t(o.why||'r1'))}${o.proof?`<div data-m="${esc(o.proof)}"></div>`:''}`:t('st')+retForm(i)}</div>`).join('')||t('empty')}`,
chats:()=>`<h2>${t('chats')}</h2>${roleBar()}${Object.keys(st.chats).filter(find).map(id=>`<a class="card" href="#chat/${id}">${esc(pick(find(id).name))}</a>`).join('')||t('empty')}`,
chat:id=>{const p=find(id);if(!p)return t('empty');const m=st.chats[id]||[];return `<h3>${esc(pick(p.name))}</h3>${roleBar()}<div>${m.map((x,i)=>bubble(id,x,i)).join('')}</div>
 <input id="txt" maxlength="160" placeholder="${t('msg')}"><label class="mut">${t('media')}<input id="file" type="file" accept="image/*,video/*"></label>${btn('send',t('send'),id)}`},
profile:()=>`<h2>${t('profile')}</h2>${st.shop?`<p>${esc(st.shop.name)} · ${badge()}</p>`:''}${[['orders','orders'],['sell','become'],['settings','settings'],['terms','terms'],['privacy','priv']].map(([h,k])=>`<a class="card" href="#${h}">${t(k)}</a>`).join('')}`,
settings:()=>`<h2>${t('settings')}</h2><label>${t('choose')}<select id="lng">${opts(LANGS.map((l,i)=>[l,LN[i]]),lang())}</select></label><label>${t('rate')}<input id="rate" type="number" min="1" value="${st.rate}"></label>${btn('theme',t('theme'),'','b alt')}${btn('d3',t('d3'),'','b alt')}`,
sell:()=>{const s=st.shop;if(s)return `<h2>${esc(s.name)}</h2><h3>${t('addp')}</h3><input id="pn" placeholder="${t('name')}" maxlength="80"><input id="pp" type="number" placeholder="${t('pkz')}"><input id="pw" type="number" placeholder="${t('weight')}">
 <select id="pc">${CATS.flatMap((c,a)=>c[2].flatMap((s,b)=>s[1].map((l,k)=>`<option value="${a}.${b}.${k}">${catName(c)} / ${pick(l)}</option>`))).join('')}</select><label class="mut">${t('media')}<input id="pf" type="file" accept="image/*,video/*"></label>${btn('addp',t('addp'))}`;
 return `<h2>${t('become')}</h2><p class="mut">${t('nodoc')}</p><select id="sc">${opts([['kz',t('kz')],['cn',t('cn')]])}</select><select id="sf">${opts(['ip','too'].map(k=>[k,t(k)]))}</select><input id="sn" placeholder="${t('name')}" maxlength="80"><select id="sy">${opts(CITIES.kz.map((c,i)=>[i,pick(c)]))}</select><input id="sk" placeholder="${t('contact')}" maxlength="80">${btn('shop',t('save'))}`},
terms:()=>`<h2>${t('terms')}</h2><p>${t('termst')}</p>`,
privacy:()=>`<h2>${t('priv')}</h2><p>${t('privt')}</p>`
};
const roleBar=()=>btn('role',t('buyer'),'b',st.role==='b'?'b':'b alt')+btn('role',t('seller'),'s',st.role==='s'?'b':'b alt');
function bubble(id,x,i){
 const mine=x.from===st.role,to=lang(),need=!mine&&x.text&&x.src!==to,tr=x.tr[to];
 let body=esc(x.text),extra='';
 if(need){if(tr&&!x.show){body=esc(tr);extra=btn('orig',t('orig'),id+':'+i,'link')}else if(tr){extra=btn('orig',t('tr'),id+':'+i,'link')}else if(x.failed===to){extra=`<div class="mut">${t('fail')}</div>`}else{extra='<div class="mut">…</div>';translate(x,to)}}
 return `<div class="msg${mine?' me':''}">${x.media?`<div data-m="${x.media}"></div>`:''}${body}${extra}</div>`;
}
const busy=new Set();
async function translate(x,to){
 const key=x.n+to;if(busy.has(key))return;busy.add(key);
 const c=l=>l==='zh'?'zh-CN':l;
 try{const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(x.text)}&langpair=${c(x.src)}|${c(to)}`,{signal:AbortSignal.timeout(8000)});const j=await r.json();if(j.responseStatus!=200)throw 0;
 const d=new DOMParser().parseFromString(j.responseData.translatedText,'text/html');x.tr[to]=d.documentElement.textContent;x.failed=null}catch{x.failed=to}
 busy.delete(key);save('chats',st.chats);if(location.hash.startsWith('#chat/'))render(true);
}
let query='';
const val=s=>$(s).value.trim();
// не принимаем длинные номера (карты, ИИН)
const secret=(...v)=>v.some(x=>/\d(?:[ -]?\d){11,}/.test(x))&&(alert(t('nosecret')),true);
const badge=()=>st.shop?t(st.shop.status||'wait'):'';
const feed=()=>{const q=query.toLowerCase(),r=all().filter(p=>p.name.toLowerCase().includes(q));return r.map(card).join('')||t('empty')};
const A={
enter:()=>save('in',true),
approve:k=>{st.shop.status=k;save('shop',st.shop)},
cart:id=>{st.cart.push({id,price:find(id).price});save('cart',st.cart);location.hash='cart'},
join:id=>{groups[id]=1;save('groups',groups)},
second:id=>{delete groups[id];save('groups',groups);st.cart.push({id,price:find(id).price*.9});save('cart',st.cart);location.hash='cart'},
del:i=>{st.cart.splice(i,1);save('cart',st.cart)},
pay:()=>{st.orders.unshift({n:Date.now()%100000,sum:sums().total,ship:dName(ship),pt:val('#pt')});st.cart=[];save('cart',st.cart);save('orders',st.orders);location.hash='orders'},
ret:async i=>{const why=val('#why'+i),f=$('#pr'+i).files[0],proof=await putFile(f);if(why!=='r1'&&!proof){alert(t('proof'));return}Object.assign(st.orders[i],{ret:true,why,proof});save('orders',st.orders)},
res:v=>{const [n,k]=v.split(':');const o=st.orders.find(x=>x.n==n);if(o){o.res=k;save('orders',st.orders)}},
review:id=>{if(val('#rv')&&!secret(val('#rv')))save('rv_'+id,[...load('rv_'+id,[]),val('#rv')])},
role:r=>{st.role=r},
orig:v=>{const [id,i]=v.split(':');const x=st.chats[id][i];x.show=!x.show},
send:async id=>{const text=val('#txt'),f=$('#file').files[0];if((!text&&!f)||secret(text))return;const from=st.role,src=lang(),media=await putFile(f);if(!text&&!media)return;(st.chats[id]??=[]).push({n:Date.now(),from,src,text,media,tr:{}});save('chats',st.chats)},
theme:()=>{st.theme=st.theme==='dark'?'light':'dark';save('theme',st.theme)},
d3:()=>{st.d3=!st.d3;save('d3',st.d3);location.hash='home'},
shop:()=>{if(!val('#sn')||secret(val('#sn'),val('#sk')))return;st.shop={country:val('#sc'),form:val('#sf'),name:val('#sn'),city:+val('#sy'),contact:val('#sk')};save('shop',st.shop)},
addp:async()=>{const name=val('#pn'),price=+val('#pp'),kg=+val('#pw')||1,path=val('#pc'),f=$('#pf').files[0];if(!name||!(price>0)||secret(name))return;const media=await putFile(f);st.mine.unshift({id:'u'+Date.now(),icon:'box',name:name.replace(/\|/g,'/'),path,country:st.shop.country,city:st.shop.city,price,kg,media});save('mine',st.mine);location.hash='home'},
lang:l=>{st.lang=l;save('lang',l)}
};
const validPath=p=>{const [a,b,c]=p.split('.');return !!CATS[a]&&(b===undefined||!!CATS[a][2][b])&&(c===undefined||!!CATS[a][2][b][1][c])};
function render(keep){
 const [page,arg]=location.hash.slice(1).split('/');const name=Object.hasOwn(V,page)&&(page!=='cat'||!arg||(/^\d+(\.\d+){0,2}$/.test(arg)&&validPath(arg)))?page:'home';
 document.documentElement.dataset.theme=st.theme;document.documentElement.lang=lang();
 const typed=keep===true?$('#txt')?.value:'';
 scene?.();scene=null;$('#drop').hidden=true;
 if(!st.lang){$('#app').innerHTML=`<h2>Тілді таңдаңыз / Choose language</h2>${LANGS.map((l,i)=>btn('lang',LN[i],l)).join('')}`;$('#nav').innerHTML='';return}
 $('#app').innerHTML=V[name](arg);if(typed)$('#txt').value=typed;
 $('#nav').innerHTML=[['home','home','home'],['cat','grid','catalog'],['cart','cart','cart'],['chats','chat','chats'],['profile','user','profile'],['settings','gear','settings']].map(([h,i,k])=>`<a href="#${h}" class="${h===name?'on':''}"><b>${ic(i)}</b>${t(k)}</a>`).join('');
 $('#drop').innerHTML=btn('role',t(st.role==='b'?'seller':'buyer'),st.role==='b'?'s':'b','b alt')+`<a href="#sell">${t('become')}</a>`;
 showMedia();
 if(name==='home'&&st.d3&&$('#hero')){const el=$('#hero');import('./scene.js?v=5').then(m=>{if(el.isConnected){scene?.();scene=m.start(el)}}).catch(()=>{})}
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(b){await A[b.dataset.a](b.dataset.v);render()}});
document.addEventListener('input',e=>{if(e.target.id==='q'){query=e.target.value;$('#feed').innerHTML=feed();showMedia()}});
document.addEventListener('change',e=>{const el=e.target;
 if(el.dataset.f){flt[el.dataset.f]=el.value;if(el.dataset.f==='c')flt.city='';render()}
 else if(el.id==='ship'){ship=el.value;save('ship',ship);$('#sum').innerHTML=summary()}
 else if(el.id==='lng'){if(st.role==='s'){st.sl=el.value;save('sl',el.value)}else A.lang(el.value);render()}
 else if(el.id==='rate'){st.rate=+el.value>0?+el.value:70;save('rate',st.rate)}
 else if(el.id==='sc'){const c=CITIES[el.value];$('#sy').innerHTML=opts(c.map((x,i)=>[i,pick(x)]));$('#sf').innerHTML=opts((el.value==='kz'?['ip','too']:['co']).map(k=>[k,t(k)]))}});
$('#menu').innerHTML=ic('dots');
$('#menu').onclick=()=>$('#drop').hidden=!$('#drop').hidden;
addEventListener('hashchange',render);render();
