// The same surveyed lots as the 3D town. A north-up plan keeps the streets
// legible even while the driver is linking the first set of shaders.
const terrain = {water:'#518285', rock:'#a89779', forest:'#818359', field:'#cba761', hill:'#b39d72'};
const civic = new Set(['forum','temple','curia','basilica','comitium']);
const unit = 18, radius = 10, half = radius * unit;

function survey(map) {
  const sheet = document.createElement('canvas');
  sheet.width = map.width * unit;
  sheet.height = map.height * unit;
  const g = sheet.getContext('2d');
  for (const tile of map.tiles) {
    const x = tile.x * unit, y = tile.y * unit;
    g.fillStyle = terrain[tile.terrain] || '#d4bb89';
    g.fillRect(x,y,unit,unit);
    g.strokeStyle = '#6f58261f';
    g.strokeRect(x+.5,y+.5,unit,unit);
    const type = tile.building?.type;
    if (tile.road || type === 'road' || type === 'bridge') {
      g.fillStyle = '#ffe4ae'; g.fillRect(x,y,unit,unit);
    } else if (type) {
      g.fillStyle = '#674427'; g.fillRect(x+2,y+2,15,15);
      g.fillStyle = civic.has(type) ? '#f8db94' : '#aa5637'; g.fillRect(x+3,y+3,12,11);
      g.fillStyle = '#743d26'; g.fillRect(x+5,y+5,8,7);
      g.fillStyle = '#e2bc84'; g.fillRect(x+6,y+6,6,5);
    }
  }
  return sheet;
}

export function openingVista(renderer, world, painting, inspect) {
  const image = document.createElement('div'), background = new Image();
  image.id = 'opening-vista'; background.src = painting; background.alt = '';
  image.append(background);
  const plan = document.createElement('canvas'), label = document.createElement('span');
  plan.width = plan.height = 2*half;
  plan.setAttribute('aria-hidden','true');
  const chart = document.createElement('div');
  chart.append(plan, label);
  const frames = renderer.frames;
  renderer.canvas.after(image);
  renderer.canvas.setAttribute('aria-busy','true');
  let sheet, key, center, version;
  const {map} = world;
  plan.onclick = event => {
    if (!center || renderer.walk) return;
    const r = plan.getBoundingClientRect();
    const x = Math.floor(center.x + ((event.clientX - r.left)/r.width - .5)*2*radius);
    const y = Math.floor(center.z + ((event.clientY - r.top)/r.height - .5)*2*radius);
    if (x>=0 && y>=0 && x<map.width && y<map.height) inspect(y*map.width+x);
  };
  function update() {
    if (renderer.world !== world || renderer.canvas.hidden) return;
    const at = renderer.walkInfo();
    const view = renderer.getViewContext();
    const {x,z} = center = view.center;
    const next = [x,z,at?.heading,renderer.rebuilds].join('/');
    if (key === next) return;
    key = next;
    if (!sheet || version !== renderer.rebuilds) {
      version = renderer.rebuilds;
      sheet = survey(map);
      if (!chart.isConnected) image.append(chart);
    }
    const g = plan.getContext('2d');
    g.fillStyle = '#877551'; g.fillRect(0,0,2*half,2*half);
    g.drawImage(sheet,half-x*unit,half-z*unit);
    g.save();
    g.translate(half,half);
    g.fillStyle = '#352618'; g.strokeStyle = '#ffe6ad'; g.lineWidth = 3;
    g.beginPath(); g.arc(0,0,17,0,2*Math.PI); g.fill(); g.stroke();
    if (at) {
      g.rotate(Math.PI-at.heading);
      g.fillStyle = '#ffd982';
      g.beginPath(); g.moveTo(0,-14); g.lineTo(9,10); g.lineTo(0,5); g.lineTo(-9,10); g.fill();
    } else {
      g.beginPath(); g.arc(0,0,4,0,2*Math.PI); g.stroke();
    }
    g.restore();
    const text = at ? 'On foot · ' + at.place : 'Choose a parcel while the town comes into view';
    if (label.textContent !== text) label.textContent = text;
  }
  return {image, frames, update};
}
