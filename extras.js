'use strict';

const bulletin=$('#bulletin'), air=$('#air section');
function notices(data){
  bulletin.replaceChildren();
  bulletin.classList.toggle('warning',Boolean(data?.items.length));
  const details=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent='INMET · '+(!data?'Avisos indisponíveis':data.items.length?
    [...new Set(data.items.map(a=>a.title+' — '+a.severity))].join(' · '):
    data.partial?'Consulta incompleta':'Nenhum aviso encontrado para este ponto');
  details.append(summary);
  details.open=!data||data.partial||data.items.length>0;
  for(const a of data?.items||[]){
    const p=document.createElement('p');
    p.textContent=a.title+' · '+a.severity+' · '+a.start+' até '+a.end+' (Brasília)';
    details.append(p);
  }
  if(data?.partial)details.append('Alguns avisos não puderam ser verificados. ');
  const link=document.createElement('a');
  link.href='https://alertas2.inmet.gov.br/';
  link.textContent='Ver avisos oficiais do INMET';
  link.target='_blank';
  link.rel='noopener';
  details.append(link);
  bulletin.append(details);
}
function unavailable(){
  notices(null);
  air.textContent='Qualidade do ar indisponível.';
}
async function extras(item,id){
  bulletin.classList.remove('warning');
  bulletin.textContent='Consultando avisos do INMET…';
  air.textContent='Consultando qualidade do ar…';
  api('alerts',item).then(data=>{
    if(id===requestId)notices(data);
  }).catch(()=>{if(id===requestId)notices(null)});
  try{
    const {current:c}=await api('air',item);
    if(id!==requestId)return;
    air.innerHTML=`<small>Índice europeu · Quanto menor, melhor · ${time(c.time)}</small>
      <dl class="facts">${facts([['Índice europeu',fmt(c.european_aqi,'')],
        ['Partículas PM2,5',decimal(c.pm2_5)],['Partículas PM10',decimal(c.pm10)],
        ['Ozônio (O₃)',decimal(c.ozone)],['Dióxido de nitrogênio',decimal(c.nitrogen_dioxide)]])}</dl>`;
  }catch{
    if(id===requestId)air.textContent='Qualidade do ar indisponível.';
  }
}

function modal(title,html){
  $('#title').textContent=title;
  list.innerHTML=html;
  dialog.showModal();
}
$('#gps').onclick=()=>{
  modal('Usar minha localização',`<p>O navegador vai pedir sua permissão. A posição aproximada será enviada à Open-Meteo para consultar o clima. Ela só será salva se você adicionar o ponto aos favoritos.</p><button>Usar localização agora</button>`);
  const action=$('dialog section button');
  action.onclick=()=>{
    action.disabled=true;
    action.textContent='Localizando…';
    const fail=()=>action.textContent='Localização indisponível. Confira a permissão ou busque uma cidade.';
    if(!navigator.geolocation)return fail();
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(!dialog.open||!action.isConnected)return;
      load({name:'Minha localização',admin1:'GPS',gps:true,
        latitude:+coords.latitude.toFixed(2),longitude:+coords.longitude.toFixed(2)},false);
    },fail,{timeout:12000,maximumAge:60000});
  };
};

