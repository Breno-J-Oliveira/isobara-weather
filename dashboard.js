'use strict';
const $ = selector => document.querySelector(selector);
const paths = {
  locate:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
  compare:'M3 7h17l-5-5m6 15H4l5 5',
  graph:'M3 3v18h18M6 15l5-6 4 3 6-8',
  install:'M12 2v14l-5-5m5 5 5-5M3 15v6h18v-6',
  refresh:'M20 9a8 8 0 1 0 0 6M20 3v6h-6',
  moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0',
  star:'M12 2l3 6.5 7 1-5 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-1Z',
  history:'M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2',
  clock:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0 M12 7v5l3 2',
  calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
  pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0Q20 14 12 22 M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  drop:'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2Z',
  wind:'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3',
  feel:'M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0 M12 10v8M18 6h3m-3 4h2',
  rain:'M6 15a5 5 0 0 1 0-10 7 7 0 0 1 13 3 4 4 0 0 1 0 7 M10 14l-2 5m7-4-2 6',
  sunset:'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v6m-3-3 3 3 3-3M3 8l2 2m14 0 2-2'
};
function icon(key, fill='none') {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

let city, weather, tab = 0, requestId = 0;
const initial = {name:'Santo André', admin1:'São Paulo', latitude:-23.6639, longitude:-46.5383};
const saved = JSON.parse(localStorage.getItem('isobara-stars') || '[]');
const label = item => item.name + ', ' + item.admin1;
const same = item => item.latitude === city.latitude && item.longitude === city.longitude;
const fmt = (n, unit='°') => Number.isFinite(n) ? Math.round(n) + unit : '—';
const localDate = (day, options) => new Date(day+'T12:00').toLocaleDateString('pt-BR', options);
const time = stamp => stamp?.slice(11,16) || '—';
const description = code => (weather.descriptions[code] || 'Condição desconhecida').replace('Ceu','Céu');

function symbol(code, day=1) {
  const sun = day ? '<circle cx="16" cy="16" r="9" fill="#ffb632"/><path d="M16 2v2m0 24v2M2 16h2m24 0h2M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2" stroke="#ffad1e" stroke-width="2.3" stroke-linecap="round"/>'
    : '<path fill="#8398c4" d="M19 4a12 12 0 1 0 9 18A13 13 0 0 1 19 4"/>';
  const cloud = '<path d="M8 24a6 6 0 0 1 0-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10Z" fill="#c4d5e2" stroke="#9fb9cc"/>';
  return `<svg role="img" aria-label="${description(code)}" viewBox="0 0 32 32">
    ${code == null ? '' : code < 2 ? sun : (code === 2 ? '<g transform="translate(9 -1) scale(.68)">'+sun+'</g>' : '') + cloud}
    ${code >= 95 ? '<path fill="#ffa619" d="M16 18h6l-5 6h4l-9 8 2-7h-4Z"/>' : code >= 51 ? '<path stroke="#429ee1" stroke-linecap="round" stroke-width="2.5" d="M10 26l-2 4m8-4-2 4m8-4-2 4"/>' : ''}
    </svg>`;
}

// Seeded ridgelines keep the landscape stable when resizing.
function landscape() {
  const canvas = $('#scene'), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w*2;
  canvas.height = h*2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  let seed = 137;
  const rand = () => (seed = seed*16807 % 2147483647)/2147483647;
  const dark=document.documentElement.classList.contains('dark');
  const sky = ctx.createLinearGradient(0,0,0,h*.82);
  sky.addColorStop(0,dark?'#07162e':'#89cdd9');
  sky.addColorStop(.63,dark?'#365782':'#ffdeb0');
  sky.addColorStop(1,dark?'#927494':'#ffa67d');
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = dark?'#e2f7ff':'#fff7cd';
  ctx.beginPath();
  ctx.arc(w*.746,h*.42,h*.155,0,7);
  ctx.fill();
  if(dark){
    for(let i=0;i<160;i++){
      ctx.fillStyle='rgba(224,245,255,'+rand()+')';
      ctx.beginPath();
      ctx.arc(rand()*w,rand()*h*.49,rand()*1.3,0,7);
      ctx.fill();
    }
  }
  for(let i=0;i<(dark?0:38);i++){
    ctx.fillStyle='rgba(255,249,225,.32)';
    ctx.beginPath();
    ctx.ellipse(rand()*w,rand()*h*.49,w*rand()*.09,rand()*3,0,0,7);
    ctx.fill();
  }
  function ridge(color, points, trees) {
    ctx.fillStyle=color;
    let jitter=0;
    for(let x=0;x<w;x++){
      const t=x/w*(points.length-1), i=Math.floor(t);
      jitter=.94*jitter+(rand()-.5)*2;
      const y=h*(points[i]+(points[i+1]-points[i])*(t-i))+jitter;
      ctx.fillRect(x,y,1.2,h);
      if(trees && rand()<.32){
        const size=trees*(.15+rand()**3);
        for(let j=0;j<5;j++){
          const half=size*(.045+j*.022);
          const base=y-size*(.69-j*.18);
          ctx.beginPath();
          ctx.moveTo(x-half,base);
          ctx.lineTo(x,base-size*.38);
          ctx.lineTo(x+half,base);
          ctx.fill();
        }
      }
    }
  }
  ridge(dark?'#47577a':'#abaeaa',[.8,.6,.65,.46,.57,.33,.49,.63,.48,.31,.44],0);
  ridge(dark?'#364c70':'#779fa1',[.9,.7,.5,.57,.38,.53,.63,.7,.56,.47,.32],0);
  ridge(dark?'#24425e':'#49888c',[1,.8,.7,.57,.51,.62,.75,.8,.7,.59,.54],9);
  ridge(dark?'#112f47':'#22686d',[1,.9,.73,.65,.7,.78,.84,.92,.8,.72,.6],24);
  ridge(dark?'#071d2c':'#104950',[1,1,.94,.81,.89,.96,1.06,1.07,.97,.87,.74],64);
  ctx.strokeStyle=dark?'transparent':'#305861';
  ctx.lineWidth=1.6;
  for(const [x,y,s] of [[.59,.23,8],[.61,.18,6],[.635,.26,5],[.565,.29,4]]){
    ctx.beginPath();
    ctx.moveTo(x*w-s,y*h);
    ctx.quadraticCurveTo(x*w,y*h+1,x*w,y*h+4);
    ctx.quadraticCurveTo(x*w+2,y*h,x*w+s,y*h-2);
    ctx.stroke();
  }
  const mist=ctx.createLinearGradient(0,0,w*.61,0);
  mist.addColorStop(0,dark?'#10293a':'#def3f2');
  mist.addColorStop(.39,dark?'#10293af5':'#def3f2f5');
  mist.addColorStop(1,dark?'#10293a00':'#def3f200');
  ctx.fillStyle=mist;
  ctx.fillRect(0,0,w,h);
}
new ResizeObserver(landscape).observe($('#scene'));

function themeButton(){
  const dark=document.documentElement.classList.contains('dark');
  $('#theme').innerHTML=icon(dark?'sun':'moon');
  $('#theme').title=dark?'Usar modo claro':'Usar modo escuro';
  $('#theme').setAttribute('aria-pressed',dark);
}
themeButton();
$('#theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark');
  themeButton();
  landscape();
  localStorage.setItem('isobara-theme',dark?'dark':'light');
};
$('#refresh').onclick=()=>load(city,false);

