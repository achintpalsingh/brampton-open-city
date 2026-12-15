/* Geographic state and vehicle physics are independent of the map renderer. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.L) { $('map-error').hidden = false; return; }
  const HOME = [43.68545, -79.76063];
  const BOUNDS = L.latLngBounds([43.60, -79.90], [43.84, -79.60]);
  const PLACES = [
    { name: 'Garden Square', area: 'DOWNTOWN', location: [43.6865, -79.7606] },
    { name: 'Gage Park', area: 'MAIN ST SOUTH', location: [43.6826, -79.7588] },
    { name: 'Chinguacousy Park', area: 'BRAMALEA', location: [43.7313, -79.7222] },
    { name: 'Professor’s Lake', area: 'NORTH BRAMPTON', location: [43.7552, -79.7316] },
    { name: 'Heart Lake', area: 'CONSERVATION AREA', location: [43.7525, -79.7928] },
  ];
  const map = L.map('map', { zoomControl: false, keyboard: false, minZoom: 11, maxZoom: 20, maxBounds: BOUNDS.pad(.15), maxBoundsViscosity: .8 }).setView(HOME, 18);
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 19, maxZoom: 20, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics & GIS User Community' });
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxNativeZoom: 19, maxZoom: 20, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' });
  let layer = satellite, loaded = false, errors = 0;
  [satellite, streets].forEach(tiles => {
    tiles.on('tileload', () => { if (layer !== tiles) return; loaded = true; errors = 0; $('map-status').textContent = `${layer === satellite ? 'SATELLITE IMAGERY' : 'OPENSTREETMAP'} / ONLINE`; });
    tiles.on('tileerror', () => { if (layer === tiles && ++errors >= 3) $('map-status').textContent = 'Imagery unavailable here. Try the other map layer.'; });
  });
  satellite.addTo(map);
  setTimeout(() => { if (!loaded) $('map-status').textContent = 'Check your connection or try Streets.'; }, 12000);
  const keys = new Set(), discovered = new Set();
  const car = { lat: HOME[0], lng: HOME[1], heading: 0, speed: 0, distance: 0 };
  let follow = true, target = null, beacon = null, guide = null, lastTime = 0, lastHud = 0, toastTimer, lastSave = 0;
  try {
    const saved = JSON.parse(localStorage.getItem('brampton-drive-v1'));
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng) && BOUNDS.contains([saved.lat, saved.lng])) {
      car.lat = saved.lat; car.lng = saved.lng; car.heading = Number.isFinite(saved.heading) ? saved.heading : 0;
      car.distance = Number.isFinite(saved.distance) ? Math.max(0, saved.distance) : 0;
      (Array.isArray(saved.discovered) ? saved.discovered : []).filter(i => Number.isInteger(i) && i >= 0 && i < PLACES.length).forEach(i => discovered.add(i));
      map.setView([car.lat, car.lng], 18);
    }
  } catch { /* Local storage is optional. */ }
  const vehicle = L.marker([car.lat, car.lng], { zIndexOffset: 1000, interactive: false, icon: L.divIcon({ className: 'vehicle-icon', html: '<div class="vehicle-ring"></div><div class="vehicle" id="vehicle-body"></div>', iconSize: [44, 44], iconAnchor: [22, 22] }) }).addTo(map);
  const landmarkMarkers = PLACES.map((place, i) => {
    const button = document.createElement('button'); button.className = 'destination';
    button.innerHTML = `<span class="number">0${i + 1}</span><span><strong>${place.name}</strong><small>${place.area}</small></span><span class="arrow">↗</span>`;
    button.onclick = () => setTarget(place.location, place.name, i); $('destinations').append(button);
    return L.marker(place.location, { icon: landmarkIcon(place.name, false) }).addTo(map).on('click', () => setTarget(place.location, place.name, i));
  });
  function landmarkIcon(name, selected) { return L.divIcon({ className: 'landmark-icon', html: `<span class="landmark-label ${selected ? 'selected' : ''}"><i></i>${name}</span>`, iconSize: [160, 20], iconAnchor: [5, 10] }); }
  function toast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3500); }
  function setTarget(location, name, index = -1) {
    clearTarget(); target = { location: L.latLng(location), name, index };
    $('target-name').textContent = name; $('destination-hud').hidden = false;
    $('mission').textContent = `Reach ${name}. Dashed line = direction, not a road route.`;
    if (index >= 0) landmarkMarkers[index].setIcon(landmarkIcon(name, true));
    else beacon = L.circleMarker(location, { radius: 9, color: '#d1f878', fillOpacity: .45 }).addTo(map);
    guide = L.polyline([[car.lat, car.lng], location], { color: '#d1f878', weight: 2, opacity: .7, dashArray: '5 9', interactive: false }).addTo(map);
    refreshDestinations(); updateHud(); toast(`Beacon: ${name}. Drive within 65 m to arrive.`);
  }
  function clearTarget() {
    if (target?.index >= 0) landmarkMarkers[target.index].setIcon(landmarkIcon(target.name, false));
    if (beacon) map.removeLayer(beacon); if (guide) map.removeLayer(guide);
    target = beacon = guide = null; $('destination-hud').hidden = true;
    $('mission').textContent = 'Choose a landmark and drive to its beacon.'; refreshDestinations();
  }
  function refreshDestinations() {
    document.querySelectorAll('.destination').forEach((button, i) => {
      button.classList.toggle('selected', target?.index === i); button.classList.toggle('discovered', discovered.has(i));
      button.querySelector('.number').textContent = discovered.has(i) ? '✓' : `0${i + 1}`;
      button.setAttribute('aria-pressed', String(target?.index === i));
    });
    $('visited').textContent = `${discovered.size} / ${PLACES.length}`; $('progress').style.width = `${discovered.size / PLACES.length * 100}%`;
  }
  function setFollow(value) { follow = value; $('follow').classList.toggle('active', value); $('follow').setAttribute('aria-pressed', String(value)); if (value) map.panTo([car.lat, car.lng], { animate: false }); }
  map.on('dragstart', () => setFollow(false)); map.on('click', event => setTarget(event.latlng, 'Custom waypoint'));
  $('follow').onclick = () => setFollow(!follow);
  $('overview').onclick = () => { setFollow(false); map.fitBounds(BOUNDS, { padding: [30, 30] }); toast('Brampton overview. Press F to return to your car.'); };
  $('zoom-in').onclick = () => map.zoomIn(); $('zoom-out').onclick = () => map.zoomOut();
  function changeLayer(next) {
    if (next === layer) return; map.removeLayer(layer); layer = next; errors = 0; loaded = false; next.addTo(map);
    ['satellite', 'streets'].forEach(id => { const active = next === (id === 'satellite' ? satellite : streets); $(id).classList.toggle('active', active); $(id).setAttribute('aria-pressed', String(active)); });
    $('map-status').textContent = 'Loading map tiles…';
  }
  $('satellite').onclick = () => changeLayer(satellite); $('streets').onclick = () => changeLayer(streets); $('clear-target').onclick = clearTarget;
  $('reset').onclick = () => { car.lat = HOME[0]; car.lng = HOME[1]; car.speed = car.heading = 0; keys.clear(); setFollow(true); map.setZoom(18); toast('Back in downtown Brampton.'); updateHud(); save(); };
  $('help').onclick = () => toast('W / ↑ accelerate · S / ↓ reverse · A D / ← → steer · Space brake · Shift boost · F follow · Drag to explore.');
  const controls = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'];
  window.addEventListener('keydown', event => {
    if (event.target.closest('input, textarea, select') || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase(); if (key === ' ' && event.target.closest('button, a')) return;
    if (controls.includes(key)) { event.preventDefault(); keys.add(key); }
    if (key === 'f' && !event.repeat) setFollow(!follow);
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase())); window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { keys.clear(); car.speed = 0; lastTime = 0; save(); });
  document.querySelectorAll('[data-key]').forEach(button => {
    button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); keys.add(button.dataset.key); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, () => keys.delete(button.dataset.key)));
  });
  function update(dt) {
    const forward = keys.has('w') || keys.has('arrowup'), reverse = keys.has('s') || keys.has('arrowdown');
    if (forward) car.speed += 9 * dt; if (reverse) car.speed -= 7 * dt;
    const drag = keys.has(' ') ? 24 : forward || reverse ? .5 : 3;
    car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed) - drag * dt);
    car.speed = Math.max(-9, Math.min(keys.has('shift') ? 42 : 26, car.speed));
    const steer = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    car.heading += steer * Math.min(1, Math.abs(car.speed) / 5) * Math.sign(car.speed) * 1.65 * dt;
    const step = car.speed * dt, lat = car.lat + Math.cos(car.heading) * step / 111320;
    const lng = car.lng + Math.sin(car.heading) * step / (111320 * Math.cos(car.lat * Math.PI / 180));
    if (BOUNDS.contains([lat, lng])) { car.lat = lat; car.lng = lng; car.distance += Math.abs(step); }
    else { car.speed = 0; toast('Edge of this Brampton sandbox. Turn back to explore.'); }
    vehicle.setLatLng([car.lat, car.lng]); $('vehicle-body').style.transform = `rotate(${car.heading}rad)`;
    if (follow && Math.abs(car.speed) > .01) map.panTo([car.lat, car.lng], { animate: false });
    if (target) {
      guide.setLatLngs([[car.lat, car.lng], target.location]);
      if (map.distance([car.lat, car.lng], target.location) < 65) {
        const name = target.name; if (target.index >= 0) discovered.add(target.index);
        clearTarget(); save(); toast(`Arrived at ${name}${discovered.size === PLACES.length ? ' — all landmarks discovered!' : '!'}`);
      }
    }
  }
  function updateHud() {
    $('speed').textContent = Math.round(Math.abs(car.speed) * 3.6); $('gear').textContent = Math.abs(car.speed) < .1 ? 'N' : car.speed < 0 ? 'R' : 'D';
    $('driving-state').textContent = keys.has(' ') ? 'BRAKING' : Math.abs(car.speed) < .1 ? 'READY TO ROAM' : keys.has('shift') ? 'BOOST' : 'CRUISING';
    $('distance').innerHTML = `${(car.distance / 1000).toFixed(2)} <span>km</span>`;
    $('coordinates').textContent = `${car.lat.toFixed(5)}° N, ${Math.abs(car.lng).toFixed(5)}° W`;
    $('district').textContent = car.lat > 43.74 ? 'NORTH BRAMPTON' : car.lng > -79.74 ? 'BRAMALEA' : car.lng < -79.80 ? 'WEST BRAMPTON' : 'DOWNTOWN BRAMPTON';
    if (target) { const metres = map.distance([car.lat, car.lng], target.location); $('target-distance').textContent = metres > 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`; }
  }
  function save() { try { localStorage.setItem('brampton-drive-v1', JSON.stringify({ ...car, discovered: [...discovered] })); } catch { /* Optional persistence. */ } }
  window.addEventListener('pagehide', save);
  function frame(time) {
    const dt = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0; lastTime = time; update(dt);
    if (time - lastHud > 100) { updateHud(); lastHud = time; } if (time - lastSave > 5000) { save(); lastSave = time; }
    requestAnimationFrame(frame);
  }
  function clock() { $('clock').textContent = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit' }).format(new Date()).toUpperCase(); }
  clock(); setInterval(clock, 30000); refreshDestinations(); updateHud(); new ResizeObserver(() => map.invalidateSize()).observe($('map')); requestAnimationFrame(frame);
})();