$('#compare').onclick=()=>{
  if(!city)return;
  const primary=city, first=weather;
  modal('Comparar cidades',`<p></p><input type="search" placeholder="Buscar outra cidade" aria-label="Outra cidade">
    <div id="options"></div><div id="comparison" aria-live="polite"></div>`);
  $('dialog p').textContent=label(primary);
  const field=$('dialog input'), options=$('#options'), output=$('#comparison');
  let version=0, delay;
  async function compare(other){
    const key=++version;
    clearTimeout(delay);
    options.replaceChildren();
    field.value=label(other);
    output.textContent='Consultando…';
    try{
      const second=await api('forecast',other);
      if(version!==key)return;
      const values=data=>{
        const {daily:d,current:c}=data;
        return [time(c.time),fmt(c.temperature_2m),fmt(c.apparent_temperature),fmt(c.relative_humidity_2m,'%'),
          fmt(c.wind_speed_10m,' km/h'),...d.time.map((_,i)=>fmt(d.temperature_2m_min[i])+' / '+fmt(d.temperature_2m_max[i])+' · '+fmt(d.precipitation_probability_max[i],'%'))];
      };
      const a=values(first), b=values(second);
      const byDay=new Map(second.daily.time.map((date,i)=>[date,b[i+5]]));
      const aligned=b.slice(0,5).concat(first.daily.time.map(date=>byDay.get(date)||'—'));
      const titles=['Hora local','Temperatura','Sensação','Umidade','Vento',...first.daily.time.map(day=>localDate(day,{day:'numeric',month:'short'}))];
      output.innerHTML=`<p>Mínima / máxima · Chance de chuva</p><div class="scroll"><table>
        <thead><tr><th>Indicador</th><th></th><th></th></tr></thead><tbody>
        ${titles.map((t,i)=>`<tr><td>${t}</td><td>${a[i]}</td><td>${aligned[i]}</td></tr>`).join('')}
        </tbody></table></div>`;
      const heads=output.querySelectorAll('th');
      heads[1].textContent=primary.name;
      heads[2].textContent=other.name;
    }catch{if(version===key)output.textContent='Falha ao comparar. Tente outra vez.'}
  }
  function show(items){
    options.replaceChildren();
    for(const item of items.filter(i=>!same(i))){
      const button=document.createElement('button');
      button.textContent=label(item);
      button.onclick=()=>compare(item);
      options.append(button);
    }
  }
  field.oninput=()=>{
    const key=++version,q=field.value.trim();
    clearTimeout(delay);
    output.replaceChildren();
    if(q.length<2)return show(saved);
    options.textContent='Buscando…';
    delay=setTimeout(async()=>{
      try{
        const items=await api('cities?q='+encodeURIComponent(q));
        if(key!==version)return;
        show(items.filter(item=>item.admin1&&item.feature_code?.startsWith('PPL')));
        if(!options.children.length)options.textContent='Nenhuma outra cidade encontrada.';
      }catch{if(key===version)options.textContent='Busca indisponível.'}
    },350);
  };
  show(saved);
  field.focus();
};

$('#climate').onclick=async()=>{
  if(!city)return;
  modal('Últimos 30 dias',`<p></p><div id="pastData">Consultando…</div>`);
  $('dialog p').textContent=label(city)+' · Estimativas de modelos da Open-Meteo';
  const container=$('#pastData');
  try{
    const {daily:d}=await api('past',city);
    if(!container.isConnected)return;
    const days=d.time.slice(0,-1);
    const high=d.temperature_2m_max.slice(0,-1), low=d.temperature_2m_min.slice(0,-1);
    const rain=d.precipitation_sum.slice(0,-1);
    const date=i=>localDate(days[i],{day:'2-digit',month:'short'});
    container.innerHTML=`<div class="row"><button>Temperatura</button><button>Chuva</button></div>
      <div id="past"></div><div class="row spread"><small>${date(0)}</small><small>${date(days.length-1)}</small></div>
      <div id="pastDate" aria-live="polite"></div><small>Selecione uma barra para consultar o dia.</small>`;
    const controls=container.querySelectorAll('button'), graph=$('#past');
    function draw(water){
      graph.replaceChildren();
      const min=water?0:Math.min(...low.filter(Number.isFinite));
      const max=Math.max(...(water?rain:high).filter(Number.isFinite));
      controls.forEach((el,i)=>el.setAttribute('aria-pressed',Boolean(i)===water));
      days.forEach((day,i)=>{
        const button=document.createElement('button');
        const name=date(i)+' · Mín. '+decimal(low[i],' °C')+' · Máx. '+decimal(high[i],' °C')+' · Chuva '+decimal(rain[i],' mm');
        button.title=name;
        button.setAttribute('aria-label',name);
        const top=water?rain[i]:high[i], bottom=water?0:low[i];
        if(Number.isFinite(top)&&Number.isFinite(bottom)){
          const bar=document.createElement('i');
          const scale=96/Math.max(max-min,1);
          bar.style.bottom=(bottom-min)*scale+'%';
          bar.style.height=Math.max(1,(top-bottom)*scale)+'%';
          if(water)bar.className='water';
          button.append(bar);
        }
        button.onclick=()=>{
          for(const el of graph.children)el.setAttribute('aria-pressed',el===button);
          $('#pastDate').textContent=name;
        };
        graph.append(button);
      });
      graph.lastElementChild.click();
    }
    controls[0].onclick=()=>draw(false);
    controls[1].onclick=()=>draw(true);
    draw(false);
  }catch{container.textContent='Histórico meteorológico indisponível. Tente novamente.'}
};

load(JSON.parse(localStorage.getItem('isobara-city')||'null')||initial,false);
