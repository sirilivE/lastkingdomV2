'use strict';
/* Small drawn pictures for the goods, figures and buttons: SVG written here, no image files.
   Painted like the old Kandyan temple walls: a few earth colours inside a firm ink line.
   Red ochre #9e3a22, yellow ochre #c8902c, brass #e0b552, lime white #ecdfbc, leaf green #5c7230, indigo #34516a, teak #744620. */
const Icons = {
  svg(name) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (this.art[name] || '') + '</svg>'; },

  art: {
    /* ---------------- the buttons ---------------- */
    /* pull down: a felling axe */
    del: '<path d="M4 22L17 6l2.500 2L6.500 23z" fill="#a9763a"/><path d="M13 2c5-1 9 3 9 8l-3.500 1.500-2-4.500-4 1z" fill="#c9c4b4"/><path d="M14.500 3.500c3 0 5.500 2 6 5" fill="none" stroke="#fbf6e6"/><path d="M5.500 19l2.500 2M7.500 16.500l2.500 2" stroke="#9e3a22" stroke-width="1.4"/>',
    /* the king\'s orders: a copper-plate grant with its seal */
    goals: '<path d="M3 4h14c4 0 6 3 4 6-1 2-3 2-4 2H3c2-2 2-6 0-8z" fill="#c8823c"/><path d="M6 6.500h11M6 9.200h9" stroke="#5a2c10"/><path d="M13 12l-1.500 10 3-2.500 3 2.500L16 12z" fill="#9e3a22"/><circle cx="14.700" cy="13.500" r="3" fill="#e0b552"/><circle cx="14.700" cy="13.500" r="1" fill="#9e3a22"/>',
    /* two villagers, hair tied up */
    people: '<circle cx="16.500" cy="4" r="2" fill="#1d1208"/><circle cx="16.500" cy="8" r="3.400" fill="#b4783e"/><path d="M11.500 21c0-11 11-11 11 0z" fill="#9e3a22"/><circle cx="8" cy="5" r="2.300" fill="#1d1208"/><circle cx="8" cy="9.500" r="4" fill="#c98e50"/><path d="M1.500 22.500c0-12 13-12 13 0z" fill="#ecdfbc"/><path d="M5 15l6 7.500" stroke="#c8902c" stroke-width="1.6"/>',
    /* the trader\'s balance */
    scales: '<path d="M12 3v17M4 6h16" fill="none" stroke="#e0b552" stroke-width="2.2"/><path d="M4 6L1 14M4 6l3 8M20 6l-3 8M20 6l3 8" fill="none" stroke="#ecdfbc" stroke-width=".8"/><path d="M0.500 14h7c-.500 4-6.500 4-7 0zM16.500 14h7c-.500 4-6.500 4-7 0z" fill="#c8902c"/><path d="M7 22h10l-2-2.500H9z" fill="#c8902c"/><circle cx="12" cy="3.200" r="2" fill="#e0b552"/>',
    /* the white parasol of kingship, for the court */
    parasol: '<path d="M12 9v14" stroke="#c8902c" stroke-width="2.4"/><path d="M1.500 12C3 4 21 4 22.500 12z" fill="#f4ead0"/><path d="M12 5.500L7 12M12 5.500l5 6.500M12 5.500V12" stroke="#b9a878" stroke-width=".7"/><path d="M1.500 12h21" stroke="#e0b552" stroke-width="2.4"/><path d="M4 13.500v2.500M9 13.500v2.500M15 13.500v2.500M20 13.500v2.500" stroke="#9e3a22" stroke-width="1.4"/><path d="M12 1l1.800 3.500h-3.600z" fill="#e0b552"/>',
    /* shield and crossed spears */
    arms: '<path d="M3 21L19 4M21 21L5 4" stroke="#a9763a" stroke-width="2"/><path d="M17 3l5-2-2 5zM7 3L2 1l2 5z" fill="#c9c4b4"/><circle cx="12" cy="14" r="7" fill="#9e3a22"/><circle cx="12" cy="14" r="4.200" fill="none" stroke="#e0b552" stroke-width="1.3"/><circle cx="12" cy="14" r="1.800" fill="#e0b552"/>',
    /* the davula, for sound */
    drum: '<path d="M5 6c-3 1-3 11 0 12l13 2c4-1 4-15 0-16z" fill="#9e3a22"/><ellipse cx="18.500" cy="12" rx="3.400" ry="8" fill="#ecdfbc"/><path d="M5 6l11 12M5 18L16 6M10 5.200l6 6.800-6 6.800" fill="none" stroke="#e0b552" stroke-width="1"/><ellipse cx="5" cy="12" rx="2" ry="6" fill="#744620"/>',
    mute: '<path d="M5 6c-3 1-3 11 0 12l13 2c4-1 4-15 0-16z" fill="#8a7a66"/><ellipse cx="18.500" cy="12" rx="3.400" ry="8" fill="#b9ae92"/><ellipse cx="5" cy="12" rx="2" ry="6" fill="#5a4a38"/><path d="M3 3l18 18" stroke="#2a1606" stroke-width="4.500"/><path d="M3 3l18 18" stroke="#e8593a" stroke-width="2.400"/>',
    /* an ola-leaf book tied with its cord: keep the record */
    book: '<path d="M2 7h18l2 3H4z" fill="#744620"/><path d="M4 10h18v2H4z" fill="#ecdfbc"/><path d="M4 12h18v2H4z" fill="#d9c690"/><path d="M4 14h18v2H4z" fill="#ecdfbc"/><path d="M2 16h18l2 2.500H4z" fill="#744620"/><path d="M2 7v9l2 2.500V10z" fill="#5a3416"/><path d="M9 7l2 3v8.500M15 7l2 3v8.500" fill="none" stroke="#9e3a22" stroke-width="1.5"/><path d="M13 18.500c0 3-2 4-4 4" fill="none" stroke="#9e3a22" stroke-width="1.3"/>',
    /* a lotus medallion for the menu */
    lotus: '<g fill="#e0b552"><path d="M12 12C9 8 9 4 12 1c3 3 3 7 0 11zM12 12c-3 4-3 8 0 11 3-3 3-7 0-11zM12 12C8 9 4 9 1 12c3 3 7 3 11 0zM12 12c4-3 8-3 11 0-3 3-7 3-11 0z"/></g><g fill="#c8902c"><path d="M12 12c-5-1-7-3-8-8 5 1 7 3 8 8zM12 12c1-5 3-7 8-8-1 5-3 7-8 8zM12 12c5 1 7 3 8 8-5-1-7-3-8-8zM12 12c-1 5-3 7-8 8 1-5 3-7 8-8z"/></g><circle cx="12" cy="12" r="3" fill="#9e3a22"/>',
    /* two carved pillars: the game waits */
    pause: '<path d="M5 3h6v2.500H9.800v13H11V21H5v-2.500h1.200v-13H5zM13 3h6v2.500h-1.200v13H19V21h-6v-2.500h1.200v-13H13z" fill="currentColor"/>',
    /* one, two and three spear-heads: how fast the days go by */
    go1: '<path d="M7 3l13 9-13 9 3-9z" fill="currentColor"/>',
    go2: '<path d="M2 4l11 8-11 8 2.600-8zM12 4l11 8-11 8 2.600-8z" fill="currentColor"/>',
    go3: '<path d="M0 5l9 7-9 7 2.200-7zM7.500 5l9 7-9 7 2.200-7zM15 5l9 7-9 7 2.200-7z" fill="currentColor"/>',

    /* ---------------- what the land gives ---------------- */
    /* a sheaf of ripe paddy, tied */
    rice: '<path d="M12 22V7M12 20C10 14 7 11 4 10M12 20c2-6 5-9 8-10" fill="none" stroke="#8a6a20" stroke-width="1.6"/>' +
      '<g fill="#dcab3e"><ellipse cx="12" cy="4.500" rx="2" ry="3.200"/><ellipse cx="8.600" cy="7.600" rx="1.800" ry="3" transform="rotate(-35 8.600 7.600)"/><ellipse cx="15.400" cy="7.600" rx="1.800" ry="3" transform="rotate(35 15.400 7.600)"/><ellipse cx="4.600" cy="9.600" rx="1.800" ry="3" transform="rotate(-55 4.600 9.600)"/><ellipse cx="19.400" cy="9.600" rx="1.800" ry="3" transform="rotate(55 19.400 9.600)"/><ellipse cx="7.200" cy="13" rx="1.500" ry="2.600" transform="rotate(-45 7.200 13)"/><ellipse cx="16.800" cy="13" rx="1.500" ry="2.600" transform="rotate(45 16.800 13)"/></g>' +
      '<path d="M8.500 17.500h7" stroke="#9e3a22" stroke-width="2.600"/>',
    /* the many-fingered head of finger millet */
    kurakkan: '<path d="M12 23V12M12 19c-3 0-6-2-7-5" fill="none" stroke="#5c7230" stroke-width="2"/>' +
      '<g fill="none" stroke="#8c3a22" stroke-width="3.400"><path d="M12 13C8 13 5 10 5 6"/><path d="M12 13c-1-4-3-7-2-10"/><path d="M12 13c1-4 2-7 4-9"/><path d="M12 13c4 0 7-2 8-6"/></g>' +
      '<g fill="#d8936a" stroke="none"><circle cx="5.200" cy="7" r="1"/><circle cx="10" cy="5" r="1"/><circle cx="15.400" cy="5.400" r="1"/><circle cx="19.400" cy="8.400" r="1"/><circle cx="7.600" cy="11.400" r="1"/><circle cx="16" cy="12" r="1"/></g>',
    jak: '<path d="M12 5V1.500" stroke="#744620" stroke-width="2.600"/><ellipse cx="12" cy="13.500" rx="8" ry="9.300" fill="#a9a23a"/>' +
      '<g fill="#6b6a1c" stroke="none"><circle cx="9" cy="8" r="1"/><circle cx="14" cy="8" r="1"/><circle cx="7" cy="12" r="1"/><circle cx="11.500" cy="11.500" r="1"/><circle cx="16.500" cy="11.500" r="1"/><circle cx="9" cy="15.500" r="1"/><circle cx="14" cy="15.500" r="1"/><circle cx="11.500" cy="19" r="1"/><circle cx="16.500" cy="17" r="1"/></g>' +
      '<path d="M13 4.500c2-3 6-3.500 9-2-1.500 3.500-5.500 4.500-9 2z" fill="#5c7230"/>',
    /* a brinjal and a chilli */
    veg: '<path d="M15 7c5 2 7 7 5 11s-8 6-11 3c-2.500-2.500 0-5 2.500-6S13 10 15 7z" fill="#6c3556"/><path d="M12 8.500c.500-3 3-5 6-4s2.500 4 1.500 5.500c-1.500-2-4-2.500-7.500-1.500zM16.500 4.500l1.500-3" fill="#5c7230"/>' +
      '<path d="M3 6c0 7 3 12 9 15-4-4-5-9-4.500-15z" fill="#b23a20"/><path d="M3 6c1-2 3-2 4.500 0M5 4.500L4 2" fill="#5c7230"/>',
    /* cut logs */
    wood: '<path d="M8 4h11c3 0 3 8 0 8H8z" fill="#8e5a2c"/><ellipse cx="8" cy="8" rx="2.800" ry="4" fill="#dcb27a"/><ellipse cx="8" cy="8" rx="1.100" ry="1.800" fill="none" stroke="#8e5a2c"/>' +
      '<path d="M5 13h13c3.500 0 3.500 9 0 9H5z" fill="#744620"/><ellipse cx="5" cy="17.500" rx="3" ry="4.500" fill="#d2a46a"/><ellipse cx="5" cy="17.500" rx="1.200" ry="2" fill="none" stroke="#744620"/>',
    /* dressed stones */
    stone: '<path d="M7 13l2-8 7-2 5 6-2 5-7 2z" fill="#b5ae9c"/><path d="M2 21l2-7 6-1 4 4-2 4z" fill="#96907f"/><path d="M12 21l2-6 5-2 4 4-2 4z" fill="#7c766a"/><path d="M10 6l5-1.500M5 15l4-.500" stroke="#ecdfbc"/>',
    /* iron from the village furnace */
    iron: '<path d="M7 13l2-6h8l2 6z" fill="#7d7f7c"/><path d="M2 21l2-7h7l2 7z" fill="#63645f"/><path d="M12 21l2-7h6l2.500 7z" fill="#4e4f4c"/><path d="M10.500 8.800h5M5.500 16h4M15.500 16h3" stroke="#d8d4c4"/>',
    /* the mortar and the long pestle */
    flour: '<path d="M5 11h11l-2 4 2.500 8h-12L7 15z" fill="#8e5a2c"/><ellipse cx="10.500" cy="11" rx="5.500" ry="2" fill="#ecdfbc"/><path d="M13 10.500L20 1.500" stroke="#744620" stroke-width="3"/><path d="M5 19h11" stroke="#c8902c"/><path d="M17 23c0-3 2-4 3-4s3 1 3 4z" fill="#ecdfbc"/>',
    /* a haunch of venison */
    meat: '<path d="M4 10c1-6 9-9 13-5s2 10-4 11c-4 .500-6 1-8-1s-1.500-3-1-5z" fill="#9e3a22"/><path d="M7 9c2-3 6-4 8-2" fill="none" stroke="#d8936a" stroke-width="1.6"/><path d="M12 14l6 6" stroke="#ecdfbc" stroke-width="3"/><circle cx="19.600" cy="19" r="2" fill="#ecdfbc"/><circle cx="17.600" cy="21.200" r="2" fill="#ecdfbc"/>',
    /* a cotton boll in its husk */
    cotton: '<path d="M12 23v-8" stroke="#744620" stroke-width="2"/><g fill="#f6f2e4"><circle cx="7.500" cy="11" r="4.500"/><circle cx="16.500" cy="11" r="4.500"/><circle cx="12" cy="6.500" r="4.800"/><circle cx="12" cy="12.500" r="4.200"/></g><path d="M12 19c-5 0-8-3-9-6 4 0 7 1 9 4 2-3 5-4 9-4-1 3-4 6-9 6z" fill="#5c7230"/>',
    /* a blade with a brass guard */
    sword: '<path d="M7 15.500L18 2l3.500-.500-.500 3.500L9.500 17z" fill="#c9c4b4"/><path d="M9 14.500L19 3" stroke="#fbf6e6" stroke-width=".8"/><path d="M4 13l8 8" stroke="#e0b552" stroke-width="3"/><path d="M7.500 17L3.500 21" stroke="#744620" stroke-width="3.400"/><circle cx="3" cy="21.500" r="2" fill="#e0b552"/>',
    coconut: '<circle cx="9" cy="14" r="7.800" fill="#744620"/><g fill="#2a1606" stroke="none"><circle cx="7" cy="11" r="1"/><circle cx="10" cy="10.500" r="1"/><circle cx="8.700" cy="13.300" r="1"/></g><path d="M12 6c5-3 11 0 11 6s-6 9-9 6c5-2 6-9-2-12z" fill="#63391a"/><path d="M13 7.500c4-1 8 1 8 5s-3 6-6 4.500c3-3 2-7-2-9.500z" fill="#f4ead0"/>',
    /* a clay pot of coconut oil */
    oil: '<path d="M9 7h6v2c5 1.500 7 4 7 8 0 3.500-4 6-10 6S2 20.500 2 17c0-4 2-6.500 7-8z" fill="#a9552e"/><path d="M8 4.500h8L15 7H9z" fill="#c2673a"/><ellipse cx="12" cy="4.500" rx="4" ry="1.500" fill="#e0b552"/><path d="M4 15.500c5 2 11 2 16 0" fill="none" stroke="#ecdfbc" stroke-width="1.100"/><path d="M19 1c2 3 3 4 3 5.500a2.500 2.500 0 0 1-5 0C17 5 18 3.500 19 1z" fill="#e0b552"/>',
    /* a lit clay lamp: merit */
    merit: '<path d="M2 14h20c-1 5-5 8-10 8s-9-3-10-8z" fill="#a9552e"/><ellipse cx="12" cy="14" rx="10" ry="2.500" fill="#e0b552"/><path d="M12 2c4 4 5 8 0 11-5-3-4-7 0-11z" fill="#d9822a"/><path d="M12 7c2 2 2 4 0 5.500-2-1.500-2-3.500 0-5.500z" fill="#f6e2a0" stroke="none"/>',
    fish: '<path d="M2 12c4-7.500 12-7.500 16 0-4 7.500-12 7.500-16 0z" fill="#7d9bab"/><path d="M17 12l5.500-5.500-1.500 5.500 1.500 5.500z" fill="#34516a"/><path d="M9 7.500c2 3 2 6 0 9M12.500 8c2 2.600 2 5.400 0 8" fill="none" stroke="#ecdfbc" stroke-width=".9"/><circle cx="5.800" cy="10.800" r="1.400" fill="#ecdfbc"/><circle cx="5.800" cy="10.800" r=".5" fill="#2a1606"/>',
    /* a woven tray heaped with salt */
    salt: '<path d="M4 15c2-4 5-9 8-12 3 3 6 8 8 12z" fill="#f4efe0"/><path d="M2 14.500h20c-1 5-4 7.500-10 7.500S3 19.500 2 14.500z" fill="#a9763a"/><path d="M4 17l4 4M8 15.500l6 6M13 15.500l5 5M19 16l-5 6M14 15.500l-6 6M9 15.500l-5 4" stroke="#63391a" stroke-width=".7"/>',
    /* folded cloth with its woven border */
    cloth: '<path d="M3 8l13-5 6 4-13 5z" fill="#ecdfbc"/><path d="M3 8v9l6 4v-9z" fill="#34516a"/><path d="M9 12v9l13-5V7z" fill="#4b6c86"/><path d="M9 15.500l13-5M9 18.500l13-5" stroke="#e0b552" stroke-width="1.600"/><path d="M7 7l8 0" stroke="#9e3a22" stroke-width="1.200"/>',
    areca: '<path d="M2 4c7-2 11 2 11 7M13 5c3-3 7-3 9-1" fill="none" stroke="#5c7230" stroke-width="2"/><ellipse cx="8" cy="12.500" rx="3.800" ry="4.600" fill="#c87b26"/><ellipse cx="16" cy="12" rx="3.800" ry="4.600" fill="#a9601a"/><ellipse cx="12" cy="17.500" rx="3.800" ry="4.800" fill="#d99a3c"/><path d="M6.500 8.500h3M14.500 8h3" stroke="#744620" stroke-width="2"/>',
    /* a hanging spike of pepper and its leaf */
    pepper: '<path d="M13 3v17" stroke="#5c7230" stroke-width="1.600"/><g fill="#3f4f20"><circle cx="11" cy="7.500" r="2.400"/><circle cx="15.200" cy="8.600" r="2.400"/><circle cx="10.600" cy="11.800" r="2.400"/><circle cx="15.400" cy="12.800" r="2.400"/><circle cx="11.600" cy="16" r="2.400"/><circle cx="15" cy="17" r="2.400"/><circle cx="13" cy="20.600" r="2.400"/></g><circle cx="13" cy="10.200" r="2.300" fill="#9e3a22"/><path d="M13 4C10 0 4 1 2 4c3 4 8 4 11 0z" fill="#5c7230"/>',
    cardamom: '<g transform="rotate(32 8.500 13)"><ellipse cx="8.500" cy="13" rx="4.300" ry="8.500" fill="#a6b458"/><path d="M8.500 4.500v17M6.500 6.500c-2 4-2 9 0 13M10.500 6.500c2 4 2 9 0 13" fill="none" stroke="#566a24"/></g><g transform="rotate(-30 16.500 14)"><ellipse cx="16.500" cy="14" rx="4" ry="7.800" fill="#859640"/><path d="M16.500 6.500v15M14.800 8c-1.500 4-1.500 8 0 12M18.200 8c1.500 4 1.500 8 0 12" fill="none" stroke="#46581c"/></g>',
    /* old silver massa coins, struck by hand */
    silver: '<path d="M8 9c4-1 8 2 8 6.500S12.500 23 8 22.500 1 19 1.500 15 4 10 8 9z" fill="#b7b4aa"/><path d="M15 1.500c4.500-.500 8 3 7.500 7.500S19 16.500 14.500 16 7.500 12 8 8s3-6 7-6.500z" fill="#e4e1d6"/><circle cx="15" cy="9" r="4.800" fill="none" stroke="#8a867a" stroke-width="1.100" stroke-dasharray="1.200 1.300"/><circle cx="15" cy="6.800" r="1.300" fill="#8a867a" stroke="none"/><path d="M15 8v3.500M13 9.500h4M15 11.500l-1.500 2M15 11.500l1.500 2" stroke="#6e6a5e" stroke-width="1"/>',

    /* ---------------- arms ---------------- */
    spear: '<path d="M3 21L16 8" stroke="#8e5a2c" stroke-width="2.800"/><path d="M14 6l8-4-4 8-3 2-3-3z" fill="#c9c4b4"/><path d="M12.500 9.500l-3 6 5.500-3.500z" fill="#9e3a22"/>',
    bow: '<path d="M6 2c11 1 17 8 16 18" fill="none" stroke="#a9763a" stroke-width="3"/><path d="M6 2l16 18" stroke="#ecdfbc"/><path d="M3 21L16 8" stroke="#744620" stroke-width="1.800"/><path d="M13.500 6l7-2-2 7z" fill="#c9c4b4"/><path d="M2 22l1-6 2.500 2.500L8 21z" fill="#9e3a22"/>',
    /* a flintlock */
    gun: '<path d="M2 18l6-6 4 3.500-3 4-4 3z" fill="#744620"/><path d="M8.500 12L20 2l2.500 2.500-11 11z" fill="#66665f"/><path d="M9 14l7-7" stroke="#744620" stroke-width="2.400"/><path d="M10 17c.500 2.500 3.500 2 3-.500" fill="none"/><path d="M11 9l1-3 2 2z" fill="#e0b552"/>',

    /* ---------------- orders and formations ---------------- */
    c_hunt: '<path d="M4 3l12 13M20 3L8 16" stroke="#d8d4c4" stroke-width="3"/><path d="M13 18l5-5M11 18l-5-5M17 17l4 4M7 17l-4 4" stroke="#e0b552" stroke-width="2.600"/>',
    c_hold: '<path d="M12 2l9 3v7c0 6-4 9-9 11-5-2-9-5-9-11V5z" fill="#9e3a22"/><circle cx="12" cy="11.500" r="5" fill="none" stroke="#e0b552" stroke-width="1.500"/><circle cx="12" cy="11.500" r="2" fill="#e0b552"/>',
    c_patrol: '<g fill="none" stroke="#e0b552" stroke-width="2.800"><path d="M4 9c2-5 12-6 15-1"/><path d="M20 15c-2 5-12 6-15 1"/></g><path d="M21 3v7h-7zM3 21v-7h7z" fill="#e0b552"/>',
    /* the raised palm: be still */
    c_stop: '<path d="M7 22c-2-3-4-6-4-8s2-2 3.500 0V5c0-2 2.600-2 2.600 0v6-8c0-2 2.800-2 2.800 0v8-7c0-2 2.800-2 2.800 0v7-5c0-2 2.600-2 2.600 0v9c0 4-1.500 6-2.800 7z" fill="#c98e50"/><circle cx="11.500" cy="16" r="2.200" fill="none" stroke="#9e3a22" stroke-width="1"/>',
    f_line: '<g fill="#e0b552"><circle cx="3.500" cy="10" r="2.400"/><circle cx="9" cy="10" r="2.400"/><circle cx="15" cy="10" r="2.400"/><circle cx="20.500" cy="10" r="2.400"/><circle cx="6" cy="16" r="2.400"/><circle cx="12" cy="16" r="2.400"/><circle cx="18" cy="16" r="2.400"/></g>',
    f_column: '<g fill="#e0b552"><circle cx="9" cy="4" r="2.400"/><circle cx="15" cy="4" r="2.400"/><circle cx="9" cy="10" r="2.400"/><circle cx="15" cy="10" r="2.400"/><circle cx="9" cy="16" r="2.400"/><circle cx="15" cy="16" r="2.400"/><circle cx="9" cy="21.500" r="2"/><circle cx="15" cy="21.500" r="2"/></g>',
    f_square: '<g fill="#e0b552"><circle cx="5" cy="5" r="2.400"/><circle cx="12" cy="5" r="2.400"/><circle cx="19" cy="5" r="2.400"/><circle cx="5" cy="12" r="2.400"/><circle cx="12" cy="12" r="2.400"/><circle cx="19" cy="12" r="2.400"/><circle cx="5" cy="19" r="2.400"/><circle cx="12" cy="19" r="2.400"/><circle cx="19" cy="19" r="2.400"/></g>',
    f_wedge: '<g fill="#e0b552"><circle cx="12" cy="4" r="2.400"/><circle cx="8.500" cy="11" r="2.400"/><circle cx="15.500" cy="11" r="2.400"/><circle cx="5" cy="18" r="2.400"/><circle cx="12" cy="18" r="2.400"/><circle cx="19" cy="18" r="2.400"/></g>',
    f_loose: '<g fill="#e0b552"><circle cx="3.500" cy="4" r="2.400"/><circle cx="18" cy="3.500" r="2.400"/><circle cx="11" cy="11" r="2.400"/><circle cx="4" cy="19" r="2.400"/><circle cx="20" cy="14" r="2.400"/><circle cx="14" cy="21" r="2.400"/></g>',

    /* ---------------- the mood of the people: faces as the mask carvers cut them ---------------- */
    happy: '<path d="M12 1l3 3.500H9z" fill="#e0b552"/><circle cx="12" cy="13" r="10" fill="#c8902c"/><path d="M3.500 8.500c4-5 13-5 17 0z" fill="#9e3a22"/><path d="M5.500 11.500q2.500-2 5 0M13.500 11.500q2.500-2 5 0" fill="none" stroke-width="1.200"/><circle cx="8" cy="12.800" r="1.200" fill="#2a1606"/><circle cx="16" cy="12.800" r="1.200" fill="#2a1606"/><path d="M6.500 16.500c2.500 5 8.500 5 11 0z" fill="#f4ead0"/>',
    calm: '<path d="M12 1l3 3.500H9z" fill="#e0b552"/><circle cx="12" cy="13" r="10" fill="#d8b878"/><path d="M3.500 8.500c4-5 13-5 17 0z" fill="#744620"/><path d="M5.500 11h5M13.500 11h5" fill="none" stroke-width="1.200"/><circle cx="8" cy="13" r="1.200" fill="#2a1606"/><circle cx="16" cy="13" r="1.200" fill="#2a1606"/><path d="M8 18h8" fill="none" stroke-width="1.800"/>',
    angry: '<path d="M2 9L0.500 2l6 4zM22 9l1.500-7-6 4z" fill="#e0b552"/><circle cx="12" cy="13" r="10" fill="#a8341e"/><path d="M4 8l7 3.500M20 8l-7 3.500" stroke="#2a1606" stroke-width="2.200"/><circle cx="8" cy="12.800" r="2" fill="#f4ead0"/><circle cx="16" cy="12.800" r="2" fill="#f4ead0"/><circle cx="8" cy="12.800" r=".8" fill="#2a1606"/><circle cx="16" cy="12.800" r=".8" fill="#2a1606"/><path d="M7 18h10l-1 3H8z" fill="#2a1606"/><path d="M8 18l1.500 3L11 18zM13 18l1.500 3L16 18z" fill="#f4ead0"/>',

    /* ---------------- the sky and the water ---------------- */
    rain: '<path d="M5 13c-4.500 0-5-6.500 0-7 0-5 7-5.500 8.500-2 3.500-2.500 8 0 7 3.500 4 .500 3.500 5.500-.500 5.500z" fill="#d8d6c8"/><path d="M6 9.500c0-2 3-2 3 0M13 8c0-2.500 4-2.500 4 0" fill="none" stroke="#7d8a86"/><path d="M7 16l-2 5.500M12.500 16l-2 5.500M18 16l-2 5.500" stroke="#3f7390" stroke-width="2.200"/>',
    /* the sun as the flags carry it */
    sun: '<path d="M12 0.500l2 4.500 4.500-2-.500 5 5 1.500-4 2.500 4 2.500-5 1.500.500 5-4.500-2-2 4.500-2-4.500-4.500 2 .500-5-5-1.500 4-2.500-4-2.500 5-1.500-.500-5 4.500 2z" fill="#c8902c"/><circle cx="12" cy="12" r="5.200" fill="#e0b552"/><g fill="#2a1606" stroke="none"><circle cx="10.200" cy="11" r=".8"/><circle cx="13.800" cy="11" r=".8"/></g><path d="M10 13.800q2 1.600 4 0" fill="none"/>',
    water: '<path d="M1 8c3-4 6-4 8 0s5 4 8 0c2-2.500 4-2.500 6 0v4c-2-2.500-4-2.500-6 0-3 4-6 4-8 0s-5-4-8 0z" fill="#3f7390"/><path d="M1 16c3-4 6-4 8 0s5 4 8 0c2-2.500 4-2.500 6 0v4c-2-2.500-4-2.500-6 0-3 4-6 4-8 0s-5-4-8 0z" fill="#34516a"/><path d="M3 7.500q2-2 4 0M13 9.500q2 1.500 4-.500" fill="none" stroke="#ecdfbc" stroke-width=".9"/>',
  },
};
