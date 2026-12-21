// Animated SVG pictograms shared by the map and the posters
(() => {
  const fw = (x, y, delay, col) => `<circle class="fw" cx="${x}" cy="${y}" r="7" fill="none" stroke="${col}" stroke-width="2.4" stroke-dasharray="1.6 3.2" style="animation-delay:${delay}s"/>`;
  const bird = (path, dur, begin) => `<g><path class="flap" d="M-3.2 0 Q-1.6 -2.6 0 0 Q1.6 -2.6 3.2 0" fill="none" stroke="#2b2b3a" stroke-width="1.4" stroke-linecap="round"/><animateMotion path="${path}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></g>`;
  const ICONS = {
    castle: `<g class="ic">
      ${fw(-11, -15, 0, '#ff5da2')}${fw(12, -13, .8, '#ffd23f')}${fw(1, -22, 1.6, '#4dd2ff')}
      <path d="M-11 9V-1l3.5-6 3.5 6v-5l4-8 4 8v5l3.5-6 3.5 6V9Z" fill="#fff" stroke="#b83280" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-2 9V3a2 2 0 0 1 4 0v6" fill="#b83280"/></g>`,
    coaster: `<g class="ic">
      <path d="M-15 9C-14 -11 -5 -11 -3 3S5 -15 15 9" fill="none" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-15 9H15" stroke="#7a5230" stroke-width="2"/>
      <circle r="3.2" fill="#ffd23f" stroke="#7a2a12" stroke-width="1.2"><animateMotion dur="3.2s" repeatCount="indefinite" path="M-15 9C-14 -11 -5 -11 -3 3S5 -15 15 9"/></circle></g>`,
    bigA: `<g class="ic"><ellipse class="halo" cx="0" cy="-11" rx="9" ry="3" fill="none" stroke="#f5b700" stroke-width="2.4"/><path d="M-9 12 0 -9 9 12M-5 5h10" fill="none" stroke="#c4242b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12 12H12" stroke="#5a6b3a" stroke-width="2.2"/></g>`,
    stadium: `<g class="ic">
      <ellipse class="halo" cx="0" cy="-12" rx="8" ry="2.6" fill="none" stroke="#f5b700" stroke-width="2.2"/>
      <ellipse cx="0" cy="3" rx="13" ry="8.5" fill="#fff" stroke="#c4242b" stroke-width="2"/>
      <ellipse cx="0" cy="3" rx="7" ry="4.2" fill="#5dbb63"/>
      <path d="M0 -.5 3 3 0 6.5 -3 3Z" fill="#f2d7a5"/></g>`,
    balloon: `<g class="ic bob">
      <path d="M0 8V13" stroke="#444" stroke-width="1.2"/><rect x="-3" y="11" width="6" height="4" rx="1" fill="#8a5a2b"/>
      <path d="M0 9 -7.5 -3A9 9 0 1 1 7.5 -3Z" fill="#ff8a1f" stroke="#a84300" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-3 -12Q-6 -3 0 9M3 -12Q6 -3 0 9" fill="none" stroke="#ffd9a8" stroke-width="1.3"/></g>`,
    pier: `<g class="ic">
      <circle class="ripple" cx="9" cy="3" r="4" fill="none" stroke="#2a9df4" stroke-width="1.6"/>
      <circle class="ripple r2" cx="9" cy="3" r="4" fill="none" stroke="#2a9df4" stroke-width="1.6"/>
      <path d="M-15 11 9 -3" stroke="#8a5a2b" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-12 14v-5M-5 10v-5M2 6V1M8 2V-3" stroke="#5c3b1a" stroke-width="1.6"/>
      <path class="surfer" d="M-14 -4q2 -3 4 0" fill="none" stroke="#2a9df4" stroke-width="1.6" stroke-linecap="round"/></g>`,
    sailboat: `<g class="ic sail">
      <path d="M-11 5H11L7 11H-7Z" fill="#fff" stroke="#1d6fa5" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M0 -13V4L-9 4Z" fill="#fff" stroke="#1d6fa5" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M2 -9V4l7 0Z" fill="#ffb347" stroke="#1d6fa5" stroke-width="1.6" stroke-linejoin="round"/></g>`,
    mission: `<g class="ic">
      ${bird('M-18 -4C-8 -22 6 0 20 -18', 4.5, 0)}${bird('M-18 4C-6 -14 8 6 20 -8', 4.5, 1.7)}
      <path d="M-13 11V0h26v11Z" fill="#fff4e0" stroke="#a65a2a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-9 11V6a2.5 2.5 0 0 1 5 0v5M-2.5 11V6a2.5 2.5 0 0 1 5 0v5M4 11V6a2.5 2.5 0 0 1 5 0v5" fill="#a65a2a"/>
      <path d="M-4 0v-9a4 4 0 0 1 8 0V0Z" fill="#fff4e0" stroke="#a65a2a" stroke-width="1.6"/>
      <circle cx="0" cy="-8" r="1.6" fill="#f5b700"/></g>`,
  };
  Object.assign(ICONS, {
    book: `<g class="ic"><path d="M-12 -7Q-6 -10 0 -6Q6 -10 12 -7V9Q6 6 0 10Q-6 6 -12 9Z" fill="#fff7e6" stroke="#8b5e34" stroke-width="1.7" stroke-linejoin="round"/><path d="M0 -6V10" stroke="#8b5e34" stroke-width="1.6"/><path d="M-8 -3Q-5 -4 -3 -2.5M-8 1Q-5 0 -3 1.5M3 -2.5Q5 -4 8 -3M3 1.5Q5 0 8 1" fill="none" stroke="#c9a672" stroke-width="1.2" stroke-linecap="round"/></g>`,
    bag: `<g class="ic"><path d="M-8 -3h16l-1.5 13h-13z" fill="#a855f7" stroke="#5b21b6" stroke-width="1.6" stroke-linejoin="round"/><path d="M-4 -3v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#5b21b6" stroke-width="1.6"/></g>`,
    fork: `<g class="ic" fill="none" stroke="#c2410c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M-7 -10v7a3 3 0 0 0 6 0v-7M-4 -10v20"/><path d="M6 10V-10c-4 2-4 9 0 11"/></g>`,
    palm: `<g class="ic"><g class="sway"><path d="M0 12C1 4 1 -2 0 -7" fill="none" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/><path d="M0 -7Q-8 -12 -12 -5M0 -7Q-4 -15 -10 -12M0 -7Q4 -15 10 -12M0 -7Q8 -12 12 -5" fill="none" stroke="#2e9d6a" stroke-width="2.6" stroke-linecap="round"/></g></g>`,
    tree: `<g class="ic"><path d="M0 12V2" stroke="#7a5230" stroke-width="3"/><circle cx="0" cy="-3" r="9" fill="#34a853" stroke="#1e6b34" stroke-width="1.6"/><circle cx="-3" cy="-5" r="2.5" fill="#6fcf83"/></g>`,
    umbrella: `<g class="ic"><path d="M-12 0a12 12 0 0 1 24 0Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.5" stroke-linejoin="round"/><path d="M-4 0a4 11 0 0 1 8 0" fill="#fff" opacity=".85"/><path d="M0 0V12" stroke="#5c3b1a" stroke-width="2"/><path d="M-9 12q4 -3 9 0t9 0" fill="none" stroke="#2a9df4" stroke-width="1.6"/></g>`,
    cap: `<g class="ic"><path d="M0 -9 13 -3 0 3-13-3Z" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1.4" stroke-linejoin="round"/><path d="M-7 0v6c3 3 11 3 14 0V0" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.4"/><path d="M12 -2v8" stroke="#f5b700" stroke-width="1.6"/></g>`,
    puck: `<g class="ic"><path d="M-11 -10 4 8h7" fill="none" stroke="#7a5230" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse class="puck" cx="-5" cy="8" rx="5" ry="2.6" fill="#222"/><path d="M-10 6v3c0 2 10 2 10 0V6" fill="#222"/></g>`,
    ferris: `<g class="ic"><path d="M-8 12 0 0 8 12" fill="none" stroke="#555" stroke-width="1.8"/><g class="spin"><circle r="10" fill="none" stroke="#e0457b" stroke-width="1.8"/><path d="M-10 0h20M0 -10v20M-7 -7l14 14M7 -7-7 7" stroke="#e0457b" stroke-width="1"/><circle cx="10" r="2" fill="#ffd23f"/><circle cx="-10" r="2" fill="#4dd2ff"/><circle cy="10" r="2" fill="#7cdb6a"/><circle cy="-10" r="2" fill="#ff8a1f"/><circle cx="7" cy="7" r="2" fill="#ffd23f"/><circle cx="-7" cy="-7" r="2" fill="#ffd23f"/><circle cx="-7" cy="7" r="2" fill="#4dd2ff"/><circle cx="7" cy="-7" r="2" fill="#7cdb6a"/></g></g>`,
    carousel: `<g class="ic"><path d="M-12 -2 0 -11 12 -2Z" fill="#e0457b" stroke="#9d174d" stroke-width="1.4" stroke-linejoin="round"/><path d="M-12 -2q3 4 6 0t6 0 6 0 6 0" fill="#fff" stroke="#9d174d" stroke-width="1.2"/><g class="carbob"><path d="M-7 2v9M0 2v9M7 2v9" stroke="#f5b700" stroke-width="1.8"/></g><path d="M-12 12H12" stroke="#7a5230" stroke-width="2.2"/></g>`,
    ball: `<g class="ic"><circle r="10" fill="#fff" stroke="#222" stroke-width="1.6"/><path d="M0 -4 4 -1 2.5 4h-5L-4 -1Z" fill="#222"/><path d="M0 -4v-6M4 -1l6-2M2.5 4l4 6M-2.5 4l-4 6M-4 -1l-6-2" stroke="#222" stroke-width="1.3"/></g>`,
    museum: `<g class="ic"><path d="M-12 -3 0 -11 12 -3Z" fill="#fff" stroke="#6b4a2a" stroke-width="1.5" stroke-linejoin="round"/><path d="M-8 -1v10M-3 -1v10M3 -1v10M8 -1v10" stroke="#6b4a2a" stroke-width="2.4"/><path d="M-12 11H12" stroke="#6b4a2a" stroke-width="2.4"/></g>`,
    stage: `<g class="ic"><path d="M-11 -9H11V8H-11Z" fill="#7f1d1d" stroke="#450a0a" stroke-width="1.4"/><path d="M-11 -9q4 6 3 17h-3zM11 -9q-4 6-3 17h3z" fill="#dc2626"/><circle cx="0" cy="-1" r="3.4" fill="#f5b700" class="spot"/><path d="M-12 11H12" stroke="#6b4a2a" stroke-width="2.4"/></g>`,
    orange: `<g class="ic"><circle cy="2" r="9" fill="#ff8a1f" stroke="#b45309" stroke-width="1.6"/><path d="M-3 -2q2-3 4-1" fill="none" stroke="#ffd9a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -7q1-5 7-5-1 5-7 5z" fill="#2e9d6a" stroke="#1e6b34" stroke-width="1.2"/></g>`,
    fountain: `<g class="ic"><path d="M-11 6h22l-3 5h-16z" fill="#bcd7ea" stroke="#1d6fa5" stroke-width="1.5" stroke-linejoin="round"/><path d="M0 6V-4" stroke="#1d6fa5" stroke-width="2"/><path class="water" d="M0 -4Q-8 -9 -9 3M0 -4Q8 -9 9 3M0 -4Q-3 -12 -4 2M0 -4Q3 -12 4 2" fill="none" stroke="#2a9df4" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2.2 2.2"/></g>`,
    hangar: `<g class="ic"><path d="M-13 9V1a13 11 0 0 1 26 0v8Z" fill="#d6d3d1" stroke="#57534e" stroke-width="1.6" stroke-linejoin="round"/><path d="M-6 9V0a6 8 0 0 1 12 0v9" fill="#57534e"/><path d="M-9 -4v10M9 -4v10M-3 -9v4M3 -9v4" stroke="#78716c" stroke-width="1"/></g>`,
    tallship: `<g class="ic sail"><path d="M-12 5H12L8 11H-8Z" fill="#7a5230" stroke="#3b2a14" stroke-width="1.4" stroke-linejoin="round"/><path d="M-4 5V-12M5 5V-8" stroke="#3b2a14" stroke-width="1.6"/><path d="M-4 -11q8 1 8 10H-4zM5 -7q6 1 6 8H5z" fill="#fff" stroke="#6b7280" stroke-width="1.2" stroke-linejoin="round"/></g>`,
    ferry: `<g class="ic"><g class="ferry"><path d="M-12 3H12L9 9H-9Z" fill="#fff" stroke="#1d6fa5" stroke-width="1.5" stroke-linejoin="round"/><path d="M-6 3V-4H5V3" fill="#bde3f6" stroke="#1d6fa5" stroke-width="1.5"/><path d="M-1 -4V-8h3v4" fill="#e0457b"/></g><path d="M-12 11q3-2 6 0t6 0 6 0" fill="none" stroke="#2a9df4" stroke-width="1.5"/></g>`,
    house: `<g class="ic"><path d="M-11 9V-1h22V9Z" fill="#fff4e0" stroke="#a65a2a" stroke-width="1.5" stroke-linejoin="round"/><path d="M-13 -1 0 -9 13 -1Z" fill="#c2410c" stroke="#7c2d12" stroke-width="1.4" stroke-linejoin="round"/><path d="M-3 9V3a3 3 0 0 1 6 0v6" fill="#a65a2a"/></g>`,
    sun: `<g class="ic"><g class="spin"><path d="M0 -12v4M0 8v4M-12 0h4M8 0h4M-8.5 -8.5l2.8 2.8M5.7 5.7l2.8 2.8M-8.5 8.5l2.8 -2.8M5.7 -5.7l2.8 -2.8" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/></g><circle r="5.5" fill="#fbbf24" stroke="#d97706" stroke-width="1.5"/></g>`,
    cup: `<g class="ic"><path d="M-8 -3h14v8a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5Z" fill="#fff" stroke="#6b3e1d" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 0h2.5a3 3 0 0 1 0 6H6" fill="none" stroke="#6b3e1d" stroke-width="1.6"/><path class="steam" d="M-4 -6q-2-3 0-5M0 -6q-2-3 0-5M4 -6q-2-3 0-5" fill="none" stroke="#a1a1aa" stroke-width="1.2" stroke-linecap="round"/></g>`,
    flag: `<g class="ic"><path d="M-8 12V-11" stroke="#6b4a2a" stroke-width="2" stroke-linecap="round"/><g class="wave-flag"><path d="M-7 -10Q-2 -14 3 -10T12 -10V0Q7 4 3 0T-7 0Z" fill="#e0457b" stroke="#9d174d" stroke-width="1.4" stroke-linejoin="round"/></g></g>`,
    bird: `<g class="ic"><path d="M-12 6Q-6 -8 0 -2 4 -9 10 -8L8 -5 12 -4 8 -2q-3 8-12 10-4 1-8-2z" fill="#f8fafc" stroke="#475569" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 -6l5 0" stroke="#f59e0b" stroke-width="1.6"/><circle cx="6" cy="-6" r=".9" fill="#222"/></g>`,
  });
  window.OC_ICONS = ICONS;
})();
