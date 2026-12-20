/* Theme: TACTICAL — competitive-shooter HUD (for Valorant-style streams).
   Original procedural artwork. Dark slate, one restrained red accent. */
BK.registerTheme('tactical', {
  label: 'Tactical',
  vars: {
    '--bg-1': '#0f141a', '--bg-2': '#151c24',
    '--accent': '#ff4655', '--accent-2': '#ece8e1', '--accent-3': '#ff4655',
    '--on-accent': '#0f141a', '--live': '#ff4655',
    '--ink': '#ece8e1', '--ink-dim': 'rgba(236,232,225,.6)',
    '--glass': 'rgba(15,20,26,.62)', '--glass-strong': 'rgba(15,20,26,.88)', '--glass-line': 'rgba(236,232,225,.16)',
    '--font-display': "'Chakra Petch', 'Space Grotesk', sans-serif",
    '--font-ui': "'Chakra Petch', 'Space Grotesk', sans-serif",
    '--title-size': '176px', '--title-lh': '.9', '--title-track': '-.01em',
    '--radius': '4px',
    '--logo-fill': '#ece8e1', '--logo-ink': '#0f141a',
    '--rim-left': '#ece8e1', '--rim-right': '#ff4655',
    '--avatar-face': '#1b2027', '--avatar-body-top': '#1a2129', '--avatar-body-bot': '#0a0d11',
    '--avatar-strand': 'rgba(236,232,225,.12)',
    '--shade-top': 'rgba(10,13,17,.2)', '--shade-bot': 'rgba(10,13,17,.7)',
    '--band-top': 'rgba(15,20,26,0)', '--band-bot': 'rgba(15,20,26,.7)',
  },
  copy: {
    starting: { kicker: 'Agent deploying', title: 'Match\nStarting', sub: 'Locking in — round begins in' },
    brb:      { kicker: 'Tactical timeout', title: 'Be Right\nBack' },
    ending:   { kicker: 'GG — good games', title: 'Match\nOver', sub: 'Next queue' },
    live:     { tag: 'Ranked' },
    chatting: { kicker: 'Briefing', title: 'Comms\nOpen', chat: 'SQUAD CHAT' },
  },
  video: null,

  /* Hero artwork per scene — same character, different pose/outfit. ?art=0 to use the avatar instead. */
  art: {
    starting: { poster: 'assets/art/tactical-starting.jpg', layout: 'low' },
    brb:      { poster: 'assets/art/tactical-brb.jpg', layout: 'low' },
    ending:   { poster: 'assets/art/tactical-ending.jpg', layout: 'low' },
  },

  background(root, { scene }) {
    const red = scene === 'brb' ? '#ffb547' : '#ff4655'; // amber "standby" for BRB
    document.documentElement.style.setProperty('--tac', red);
    // perspective floor grid
    let grid = '';
    for (let i = -14; i <= 14; i++) grid += `<line x1="${540 + i * 40}" y1="1180" x2="${540 + i * 260}" y2="1920"/>`;
    let rows = '';
    for (let i = 0; i < 12; i++) { const y = 1180 + Math.pow(i / 11, 1.9) * 740; rows += `<line x1="0" y1="${y.toFixed(0)}" x2="1080" y2="${y.toFixed(0)}"/>`; }
    // data ticks
    let ticks = '';
    for (let i = 0; i < 48; i++) ticks += `<rect x="${60 + i * 20}" y="1110" width="2" height="${i % 6 ? 10 : 22}"/>`;
    const code = { starting: 'SECTOR 07 // DEPLOY', brb: 'STANDBY // HOLD POSITION', ending: 'MATCH COMPLETE // DEBRIEF' }[scene] || 'BKRAZY // ONLINE';

    root.innerHTML = `
    <svg class="tc" viewBox="0 0 1080 1920" width="1080" height="1920">
      <defs>
        <radialGradient id="tcGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="var(--tac)" stop-opacity=".38"/><stop offset="1" stop-color="var(--tac)" stop-opacity="0"/></radialGradient>
        <linearGradient id="tcFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--tac)" stop-opacity=".0"/><stop offset=".4" stop-color="var(--tac)" stop-opacity=".22"/><stop offset="1" stop-color="var(--tac)" stop-opacity=".05"/></linearGradient>
        <pattern id="tcDots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#ece8e1" opacity=".08"/></pattern>
      </defs>
      <rect width="1080" height="1920" fill="#0f141a"/>
      <rect width="1080" height="1180" fill="url(#tcDots)"/>
      <!-- giant angular panels -->
      <g class="tc-panels">
        <path class="tc-p1" d="M620 140 L1180 140 L1180 1180 L340 1180 Z" fill="#151c24"/>
        <path class="tc-p2" d="M760 780 L1110 780 L1110 1180 L560 1180 Z" fill="var(--tac)" opacity=".85"/>
        <path class="tc-p3" d="M-60 980 L420 980 L300 1180 L-60 1180 Z" fill="#1b232d"/>
      </g>
      <circle cx="540" cy="1160" r="620" fill="url(#tcGlow)" class="tc-pulse"/>
      <!-- reticle behind head -->
      <g class="tc-ret" style="transform-origin:540px 1150px" fill="none" stroke="#ece8e1" stroke-opacity=".28">
        <circle cx="540" cy="1150" r="340" stroke-width="2" stroke-dasharray="4 14"/>
        <circle cx="540" cy="1150" r="420" stroke-width="2" stroke-dasharray="120 40 10 40"/>
        <path d="M540 700 v70 M540 1530 v70 M90 1150 h70 M920 1150 h70" stroke="var(--tac)" stroke-opacity=".9" stroke-width="4"/>
      </g>
      <!-- floor -->
      <rect y="1180" width="1080" height="740" fill="url(#tcFloor)"/>
      <g stroke="var(--tac)" stroke-opacity=".28" stroke-width="1.5">${grid}${rows}</g>
      <line x1="0" y1="1180" x2="1080" y2="1180" stroke="var(--tac)" stroke-width="3"/>
      <g fill="#ece8e1" opacity=".35">${ticks}</g>
      <text x="60" y="1090" fill="#ece8e1" opacity=".55" font-family="JetBrains Mono" font-size="22" letter-spacing="4">${code}</text>
      <text x="1020" y="1090" fill="var(--tac)" text-anchor="end" font-family="JetBrains Mono" font-size="22" letter-spacing="4" class="tc-blink">● REC</text>
      <!-- scanline -->
      <rect class="tc-scan" x="0" y="0" width="1080" height="160" fill="url(#tcScanG)"/>
      <linearGradient id="tcScanG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece8e1" stop-opacity="0"/><stop offset="1" stop-color="#ece8e1" stop-opacity=".06"/></linearGradient>
      <!-- corner frame -->
      <g fill="none" stroke="#ece8e1" stroke-opacity=".5" stroke-width="3">
        <path d="M40 180 V40 H180"/><path d="M1040 180 V40 H900"/><path d="M40 1740 V1880 H180"/><path d="M1040 1740 V1880 H900"/>
      </g>
    </svg>`;
  },
});
