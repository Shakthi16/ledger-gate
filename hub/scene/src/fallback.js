// One simple 2D fallback: a top-down grid of eight labeled beds.
// Used only when WebGL is unavailable or the context is lost. No crops, flags, channel or gate.
export function makeMap(host, layout) {
  const cells = layout.beds.map((bed, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = 20 + col * 140;
    const y = 20 + row * 170;
    return `
      <g class="bed" id="m-${bed.id}" data-state="healthy">
        <rect x="${x}" y="${y}" width="120" height="140" rx="8"/>
        <text x="${x + 60}" y="${y + 78}">Bed ${bed.id}</text>
      </g>`;
  }).join('');

  host.innerHTML = `<svg viewBox="0 0 600 380" role="img" aria-label="Farm map: eight labeled beds">
    <style>
      .bed rect { fill: #e8dfc8; stroke: #b9ad93; stroke-width: 2; }
      .bed text { fill: #12211C; font: 18px sans-serif; text-anchor: middle; }
      .bed[data-state="blocked"] rect { fill: #e6c9a8; stroke: #b88a00; stroke-width: 4; }
      .bed[data-state="asking"] rect { fill: #d9e2ef; stroke: #2f6fb3; stroke-width: 4; }
    </style>
    ${cells}
  </svg>`;

  const $ = (id) => host.querySelector('#' + id);
  return {
    bed(id, state) {
      const group = $('m-' + id);
      if (!group) return;
      group.dataset.state = state;
    },
    water() {},
    flag() {}
  };
}
