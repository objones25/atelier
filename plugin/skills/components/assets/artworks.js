/* Invented artworks for demos, drawn in code (a Claude artifact blocks remote images). Demo data, not part of any piece.
   Every <img data-art="name"> gets the drawing as a data: URI, so the pieces see an ordinary image.
   data-crop="x y w h" (in drawing units) shows a detail. Colours are the paintings' own and do not follow the theme. */
(function () {
  const rect = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
  const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');

  const WORKS = {
    // w, h, drawing
    tide: [1200, 900, rect(0, 0, 1200, 900, '#d9d3c4') + rect(0, 430, 1200, 470, '#50656b') + rect(0, 560, 1200, 340, '#2f4248') +
      times(14, (i) => rect(60 + (i % 3) * 90, 450 + i * 30, 1080 - (i % 4) * 190, 2 + (i % 3), '#d9d3c4', 'opacity=".45"')) +
      '<circle cx="850" cy="240" r="92" fill="#c4603c"/>'],
    aperture: [900, 1200, rect(0, 0, 900, 1200, '#1f2326') + '<circle cx="450" cy="470" r="300" fill="#e7e1d3"/>' + rect(270, 520, 470, 480, '#b23a2a') +
      times(5, (i) => `<circle cx="450" cy="470" r="${60 + i * 46}" fill="none" stroke="#1f2326" stroke-width="2"/>`)],
    ladder: [900, 1200, rect(0, 0, 900, 1200, '#e8e2d2') + times(17, (i) => rect(90 + i * 43, 120 + ((i * 7) % 5) * 38, 10 + ((i * 3) % 4) * 6, 960 - ((i * 11) % 7) * 60, i % 6 === 2 ? '#2c4a9a' : '#24221f'))],
    fold: [1200, 900, rect(0, 0, 1200, 900, '#c9b8a0') + '<path d="M0 900 430 120 760 900Z" fill="#6d4a3a"/><path d="M430 120 1200 310 760 900Z" fill="#e9dfcc"/><path d="M430 120 760 900" stroke="#24201c" stroke-width="3" fill="none"/>' +
      rect(930, 90, 130, 130, '#2d5a52')],
    weather: [1200, 1200, rect(0, 0, 1200, 1200, '#dfe3e0') + times(121, (i) => {
      const x = i % 11, y = Math.floor(i / 11);
      return `<circle cx="${100 + x * 100}" cy="${100 + y * 100}" r="${6 + 34 * Math.abs(Math.sin(x * 0.55 + y * 0.35))}" fill="${y > 6 ? '#31485c' : '#5c6b6a'}"/>`;
    })],
    slab: [1200, 900, rect(0, 0, 1200, 900, '#ece7dc') + rect(140, 520, 920, 230, '#2a2a28') + rect(250, 330, 560, 190, '#a4542f') + rect(380, 180, 300, 150, '#c9a43b') + rect(0, 750, 1200, 3, '#2a2a28')],
  };

  // a photograph of a room: wall, floor, and works hung at their true proportions
  const hung = (name, x, y, w) => {
    const [vw, vh, body] = WORKS[name], h = (w * vh) / vw;
    return rect(x + 6, y + 10, w, h, '#000', 'opacity=".14"') + `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${vw} ${vh}">${body}</svg>`;
  };
  const room = (...works) => [1200, 800, rect(0, 0, 1200, 800, '#eceae4') + rect(0, 620, 1200, 180, '#a89a86') +
    times(9, (i) => `<path d="M${600 + (i - 4) * 150} 620 ${600 + (i - 4) * 330} 800" stroke="#8d806d" stroke-width="2"/>`) +
    rect(0, 612, 1200, 8, '#d8d5cc') + works.join('')];
  Object.assign(WORKS, {
    'room-one': room(hung('tide', 150, 190, 420), hung('aperture', 720, 150, 250)),
    'room-two': room(hung('ladder', 180, 160, 230), hung('ladder', 485, 160, 230), hung('slab', 790, 230, 300)),
    'room-three': room(hung('weather', 390, 90, 440), rect(150, 590, 220, 26, '#3a332c') + rect(170, 616, 12, 60, '#3a332c') + rect(338, 616, 12, 60, '#3a332c')),
    'room-four': room(hung('fold', 90, 230, 330), hung('tide', 450, 230, 330), hung('slab', 810, 230, 300)),
    'room-five': room(hung('aperture', 455, 110, 320)),
  });

  for (const img of document.querySelectorAll('img[data-art]')) {
    const work = WORKS[img.dataset.art];
    if (!work) throw new TypeError(`artworks: no drawing named "${img.dataset.art}"`);
    const [w, h, body] = work, box = img.dataset.crop || `0 0 ${w} ${h}`, [, , bw, bh] = box.split(' ');
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${bw}" height="${bh}" viewBox="${box}">${body}</svg>`)}`;
  }
})();