const chart=$('#chart');
function pager(){
  $('#prev').disabled=chart.scrollLeft<1;
  $('#next').disabled=chart.scrollLeft+chart.clientWidth>=chart.scrollWidth-1;
}
chart.onscroll=pager;
new ResizeObserver(pager).observe(chart);
$('#prev').onclick=()=>chart.scrollLeft-=chart.clientWidth;
$('#next').onclick=()=>chart.scrollLeft+=chart.clientWidth;

function plot(){
  const hours=weather.hourly;
  const start=hours.time.indexOf(weather.current.time.slice(0,13)+':00');
  const indexes=Array.from({length:24},(_,i)=>Math.max(0,start)+i);
  const values=hours[['temperature_2m','precipitation_probability','wind_speed_10m'][tab]];
  const numbers=indexes.map(i=>values[i]).filter(Number.isFinite);
  const low=Math.min(...numbers), span=Math.max(1,Math.max(...numbers)-low);
  const unit=['°','%',' km/h'][tab];
  const points=indexes.map((i,j)=>[40+j*80,145-(values[i]-low)/span*90]);
  let line='M'+points[0];
  points.slice(1).forEach(([x,y],j)=>line+=` C${x-40} ${points[j][1]} ${x-40} ${y} ${x} ${y}`);
  $('#chart').innerHTML=`<svg id="plot" viewBox="0 0 1920 200" role="img" aria-label="Previsão nas próximas 24 horas">
    <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#58cbb7" stop-opacity=".47"/><stop offset="1" stop-color="#58cbb7" stop-opacity=".03"/></linearGradient></defs>
    <path d="M0 55H1920M0 105H1920M0 155H1920" stroke="#dce9e9" stroke-dasharray="4 5"/>
    ${numbers.length===24 ? `<path d="${line}V200H40Z" fill="url(#area)"/><path d="${line}" fill="none" stroke="#008a79" stroke-width="3.5"/>` : ''}
    ${points.map(([x,y],j)=>`<text x="${x}" y="${numbers.length===24?y-17:90}" font-weight="600" font-size="${tab===2?16:21}" fill="#164145" text-anchor="middle">${fmt(values[indexes[j]],unit)}</text>
    ${numbers.length===24?`<circle cx="${x}" cy="${y}" r="5" fill="white" stroke="#008a79" stroke-width="3"/>`:''}`).join('')}
    </svg><div class="columns">${indexes.map(i=>`<button data-hour="${i}">${symbol(hours.weather_code[i],hours.is_day[i])}<small>${time(hours.time[i]).slice(0,2)}h</small></button>`).join('')}</div>`;
  chart.querySelectorAll('button').forEach(button=>button.onclick=()=>showHour(Number(button.dataset.hour)));
  pager();
  document.querySelectorAll('#tabs button').forEach((button,i)=>button.setAttribute('aria-pressed',i===tab));
}
document.querySelectorAll('#tabs button').forEach((button,i)=>button.onclick=()=>{tab=i;plot()});

