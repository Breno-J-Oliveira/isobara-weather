(() => {
  'use strict';
  const open = $('#openMap');
  if (!open) return;

  const assets = new Map();
  function leafletFile(ext, hash) {
    if (assets.has(ext)) return assets.get(ext);
    const ready = new Promise((resolve, reject) => {
      const style = ext === 'css';
      const tag = document.createElement(style ? 'link' : 'script');
      tag.crossOrigin = 'anonymous';
      tag.integrity = 'sha256-' + hash;
      if (style) tag.rel = 'stylesheet';
      tag[style ? 'href' : 'src'] = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.' + ext;
      tag.onload = resolve;
      tag.onerror = () => {
        assets.delete(ext);
        tag.remove();
        reject(new Error('Leaflet indisponível'));
      };
      document.head.append(tag);
    });
    assets.set(ext, ready);
    return ready;
  }

  open.onclick = async () => {
    const place = city || initial;
    $('#title').textContent = 'Mapa meteorológico';
    list.innerHTML = `<div class="row spread"><strong></strong>
      <select aria-label="Variável no mapa">
        <option value="temperature_2m">Temperatura</option>
        <option value="wind_speed_10m">Vento</option>
        <option value="precipitation">Precipitação</option>
      </select></div>
      <div id="map" aria-label="Mapa de condições atuais"></div>
      <small role="status">Carregando mapa…</small>
      <p aria-live="polite">Toque em um ponto para consultar a previsão.</p>`;
    list.querySelector('strong').textContent = label(place);
    const box = $('#map');
    const select = list.querySelector('select');
    const status = list.querySelector('small');
    const detail = list.querySelector('p');
    dialog.showModal();
    const active = () => dialog.open && box.isConnected;
    try {
      await Promise.all([
        leafletFile('js', '20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='),
        leafletFile('css', 'p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=')
      ]);
    } catch {
      if (active()) list.textContent = 'Mapa indisponível. Verifique a conexão e abra o mapa novamente.';
      return;
    }
    if (!active()) return;
    const L = window.L;
    const map = L.map(box, {zoomSnap: 0.1}).setView([place.latitude, place.longitude], 9);
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(box);
    dialog.addEventListener('close', () => {
      resize.disconnect();
      map.remove();
    }, {once:true});
    status.textContent = 'Consultando a região…';
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    const tileWarning = document.createElement('div');
    status.after(tileWarning);
    tiles.on('tileerror', () => {
      tileWarning.textContent = 'O mapa de fundo pode estar incompleto.';
    });

    let selection = 0;
    const pin = L.circleMarker([place.latitude,place.longitude], {
      radius: 8, color: '#bd4900', fillOpacity: 0.7, interactive: false
    });
    async function inspect(position) {
      const id = ++selection;
      const {lat,lng} = position.wrap();
      pin.setLatLng(position).addTo(map);
      detail.textContent = 'Buscando previsão…';
      try {
        const data = await api('forecast', {
          latitude:lat, longitude:lng, name:'Ponto', admin1:'Mapa'
        });
        if (!active() || id !== selection) return;
        const {current:c,daily:d} = data;
        detail.textContent = [
          lat.toFixed(3) + ', ' + lng.toFixed(3),
          decimal(c.temperature_2m,' °C'),
          'Vento ' + decimal(c.wind_speed_10m,' km/h'),
          'Hoje ' + fmt(d.temperature_2m_min[0]) + ' a ' + fmt(d.temperature_2m_max[0]),
          'Chance de chuva ' + fmt(d.precipitation_probability_max[0],'%')
        ].join(' · ');
      } catch {
        if (active() && id === selection) detail.textContent = 'Falha na consulta. Selecione o ponto novamente.';
      }
    }
    map.on('click', event => inspect(event.latlng));

    try {
      const points = await api('region', place);
      if (!active()) return;
      const locations = points.map(p => [p.latitude,p.longitude]);
      map.fitBounds(locations, {padding:[42,32], maxZoom:11});
      const markers = L.layerGroup().addTo(map);
      const units = {temperature_2m:' °C',wind_speed_10m:' km/h',precipitation:' mm'};
      function redraw() {
        markers.clearLayers();
        points.forEach((point,i) => {
          const value = point.current[select.value];
          const text = select.value === 'precipitation' ? decimal(value,' mm') : fmt(value,units[select.value]);
          L.circleMarker(locations[i], {radius:5,color:'#08776c',fillOpacity:1})
            .bindTooltip(text, {permanent:true,direction:'center'})
            .addTo(markers);
        });
      }
      select.onchange = redraw;
      redraw();
      status.textContent = 'Condições atuais em pontos próximos de ' + place.name + ' · Open-Meteo';
    } catch {
      if (active()) {
        select.disabled = true;
        status.textContent = 'Dados regionais indisponíveis. Consulte um ponto no mapa.';
      }
    }
  };
})();
