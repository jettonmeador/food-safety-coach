// Line icons, drawn in currentColor. Decorative: always aria-hidden.
(function (HC) {
  'use strict';
  const svg = (body, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;
  HC.icon = {
    snow: svg('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4 10.4l3.4.9-.9 3.4M20 13.6l-3.4-.9.9-3.4M4 13.6l3.4-.9-.9-3.4M20 10.4l-3.4.9.9 3.4"/>'),
    flame: svg('<path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.9-3-6.3-4.3-9.8-.3-.8-1.3-.9-1.8-.2-1 1.6-1.4 3.4-1.4 4.9-1-.5-1.7-1.6-1.9-2.6-.1-.6-.9-.9-1.3-.4C6.4 9 5.5 11.4 5.5 14.8 5.5 18.4 8.1 21 12 21z"/><path d="M12 21c-1.7 0-2.8-1.2-2.8-2.8 0-1.9 1.6-3 2.8-4.6 1.2 1.6 2.8 2.7 2.8 4.6 0 1.6-1.1 2.8-2.8 2.8z"/>'),
    zone: svg('<path d="M12 3.5 21 19.5H3z"/><path d="M12 10v4.5"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>'),
    pot: svg('<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h2M20 10h2M9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/>'),
    cool: svg('<path d="M3 17h18M5 17v-3a7 7 0 0 1 14 0v3"/><path d="M12 7V4M9 4h6"/><path d="M8.5 20.5h7"/>'),
    reheat: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/><path d="M12 8.5v4l2.5 1.5"/>'),
    thaw: svg('<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),
    roast: svg('<path d="M4 14.5c0-4 3.6-7 8-7s8 3 8 7z"/><path d="M2.5 14.5h19M12 7.5V5.5M10.5 5.5h3"/><path d="M6 17.5h12"/>'),
    calendar: svg('<rect x="4" y="5.5" width="16" height="15" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M8.5 14h3"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    cross: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    list: svg('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="0.8" fill="currentColor"/><circle cx="4.5" cy="12" r="0.8" fill="currentColor"/><circle cx="4.5" cy="17.5" r="0.8" fill="currentColor"/>'),
    print: svg('<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="1.5"/><path d="M7 14h10v6.5H7z"/>'),
    share: svg('<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M6.5 11H5.5v9.5h13V11h-1"/>'),
    plusSquare: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8.5v7M8.5 12h7"/>'),
    arrowRight: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
    download: svg('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>'),
    minus: svg('<path d="M6 12h12"/>'),
    plus: svg('<path d="M12 6v12M6 12h12"/>'),
    swipe: svg('<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>'),
  };
  HC.topicIcon = { cold: 'snow', hot: 'flame', danger: 'zone', cook: 'pot', roast: 'roast', cool: 'cool', reheat: 'reheat', thaw: 'thaw', tphc: 'clock', date: 'calendar' };
})(window.HC = window.HC || {});