function favorite(){
  const active=saved.some(same);
  $('#favorite').innerHTML=icon('star',active?'currentColor':'none');
  $('#favorite').setAttribute('aria-pressed',active);
}
$('#favorite').onclick=()=>{
  const index=saved.findIndex(same);
  if(index<0) saved.push(city);
  else saved.splice(index,1);
  localStorage.setItem('isobara-stars',JSON.stringify(saved));
  favorite();
};
function decimal(value,unit=''){
  return Number.isFinite(value)?value.toLocaleString('pt-BR',{maximumFractionDigits:2})+unit:'—';
}
function duration(seconds){
  if(!Number.isFinite(seconds))return '—';
  const minutes=Math.round(seconds/60);
  return Math.floor(minutes/60)+'h '+minutes%60+'min';
}
function facts(items){
  return items.map(([name,value])=>`<div><dt><small>${name}</small></dt><dd>${value}</dd></div>`).join('');
}
function showHour(i){
  const h=weather.hourly;
  $('#title').textContent=localDate(h.time[i].slice(0,10),{weekday:'long',day:'numeric',month:'short'})+' · '+time(h.time[i]);
  list.innerHTML=`<p>${symbol(h.weather_code[i],h.is_day[i])} ${description(h.weather_code[i])}</p>
    <dl class="facts">${facts([
      ['Temperatura',decimal(h.temperature_2m[i],' °C')],['Sensação',decimal(h.apparent_temperature[i],' °C')],
      ['Umidade',fmt(h.relative_humidity_2m[i],'%')],['Chance de chuva',fmt(h.precipitation_probability[i],'%')],
      ['Precipitação',decimal(h.precipitation[i],' mm')],['Vento',decimal(h.wind_speed_10m[i],' km/h')],
      ['Índice UV',decimal(h.uv_index[i])]
    ])}</dl>`;
  dialog.showModal();
}
function showDay(i){
  const {daily:d,hourly:h}=weather;
  $('#title').textContent=localDate(d.time[i],{weekday:'long',day:'numeric',month:'long'});
  const rows=h.time.map((stamp,j)=>stamp.startsWith(d.time[i])?`<tr>
    <td>${time(stamp)}</td><td>${symbol(h.weather_code[j],h.is_day[j])} ${fmt(h.temperature_2m[j])}</td>
    <td>${fmt(h.precipitation_probability[j],'%')}</td><td>${decimal(h.precipitation[j])}</td>
    <td>${fmt(h.wind_speed_10m[j],'')}</td><td>${decimal(h.uv_index[j])}</td></tr>`:'').join('');
  list.innerHTML=`<p>${symbol(d.weather_code[i])} ${description(d.weather_code[i])} · ${fmt(d.temperature_2m_min[i])} a ${fmt(d.temperature_2m_max[i])}</p>
    <dl class="facts">${facts([
      ['Nascer do sol',time(d.sunrise[i])],['Pôr do sol',time(d.sunset[i])],
      ['Luz do dia',duration(d.daylight_duration[i])],['Precipitação',decimal(d.precipitation_sum[i],' mm')],
      ['Horas com precipitação',decimal(d.precipitation_hours[i],' h')],['Vento máximo',fmt(d.wind_speed_10m_max[i],' km/h')]
    ])}</dl>
    <div class="scroll" tabindex="0"><table><thead><tr><th>Hora</th><th>Temp.</th><th>Chuva</th><th>mm</th><th>km/h</th><th>UV</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
  dialog.showModal();
}
function render(){
  const {current:c,daily:d,stats:s}=weather;
  $('h1').textContent=label(city);
  $('#date').textContent=localDate(d.time[0],{weekday:'long',day:'numeric',month:'long'})+' · '+time(c.time);
  $('#temp').innerHTML=fmt(c.temperature_2m,'')+'<sup>°C</sup>';
  $('#condition').innerHTML=symbol(c.weather_code,c.is_day)+description(c.weather_code);
  $('#range').textContent='↑ Máx. '+fmt(d.temperature_2m_max[0])+'　 ↓ Mín. '+fmt(d.temperature_2m_min[0]);
  $('#metrics').innerHTML=[
    ['feel','Sensação',fmt(c.apparent_temperature,'°C')],
    ['drop','Umidade',fmt(c.relative_humidity_2m,'%')],
    ['wind','Vento',fmt(c.wind_speed_10m,' km/h')],
    ['rain','Chuva hoje',fmt(d.precipitation_probability_max[0],'%')],
    ['sunset','Pôr do sol',time(d.sunset[0])]
  ].map(([key,name,value])=>`<div>${icon(key)}<span>${name}</span><b>${value}</b></div>`).join('');
  $('#week').innerHTML=d.time.map((date,i)=>`<button class="day">
    <span>${i?localDate(date,{weekday:'short'}).replace(/^./,letter=>letter.toUpperCase()):'Hoje'}</span>
    ${symbol(d.weather_code[i])}<span class="rain">${icon('drop')} ${fmt(d.precipitation_probability_max[i],'%')}</span>
    <strong>${fmt(d.temperature_2m_max[i])}</strong><span>${fmt(d.temperature_2m_min[i])}</span></button>`).join('');
  document.querySelectorAll('.day').forEach((button,i)=>button.onclick=()=>showDay(i));
  const h=weather.hourly;
  const index=h.time.indexOf(c.time.slice(0,13)+':00');
  const direction=['N','NE','L','SE','S','SO','O','NO'][Math.round(c.wind_direction_10m/45)%8];
  $('#details dl').innerHTML=facts([
    ['Nascer do sol',time(d.sunrise[0])],['Luz do dia',duration(d.daylight_duration[0])],
    ['Índice UV nesta hora',decimal(h.uv_index[index])],['UV máximo hoje',decimal(d.uv_index_max[0])],
    ['Visibilidade nesta hora',decimal(h.visibility[index] == null ? null : h.visibility[index]/1000,' km')],
    ['Cobertura de nuvens',fmt(c.cloud_cover,'%')],['Ponto de orvalho',decimal(c.dew_point_2m,' °C')],
    ['Pressão ao nível do mar',fmt(c.pressure_msl,' hPa')],
    ['Direção do vento',Number.isFinite(c.wind_direction_10m)?direction+' · '+fmt(c.wind_direction_10m):'—'],
    ['Rajadas',fmt(c.wind_gusts_10m,' km/h')],['Precipitação atual',decimal(c.precipitation,' mm')],
    ['Total previsto hoje',decimal(d.precipitation_sum[0],' mm')]
  ]);
  chart.scrollLeft=0;
  $('#stats').hidden=!s;
  if(s) $('#stats').innerHTML=`<h2>Resumo da semana</h2><section>${[
    ['Maior máxima',fmt(s.highest_temperature)],['Menor mínima',fmt(s.lowest_temperature)],
    ['Temperatura média',fmt(s.average_temperature)],['Amplitude térmica',fmt(s.thermal_range,'°C')]
  ].map(([key,value])=>`<div><small>${key}</small><b>${value}</b></div>`).join('')}</section>`;
  favorite();
  plot();
  $('#panel').hidden=false;
}

async function api(path,body){
  const result=await fetch(path,body?{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{});
  if(!result.ok) throw Error('Falha na consulta');
  return result.json();
}
const input=$('input'), results=$('#results'), dialog=$('dialog'), list=$('dialog section');
let timer, searchId=0;
function closeSearch(){
  clearTimeout(timer);
  searchId++;
  results.replaceChildren();
}
async function load(item,record=true){
  const id=++requestId;
  closeSearch();
  dialog.close();
  input.value='';
  $('#status').textContent='Consultando '+label(item)+'…';
  try{
    const data=await api(record&&!item.gps?'consult':'forecast',item);
    if(id!==requestId)return;
    weather=data;
    city=item;
    render();
    $('#status').textContent=data.save_failed?'Não foi possível salvar no histórico.':'';
    $('#offline').textContent='';
    extras(item,id);
    if(!item.gps){
      try{
        localStorage.setItem('isobara-city',JSON.stringify(city));
        localStorage.setItem('isobara-snapshot',JSON.stringify({city,weather}));
      }catch{
        $('#offline').textContent='Não foi possível guardar a previsão para uso offline.';
      }
    }
  }catch(error){
    if(id!==requestId)return;
    if(!weather){
      const snapshot=JSON.parse(localStorage.getItem('isobara-snapshot')||'null');
      if(snapshot){
        city=snapshot.city;
        weather=snapshot.weather;
        render();
      }
    }
    if(weather){
      $('#offline').textContent='Previsão anterior de '+label(city)+' · '+weather.current.time.replace('T',' ')+'. Os horários e dias se referem a essa consulta.';
      unavailable();
    }
    $('#status').textContent='Não foi possível atualizar a previsão. ';
    const retry=document.createElement('button');
    retry.textContent='Tentar novamente';
    retry.onclick=()=>load(item,record);
    $('#status').append(retry);
  }
}
function choices(container,items){
  container.replaceChildren();
  items.forEach(item=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label(item);
    button.onclick=()=>load(item);
    container.append(button);
  });
}
function search(delay){
  closeSearch();
  const id=searchId, q=input.value.trim();
  if(q.length<2)return;
  results.textContent='Buscando…';
  timer=setTimeout(async()=>{
    try{
      const items=await api('cities?q='+encodeURIComponent(q));
      if(id!==searchId)return;
      choices(results,items.filter(item=>item.admin1 && item.feature_code?.startsWith('PPL')));
      if(!results.children.length)results.textContent='Sem resultados. Confira o nome e a conexão.';
    }catch{
      if(id===searchId)results.textContent='Falha na busca. Tente novamente.';
    }
  },delay);
}
input.oninput=()=>search(350);
$('form').onsubmit=e=>{e.preventDefault();search(0)};
document.addEventListener('click',e=>{if(!e.target.closest('form'))closeSearch()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSearch()});
$('dialog button').onclick=()=>dialog.close();
$('#saved').onclick=()=>{
  $('#title').textContent='Favoritos';
  choices(list,saved);
  if(!saved.length)list.textContent='Use a estrela ao lado da cidade para salvá-la aqui.';
  dialog.showModal();
};
$('#history').onclick=async()=>{
  $('#title').textContent='Últimas consultas';
  list.textContent='Carregando…';
  dialog.showModal();
  try{
    const records=await api('history');
    if($('#title').textContent!=='Últimas consultas')return;
    list.textContent=records.length?'':'Nenhuma consulta salva.';
    records.forEach(row=>{
      const p=document.createElement('p');
      p.textContent=`${row.city}, ${row.state} · ${row.temperature_c} °C · ${row.condition} · ${row.weather_time.replace('T',' ')}`;
      list.append(p);
    });
  }catch{list.textContent='Não foi possível ler o histórico.'}
};
