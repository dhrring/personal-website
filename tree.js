/* ==========================================================
   圣诞树 · 单向留言：朋友 → 我。默认不公开，挑中的才挂出来。
   ========================================================== */
(function(){
'use strict';

var API = '';
var MAX_MSG = 500;
var MAX_NAME = 20;
var MAX_ORN_NAME = 12;
var MAX_CARDS = 6;
var HOOK_LIMIT = 14;

/* ---------------- 挂件图标 ---------------- */
var ORNAMENTS = {
  snowflake:{name:'雪花', svg:'<svg viewBox="0 0 64 64" fill="none"><g stroke="#8FB8D8" stroke-width="3.4" stroke-linecap="round"><path d="M32 10 V54 M12 21 L52 43 M52 21 L12 43"/><path d="M32 18 L26 12 M32 18 L38 12 M32 46 L26 52 M32 46 L38 52"/><path d="M17 26 L9 27 M17 26 L15 18 M47 38 L55 37 M47 38 L49 46"/><path d="M47 26 L55 25 M47 26 L49 18 M17 38 L9 39 M17 38 L15 46"/></g><circle cx="32" cy="32" r="4" fill="#DCEBF7" stroke="#8FB8D8" stroke-width="2"/></svg>'},
  snowman:{name:'小雪人', svg:'<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="46" rx="16" ry="13" fill="#FDFEFF" stroke="#C9D9E6" stroke-width="2"/><circle cx="32" cy="27" r="11.5" fill="#FDFEFF" stroke="#C9D9E6" stroke-width="2"/><path d="M21 18 H43 M24 18 V14 H40 V18" stroke="#3E4C5A" stroke-width="2.6" stroke-linecap="round"/><circle cx="28" cy="25" r="1.7" fill="#3E4C5A"/><circle cx="36" cy="25" r="1.7" fill="#3E4C5A"/><path d="M32 28.5 L38 30.5 L32 32" fill="#EE9B4A"/><circle cx="26" cy="20" r="2.6" fill="#F3B6B6" opacity=".7"/><circle cx="38" cy="20" r="2.6" fill="#F3B6B6" opacity=".7"/><circle cx="32" cy="41" r="1.6" fill="#3E4C5A"/><circle cx="32" cy="48" r="1.6" fill="#3E4C5A"/><path d="M24 34 Q32 40 40 34" stroke="#C8362E" stroke-width="3" stroke-linecap="round" fill="none"/></svg>'},
  santa:{name:'圣诞老人', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M20 30 Q20 14 34 13 Q48 12 50 24 L52 30" fill="#FDFEFF" stroke="#D8C3A5" stroke-width="2"/><path d="M20 30 Q22 20 34 18 Q46 17 48 27" fill="#C8362E"/><circle cx="51" cy="28" r="4.6" fill="#FDFEFF" stroke="#D8C3A5" stroke-width="1.8"/><circle cx="34" cy="36" r="12" fill="#FBE3C9"/><circle cx="30" cy="34" r="1.8" fill="#3E3A36"/><circle cx="38" cy="34" r="1.8" fill="#3E3A36"/><circle cx="28" cy="39" r="2.4" fill="#F2B3AE" opacity=".65"/><circle cx="40" cy="39" r="2.4" fill="#F2B3AE" opacity=".65"/><path d="M23 42 Q34 54 45 42 Q42 50 34 50 Q26 50 23 42 Z" fill="#FDFEFF" stroke="#DCCBB2" stroke-width="1.6"/><circle cx="34" cy="43" r="2.6" fill="#E8A6A0"/></svg>'},
  gingerbread:{name:'姜饼人', svg:'<svg viewBox="0 0 64 64" fill="none"><g fill="#C08A4E" stroke="#94662F" stroke-width="1.8"><circle cx="32" cy="17" r="8.4"/><path d="M32 24 L32 40 M32 28 L20 34 M32 28 L44 34 M32 40 L24 52 M32 40 L40 52" stroke-linecap="round" stroke-width="8" stroke="#C08A4E"/></g><g stroke="#FDFEFF" stroke-width="2" stroke-linecap="round" fill="none"><circle cx="29" cy="15" r="1.4" fill="#3E2A18"/><circle cx="35" cy="15" r="1.4" fill="#3E2A18"/><path d="M29 20 Q32 22.5 35 20"/><path d="M32 27 V36"/><path d="M28 46 Q32 48 36 46"/><path d="M22 33 L26 31 M42 33 L38 31"/></g></svg>'},
  stocking:{name:'圣诞袜', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M22 14 H40 V34 Q40 42 44 46 Q50 52 45 56 Q40 59 34 55 L24 46 Q20 42 22 36 Z" fill="#C8362E" stroke="#9C2419" stroke-width="2" stroke-linejoin="round"/><path d="M21 14 H41 V22 H21 Z" fill="#FDFEFF" stroke="#DCCBB2" stroke-width="2"/><path d="M26 30 Q32 34 38 30" stroke="#FDFEFF" stroke-width="2.4" fill="none" opacity=".8"/><path d="M30 38 L34 42 M38 38 L42 42" stroke="#F4D9A0" stroke-width="2" opacity=".7"/></svg>'},
  gift:{name:'礼物', svg:'<svg viewBox="0 0 64 64" fill="none"><rect x="14" y="27" width="36" height="27" rx="3" fill="#D9483B" stroke="#A32C21" stroke-width="2"/><rect x="11" y="20" width="42" height="10" rx="2.5" fill="#E4574A" stroke="#A32C21" stroke-width="2"/><rect x="29" y="20" width="6" height="34" fill="#F2C96F" stroke="#D3A243" stroke-width="1.4"/><path d="M32 20 Q22 20 22 13 Q22 8 27 9 Q32 10 32 20 Z" fill="#F2C96F" stroke="#D3A243" stroke-width="1.6"/><path d="M32 20 Q42 20 42 13 Q42 8 37 9 Q32 10 32 20 Z" fill="#F2C96F" stroke="#D3A243" stroke-width="1.6"/></svg>'},
  bell:{name:'铃铛', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M32 12 Q20 12 18 30 Q17 40 13 46 Q11 50 15 50 H49 Q53 50 51 46 Q47 40 46 30 Q44 12 32 12 Z" fill="#E9B64F" stroke="#BB8C2C" stroke-width="2" stroke-linejoin="round"/><path d="M32 12 Q24 12 22 26" stroke="#FBE6B4" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="32" cy="53" r="4" fill="#D9A33C" stroke="#BB8C2C" stroke-width="1.6"/><path d="M25 16 Q32 12 39 16" stroke="#C99A33" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="46" r="2.4" fill="#F5DA9E"/></svg>'},
  candy:{name:'拐杖糖', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M40 52 Q40 30 34 22 Q28 14 20 19 Q13 24 17 32" stroke="#FDFEFF" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M40 52 Q40 30 34 22 Q28 14 20 19 Q13 24 17 32" stroke="#D9483B" stroke-width="11" fill="none" stroke-linecap="round" stroke-dasharray="7 8"/><path d="M17 32 Q19 37 23 36" stroke="#FDFEFF" stroke-width="11" fill="none" stroke-linecap="round"/></svg>'},
  holly:{name:'冬青', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M32 30 Q18 20 10 24 Q16 34 30 32 Z" fill="#3F8A5C" stroke="#2E6A45" stroke-width="1.6"/><path d="M32 30 Q46 20 54 24 Q48 34 34 32 Z" fill="#3F8A5C" stroke="#2E6A45" stroke-width="1.6"/><path d="M32 34 Q24 44 16 44 Q22 52 32 44 Z" fill="#4C9A69" stroke="#2E6A45" stroke-width="1.6"/><path d="M32 34 Q40 44 48 44 Q42 52 32 44 Z" fill="#4C9A69" stroke="#2E6A45" stroke-width="1.6"/><circle cx="26" cy="38" r="4.4" fill="#D9483B"/><circle cx="38" cy="38" r="4.4" fill="#D9483B"/><circle cx="32" cy="30" r="4.8" fill="#E4523F"/><circle cx="30.4" cy="28.4" r="1.4" fill="#FFD8C8" opacity=".8"/></svg>'},
  pinecone:{name:'松果', svg:'<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="36" rx="13" ry="18" fill="#9A6B3D" stroke="#754F2A" stroke-width="1.8"/><g fill="#B98A56" stroke="#754F2A" stroke-width="1.2"><path d="M32 20 q7 3 0 7 q-7 -4 0 -7"/><path d="M24 27 q6 3 0 6 q-6 -3 0 -6"/><path d="M40 27 q6 3 0 6 q-6 -3 0 -6"/><path d="M32 30 q7 3 0 7 q-7 -4 0 -7"/><path d="M23 37 q6 3 0 6 q-6 -3 0 -6"/><path d="M41 37 q6 3 0 6 q-6 -3 0 -6"/><path d="M32 41 q6 3 0 6 q-6 -3 0 -6"/></g><path d="M32 12 v7" stroke="#6B4A2A" stroke-width="2.4" stroke-linecap="round"/></svg>'},
  cocoa:{name:'热可可', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M17 24 H43 V42 Q43 52 30 52 Q17 52 17 42 Z" fill="#FDFEFF" stroke="#C9D9E6" stroke-width="2"/><path d="M17 24 H43 V31 H17 Z" fill="#C8362E" opacity=".85"/><path d="M43 30 Q52 30 52 36 Q52 42 43 42" stroke="#C9D9E6" stroke-width="2.6" fill="none"/><rect x="23" y="15" width="8" height="6" rx="2" fill="#FDF3E2" stroke="#E2D0B4" stroke-width="1.4"/><rect x="32" y="17" width="7" height="5" rx="2" fill="#FDF3E2" stroke="#E2D0B4" stroke-width="1.4"/><path d="M26 12 Q23 8 26 5 M34 12 Q31 8 34 5 M40 13 Q37 9 40 6" stroke="#D8C4A8" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></svg>'},
  star:{name:'小星星', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M32 10 L39.5 26 L57 28.5 L44 41 L47.5 58 L32 49.5 L16.5 58 L20 41 L7 28.5 L24.5 26 Z" fill="#F2C96F" stroke="#D3A243" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 18 L36 27 L32 25 Z" fill="#FFF3CE" opacity=".8"/></svg>'},
  reindeer:{name:'驯鹿', svg:'<svg viewBox="0 0 64 64" fill="none"><g stroke="#7C5230" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M24 20 L18 10 M18 10 L11 7 M18 10 L14 16"/><path d="M40 20 L46 10 M46 10 L53 7 M46 10 L50 16"/></g><ellipse cx="32" cy="35" rx="14" ry="12" fill="#B07B4A" stroke="#8A5C33" stroke-width="2"/><path d="M22 26 Q32 20 42 26" fill="#8A5C33"/><circle cx="26" cy="34" r="2.2" fill="#3B2A1C"/><circle cx="38" cy="34" r="2.2" fill="#3B2A1C"/><ellipse cx="32" cy="42" rx="5" ry="4" fill="#D9483B"/><circle cx="32" cy="41.4" r="1.6" fill="#3B2A1C"/><circle cx="20" cy="40" r="3" fill="#E8A6A0" opacity=".6"/><circle cx="44" cy="40" r="3" fill="#E8A6A0" opacity=".6"/></svg>'},
  candle:{name:'蜡烛', svg:'<svg viewBox="0 0 64 64" fill="none"><rect x="23" y="26" width="18" height="28" rx="3" fill="#F7EBD8" stroke="#DCC9A8" stroke-width="2"/><path d="M23 34 H41 M23 42 H41" stroke="#C8362E" stroke-width="2.4" opacity=".75"/><path d="M32 26 V21" stroke="#5A4632" stroke-width="2"/><path d="M32 10 Q37 17 32 21 Q27 17 32 10 Z" fill="#F5B942"/><path d="M32 14 Q34 17 32 19 Q30 17 32 14 Z" fill="#FFF3CE"/><circle cx="32" cy="16" r="11" fill="#F5B942" opacity=".16"/></svg>'},
  mitten:{name:'毛线手套', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M20 26 Q20 14 29 14 Q36 14 37 21 L38 18 Q39 12 44 13 Q49 14 48 20 L47 28 Q46 34 42 38 L42 48 Q42 52 38 52 H28 Q22 52 21 46 Z" fill="#D9483B" stroke="#A32C21" stroke-width="2"/><path d="M21 46 Q26 49 31 46 Q36 43 42 46" stroke="#FDFEFF" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M28 20 Q30 30 28 40" stroke="#F2C96F" stroke-width="1.8" opacity=".5" fill="none"/></svg>'},
  bow:{name:'蝴蝶结', svg:'<svg viewBox="0 0 64 64" fill="none"><path d="M30 32 Q18 20 12 24 Q8 28 14 34 Q20 39 30 32 Z" fill="#E4574A" stroke="#A32C21" stroke-width="2"/><path d="M34 32 Q46 20 52 24 Q56 28 50 34 Q44 39 34 32 Z" fill="#E4574A" stroke="#A32C21" stroke-width="2"/><path d="M30 32 Q26 40 22 52 M34 32 Q38 40 42 52" stroke="#C8362E" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="32" cy="32" r="5.4" fill="#F2C96F" stroke="#D3A243" stroke-width="1.8"/></svg>'}
};
var ORN_KEYS = Object.keys(ORNAMENTS);
function orn(k){ return ORNAMENTS[k] || ORNAMENTS.star; }

/* 挂件外观：自定义封面优先 */
function ornFace(w){
  if (w && w.ornament === 'custom' && w.ornamentUrl) {
    return '<img src="' + esc(w.ornamentUrl) + '" alt="">';
  }
  return orn(w && w.ornament).svg;
}
function ornLabel(w){
  if (w && w.ornament === 'custom') return (w.ornamentName || '自定义礼物');
  return orn(w && w.ornament).name;
}

/* ---------------- 树 ---------------- */
var PALETTE = {
  mint:{a:'#D4F0E4', b:'#A9DCC9', c:'#7FC3AC', d:'#5AA48E', e:'#3E8070'}
};

function starPath(cx, cy, R, r, n, rot){
  var d = '';
  for (var i = 0; i < n * 2; i++){
    var rad = (rot + i * 180 / n) * Math.PI / 180;
    var rr = (i % 2) ? r : R;
    d += (i ? 'L' : 'M') + (cx + Math.cos(rad) * rr).toFixed(1) + ' ' + (cy + Math.sin(rad) * rr).toFixed(1);
  }
  return d + 'Z';
}

function topperSVG(){
  return '<g><circle cx="500" cy="132" r="96" fill="url(#starGlow)"/>' +
    '<path d="' + starPath(500, 132, 46, 19, 5, -90) + '" fill="url(#starFill)" stroke="#E0A94A" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="' + starPath(500, 132, 46, 19, 5, -90) + '" fill="none" stroke="#FFF3CE" stroke-width="1" opacity=".6"/></g>';
}

function treeSVG(){
  var p = PALETTE.mint;
  var layers = [
    {yB:1078, hw:430}, {yB:946, hw:368}, {yB:818, hw:310},
    {yB:696, hw:254}, {yB:580, hw:202}, {yB:470, hw:154}, {yB:368, hw:107}
  ];

  function branch(yTop, yB, hw){
    var waves = Math.max(4, Math.round(hw / 38));
    var d = 'M500 ' + yTop;
    d += ' C ' + (500 + hw * 0.42) + ' ' + (yTop + (yB - yTop) * 0.2) + ', ' +
                (500 + hw * 0.94) + ' ' + (yTop + (yB - yTop) * 0.52) + ', ' +
                (500 + hw) + ' ' + (yB - 14);
    var step = (2 * hw) / waves;
    for (var i = 1; i <= waves; i++){
      var xPrev = 500 + hw - step * (i - 1);
      var xCur = 500 + hw - step * i;
      var cx = (xPrev + xCur) / 2;
      var dip = (i % 2 === 0) ? 22 : 34;
      d += ' Q ' + cx.toFixed(1) + ' ' + (yB + dip) + ' ' + xCur.toFixed(1) + ' ' + (yB - 8);
    }
    d += ' C ' + (500 - hw * 0.94) + ' ' + (yTop + (yB - yTop) * 0.52) + ', ' +
                (500 - hw * 0.42) + ' ' + (yTop + (yB - yTop) * 0.2) + ', 500 ' + yTop + ' Z';
    return d;
  }

  function snowCap(yTop, yB, hw){
    var h = (yB - yTop) * 0.38;
    var yy = yTop + h;
    var waves = Math.max(4, Math.round(hw / 34));
    var d = 'M' + (500 - hw) + ' ' + yTop + ' L' + (500 + hw) + ' ' + yTop + ' L' + (500 + hw) + ' ' + yy;
    var step = (2 * hw) / waves;
    for (var i = 1; i <= waves; i++){
      var xPrev = 500 + hw - step * (i - 1);
      var xCur = 500 + hw - step * i;
      var cx = (xPrev + xCur) / 2;
      var dip = 12 + (i % 2) * 9;
      d += ' Q ' + cx.toFixed(1) + ' ' + (yy + dip) + ' ' + xCur.toFixed(1) + ' ' + yy;
    }
    return d + ' Z';
  }

  var g = '';
  var seed = 7;
  function rnd(){ seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  g += '<path d="M478 1058 H522 L530 1176 Q500 1192 470 1176 Z" fill="#5A3A28"/>';
  g += '<path d="M478 1058 H522 L524 1080 Q500 1090 476 1080 Z" fill="#4A2E1F"/>';
  g += '<ellipse cx="500" cy="1170" rx="252" ry="32" fill="#7FA0C0" opacity=".28"/>';

  layers.forEach(function(L, i){
    var yTop = L.yB - 220;
    var path = branch(yTop, L.yB, L.hw);
    var gid = 'lg' + i, cid = 'cp' + i;

    g += '<defs><linearGradient id="' + gid + '" x1="0" y1="' + yTop + '" x2="0" y2="' + L.yB + '" gradientUnits="userSpaceOnUse">' +
         '<stop offset="0" stop-color="' + p.a + '"/><stop offset=".42" stop-color="' + p.b + '"/><stop offset="1" stop-color="' + p.c + '"/></linearGradient>' +
         '<clipPath id="' + cid + '"><path d="' + path + '"/></clipPath></defs>';

    g += '<path d="' + path + '" fill="url(#' + gid + ')"/>';
    g += '<g clip-path="url(#' + cid + ')"><path d="' + path + '" fill="none" stroke="' + p.e + '" stroke-width="28" opacity=".14"/></g>';

    var inner = '';
    inner += '<path d="' + snowCap(yTop, L.yB, L.hw) + '" fill="#F8FDFF" opacity=".8"/>';

    var nDots = Math.round(L.hw / 6);
    for (var k = 0; k < nDots; k++){
      var rx = (rnd() * 2 - 1) * L.hw * 0.96;
      var ry = yTop + rnd() * (L.yB - yTop);
      var rr = 2 + rnd() * 4.6;
      inner += '<circle cx="' + (500 + rx).toFixed(1) + '" cy="' + ry.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="#FFFFFF" opacity="' + (0.5 + rnd() * 0.45).toFixed(2) + '"/>';
    }

    var nLight = Math.round(L.hw / 22) + 2;
    for (var j = 0; j < nLight; j++){
      var lx = 500 + (rnd() * 2 - 1) * L.hw * 0.92;
      var ly = yTop + 20 + rnd() * (L.yB - yTop - 24);
      inner += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="8.5" fill="#FFD98A" opacity=".26"/>';
      inner += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3" fill="#FFEDC2"/>';
    }

    g += '<g clip-path="url(#' + cid + ')">' + inner + '</g>';
    g += '<path d="' + path + '" fill="none" stroke="' + p.d + '" stroke-width="2.2" opacity=".45"/>';
  });

  function giftBox(x, y, w, h, c1, c2, rib){
    return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2"/>' +
      '<rect x="' + x + '" y="' + (y - 12) + '" width="' + w + '" height="16" rx="4" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2"/>' +
      '<rect x="' + (x + w / 2 - 7) + '" y="' + (y - 12) + '" width="14" height="' + (h + 12) + '" fill="' + rib + '" opacity=".92"/>' +
      '<path d="M' + (x + w / 2) + ' ' + (y - 12) + ' q-16 0-16-10 q0-8 8-7 q9 2 8 17 z" fill="' + rib + '"/>' +
      '<path d="M' + (x + w / 2) + ' ' + (y - 12) + ' q16 0 16-10 q0-8-8-7 q-9 2-8 17 z" fill="' + rib + '"/></g>';
  }
  g += giftBox(196, 1092, 96, 78, '#C8362E', '#8E2318', '#F0C878');
  g += giftBox(298, 1112, 70, 58, '#3F8A5C', '#2E6A45', '#F5E3B8');
  g += giftBox(690, 1096, 88, 74, '#C8362E', '#8E2318', '#F0C878');
  g += giftBox(626, 1116, 62, 54, '#2F5F8E', '#1E4468', '#F5E3B8');

  g += topperSVG();

  var defs = '<defs>' +
    '<radialGradient id="starGlow"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".78"/><stop offset="45%" stop-color="#F7C978" stop-opacity=".26"/><stop offset="100%" stop-color="#F7C978" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="starFill" x1="0" y1="86" x2="0" y2="178" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF6D8"/><stop offset="55%" stop-color="#F6CE84"/><stop offset="1" stop-color="#E3AC52"/></linearGradient>' +
    '</defs>';

  return '<svg class="tree-svg" viewBox="0 0 1000 1200" preserveAspectRatio="xMidYMax meet">' + defs + g + '</svg>';
}

/* 挂点（viewBox 1000x1200） */
var HOOKS = [
  {x:320,y:1024},{x:688,y:1040},
  {x:258,y:902},{x:500,y:930},{x:750,y:898},
  {x:296,y:782},{x:500,y:808},{x:706,y:778},
  {x:316,y:700},{x:686,y:672},
  {x:404,y:562},{x:642,y:530},
  {x:452,y:456},{x:548,y:448}
];
function hookPos(i){
  var h = HOOKS[i % HOOKS.length];
  return { left:(h.x / 10) + '%', top:(h.y / 12) + '%' };
}

/* ---------------- 雪花 ---------------- */
(function(){
  var cv = document.getElementById('snowfall');
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize(){
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }
  function build(){
    var n = Math.min(110, Math.round(W * H / 14000));
    flakes = [];
    for (var i = 0; i < n; i++){
      flakes.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.8 + Math.random() * 2.6, s: 0.25 + Math.random() * 0.85,
        a: 0.25 + Math.random() * 0.6, w: Math.random() * Math.PI * 2,
        ws: 0.4 + Math.random() * 1.1
      });
    }
  }
  function tick(){
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++){
      var f = flakes[i];
      f.y += f.s;
      f.w += 0.008;
      f.x += Math.sin(f.w) * f.ws * 0.55;
      if (f.y > H + 6){ f.y = -6; f.x = Math.random() * W; }
      if (f.x < -10) f.x = W + 8;
      if (f.x > W + 10) f.x = -8;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + f.a + ')';
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  window.addEventListener('resize', resize);
  resize();
  tick();
})();

/* ---------------- 状态 ---------------- */
var STATE = { treeNo:'Dininghallrests', total:0, pinned:[], hang:[] };
var treeInner = document.getElementById('treeInner');
var sideL = document.getElementById('sideL');
var sideR = document.getElementById('sideR');
var strip = document.getElementById('strip');
var modalRoot = document.getElementById('modalRoot');
var mqWide = window.matchMedia('(min-width:880px)');

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c];
  });
}

var toastTimer = null;
function toast(msg){
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 2200);
}

function closeModal(){
  modalRoot.innerHTML = '';
  document.body.classList.remove('dimmed');
}
function bindClose(){
  var mdl = document.getElementById('mdl');
  var cls = document.getElementById('cls');
  if (!mdl) return;
  if (cls) cls.addEventListener('click', closeModal);
  mdl.addEventListener('click', function(e){ if (e.target === mdl) closeModal(); });
}

/* ---------------- 渲染：树 ---------------- */
function renderTree(){
  treeInner.innerHTML = treeSVG() + '<div class="orn-layer" style="position:absolute;inset:0"></div>';
  var layer = treeInner.querySelector('.orn-layer');
  var list = STATE.hang || [];

  if (!list.length){
    var tip = document.createElement('div');
    tip.style.cssText = 'position:absolute;left:50%;top:72%;transform:translate(-50%,-50%);text-align:center;width:76%;font-size:12px;color:rgba(255,255,255,.7);line-height:1.85;text-shadow:0 2px 10px rgba(0,0,0,.45)';
    tip.innerHTML = '还没有人挂东西<br>你可以当第一个';
    layer.appendChild(tip);
    return;
  }

  var more = list.length > HOOK_LIMIT;
  var shown = list.slice(0, more ? HOOK_LIMIT - 1 : HOOK_LIMIT);

  shown.forEach(function(w, i){
    var pos = hookPos(i);
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'orn';
    el.style.left = pos.left;
    el.style.top = pos.top;
    el.style.animationDelay = (i * 45) + 'ms';
    el.innerHTML = '<span class="orn-disc">' + ornFace(w) + '</span>' +
                   '<span class="orn-name">' + esc(w.name) + '</span>';
    el.addEventListener('click', function(){ toast('「' + w.name + '」挂的' + ornLabel(w)); });
    layer.appendChild(el);
  });

  if (more){
    var p2 = hookPos(HOOK_LIMIT - 1);
    var extra = document.createElement('button');
    extra.type = 'button';
    extra.className = 'orn more';
    extra.style.left = p2.left;
    extra.style.top = p2.top;
    extra.innerHTML = '<span class="orn-disc">+' + (list.length - shown.length) + '</span>';
    extra.addEventListener('click', function(){ toast('树上已经挂了 ' + list.length + ' 份'); });
    layer.appendChild(extra);
  }
}

/* ---------------- 渲染：挂出来的信 ---------------- */
function cardEl(w, i, flat){
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'letter-card';
  if (!flat){
    b.style.setProperty('--rot', (i % 2 ? 1.8 : -1.8) + 'deg');
    b.style.setProperty('--dur', (6.4 + (i % 3) * 1.4) + 's');
    b.style.setProperty('--del', (-i * 1.2) + 's');
  }
  var pic = w.image ? '<div class="lc-pic"><img src="' + esc(w.image) + '" alt="" loading="lazy"></div>' : '';
  b.innerHTML =
    '<span class="pin"><svg viewBox="0 0 24 24" fill="#B9843A"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg></span>' +
    '<div class="lc-from"><span class="lc-orn">' + ornFace(w) + '</span><b>' + esc(w.name) + '</b><span>· ' + ornLabel(w) + '</span></div>' +
    '<div class="lc-body">' + esc(w.text) + '</div>' + pic +
    '<div class="lc-foot">' + esc(String(w.time || '').slice(0, 10)) + '</div>';
  b.addEventListener('click', function(){ openLetter(w); });
  return b;
}

function renderPinned(){
  var list = (STATE.pinned || []).slice(0, MAX_CARDS);
  sideL.innerHTML = '';
  sideR.innerHTML = '';
  strip.innerHTML = '';

  if (!list.length){
    strip.innerHTML = '<div class="strip-empty">还没有挂出来的，你可以当第一个</div>';
    return;
  }
  if (mqWide.matches){
    list.forEach(function(w, i){ (i % 2 ? sideR : sideL).appendChild(cardEl(w, i)); });
  } else {
    list.forEach(function(w, i){ strip.appendChild(cardEl(w, i, true)); });
  }
}

/* ---------------- 弹层：读信 ---------------- */
function openLetter(w){
  var pic = w.image ? '<div class="letter-pic"><img src="' + esc(w.image) + '" alt=""></div>' : '';
  document.body.classList.add('dimmed');
  modalRoot.innerHTML =
    '<div class="modal" id="mdl"><div class="modal-card">' +
      '<div class="letter">' +
        '<div class="letter-head">' +
          '<div class="letter-disc">' + ornFace(w) + '</div>' +
          '<div class="letter-from">来自<b>' + esc(w.name) + '</b></div>' +
        '</div>' +
        '<div class="letter-body">' + esc(w.text) + '</div>' + pic +
        '<div class="letter-foot"><span class="letter-tag">挂了 ' + ornLabel(w) + '</span>' +
          '<span>' + esc(String(w.time || '').slice(0, 10)) + '</span></div>' +
      '</div>' +
      '<button class="btn modal-close" id="cls">关上</button>' +
    '</div></div>';
  bindClose();
}

/* ---------------- 图片：压缩 + 上传 ---------------- */
function compressImage(file, maxW, quality){
  return new Promise(function(resolve, reject){
    var reader = new FileReader();
    reader.onload = function(e){
      var img = new Image();
      img.onload = function(){
        var w = img.width, h = img.height;
        if (w > maxW){ h = Math.round(h * maxW / w); w = maxW; }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality).split(',')[1]);
      };
      img.onerror = function(){ reject(new Error('图片读不出来')); };
      img.src = e.target.result;
    };
    reader.onerror = function(){ reject(new Error('文件读取失败')); };
    reader.readAsDataURL(file);
  });
}
async function uploadImage(file, maxW, quality){
  var b64 = await compressImage(file, maxW, quality);
  var res = await fetch(API + '/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: b64, filename: 'tree-' + Date.now() + '.jpg' }),
    signal: AbortSignal.timeout(120000)
  });
  var d = await res.json();
  if (!d.success) throw new Error(d.error || '上传失败');
  return d.url;
}

/* ---------------- 弹层：写祝福 ---------------- */
function openSheet(){
  document.body.classList.add('dimmed');
  modalRoot.innerHTML =
    '<div class="modal sheet-modal" id="mdl"><div class="modal-card"><div class="sheet" id="sheet">' +
      '<div class="sheet-grip"></div>' +
      '<h2 class="sheet-title">挂一份祝福上去</h2>' +

      '<div class="ff"><input class="in" id="inpName" maxlength="' + MAX_NAME + '" placeholder=" " autocomplete="off"><label for="inpName">你的昵称</label></div>' +

      '<div class="field-label">礼物</div>' +
      '<div class="orn-picker" id="ornPicker"></div>' +

      '<button class="custom-entry" id="customEntry" type="button">' +
        '<span class="ce-ico" id="ceIco">＋</span>' +
        '<span class="ce-txt" id="ceTxt">自定义礼物</span>' +
        '<span class="ce-arrow">▾</span>' +
      '</button>' +

      '<div class="custom-box" id="customBox">' +
        '<div class="ff"><input class="in" id="inpOrnName" maxlength="' + MAX_ORN_NAME + '" placeholder=" " autocomplete="off"><label for="inpOrnName">礼物名</label></div>' +
        '<label class="up-btn" id="coverBtn">＋ 礼物封面<input type="file" id="coverInput" accept="image/*" hidden></label>' +
        '<div class="up-prev" id="coverPrev" style="margin-top:10px"></div>' +
      '</div>' +

      '<div class="ff"><textarea class="in" id="inpText" maxlength="' + MAX_MSG + '" placeholder=" "></textarea><label for="inpText">想说的话</label></div>' +
      '<div class="counter"><span id="cntTxt">0</span>/' + MAX_MSG + '</div>' +

      '<label class="up-btn" id="shotBtn">＋ 附图<input type="file" id="shotInput" accept="image/*" hidden></label>' +
      '<div class="up-prev" id="shotPrev" style="margin-top:10px"></div>' +

      '<button class="btn btn-primary" id="sendBtn" style="margin-top:16px">挂到树上</button>' +
    '</div></div></div>';

  var picker = document.getElementById('ornPicker');
  var entry = document.getElementById('customEntry');
  var box = document.getElementById('customBox');
  var ceIco = document.getElementById('ceIco');
  var ceTxt = document.getElementById('ceTxt');
  var inpOrnName = document.getElementById('inpOrnName');
  var picked = 'snowflake';
  var coverUrl = '';
  var shotUrl = '';

  function refreshPicker(){
    picker.innerHTML = '';
    ORN_KEYS.forEach(function(k){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'orn-pick' + (k === picked ? ' on' : '');
      b.innerHTML = '<span class="disc">' + ORNAMENTS[k].svg + '</span><span>' + ORNAMENTS[k].name + '</span>';
      b.addEventListener('click', function(){ picked = k; refreshAll(); });
      picker.appendChild(b);
    });
  }

  function refreshCustom(){
    var on = picked === 'custom';
    entry.classList.toggle('on', on);
    box.classList.toggle('open', on);
    ceIco.innerHTML = coverUrl ? '<img src="' + esc(coverUrl) + '" alt="">' : '＋';
    ceTxt.textContent = inpOrnName.value.trim() || '自定义礼物';

    var b = document.getElementById('coverPrev');
    b.innerHTML = '';
    if (!coverUrl) return;
    var d = document.createElement('div');
    d.className = 'pv';
    d.innerHTML = '<img src="' + esc(coverUrl) + '" alt=""><button type="button">×</button>';
    d.title = '礼物封面';
    d.querySelector('button').addEventListener('click', function(){
      coverUrl = '';
      refreshCustom();
    });
    b.appendChild(d);
  }

  function refreshShot(){
    var b = document.getElementById('shotPrev');
    b.innerHTML = '';
    if (!shotUrl) return;
    var d = document.createElement('div');
    d.className = 'pv';
    d.innerHTML = '<img src="' + esc(shotUrl) + '" alt=""><button type="button">×</button>';
    d.title = '附图';
    d.querySelector('button').addEventListener('click', function(){
      shotUrl = '';
      refreshShot();
    });
    b.appendChild(d);
  }

  function refreshAll(){
    refreshPicker();
    refreshCustom();
  }

  entry.addEventListener('click', function(){
    picked = (picked === 'custom') ? 'snowflake' : 'custom';
    refreshAll();
  });

  inpOrnName.addEventListener('input', function(){
    ceTxt.textContent = inpOrnName.value.trim() || '自定义礼物';
  });

  function wireUpload(inputId, btnId, maxW, q, onDone){
    var input = document.getElementById(inputId);
    var btn = document.getElementById(btnId);
    input.addEventListener('change', async function(e){
      var f = e.target.files && e.target.files[0];
      input.value = '';
      if (!f) return;
      if (f.type.indexOf('image/') !== 0){ toast('只能传图片'); return; }
      btn.classList.add('busy');
      var old = btn.innerHTML;
      btn.textContent = '传…';
      try {
        var url = await uploadImage(f, maxW, q);
        onDone(url);
      } catch (err){
        toast(err.message || '上传失败');
      } finally {
        btn.classList.remove('busy');
        btn.innerHTML = old;
      }
    });
  }

  wireUpload('coverInput', 'coverBtn', 360, 0.82, function(url){
    coverUrl = url;
    picked = 'custom';
    refreshAll();
  });
  wireUpload('shotInput', 'shotBtn', 760, 0.72, function(url){
    shotUrl = url;
    refreshShot();
  });

  var inpText = document.getElementById('inpText');
  var cntTxt = document.getElementById('cntTxt');
  inpText.addEventListener('input', function(){ cntTxt.textContent = inpText.value.length; });

  document.getElementById('sendBtn').addEventListener('click', function(){
    submitWish(this, picked, coverUrl, shotUrl, inpOrnName.value.trim());
  });

  refreshAll();
  refreshShot();

  bindClose();
  setTimeout(function(){ try{ inpNameFocus(); }catch(e){} }, 420);
  function inpNameFocus(){
    var n = document.getElementById('inpName');
    if (n) n.focus();
  }
}

function submitWish(btn, ornament, ornamentUrl, image, ornamentName){

  var nameEl = document.getElementById('inpName');
  var textEl = document.getElementById('inpText');
  if (!textEl) return;
  var text = textEl.value.trim();
  if (!text && !image){ toast('总得写句话吧'); textEl.focus(); return; }

  btn.disabled = true;
  btn.textContent = '挂上去…';

  fetch(API + '/api/xmas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: nameEl ? nameEl.value.trim() : '',
      text: text,
      ornament: ornament,
      ornamentUrl: ornament === 'custom' ? ornamentUrl : '',
      ornamentName: ornament === 'custom' ? (ornamentName || '') : '',
      image: image || ''
    })
  }).then(function(r){
    return r.json().then(function(d){ return { r: r, d: d }; });
  }).then(function(res){
    if (!res.d || !res.d.ok) throw new Error((res.d && res.d.error) || '没挂上，稍后再试');
    showDone();
  }).catch(function(e){
    btn.disabled = false;
    btn.textContent = '挂到树上';
    toast(e.message || '没挂上，稍后再试');
  });
}

function showDone(){
  var sheet = document.getElementById('sheet');
  if (!sheet) return;
  sheet.innerHTML =
    '<div class="done-box">' +
      '<div class="done-badge"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#E9B45F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></div>' +
      '<h2>挂上去啦</h2>' +
      '<p>收到了。</p>' +
      '<button class="btn btn-primary" id="againBtn">再挂一条</button>' +
      '<button class="btn btn-ghost modal-close" id="cls">关上</button>' +
    '</div>';
  document.getElementById('againBtn').addEventListener('click', openSheet);
  bindClose();
  load();
}

/* ---------------- 数据 ---------------- */
function applyState(){
  renderTree();
  renderPinned();
}

function load(){
  fetch(API + '/api/xmas', { cache: 'no-store' })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (!d || !d.ok) throw new Error('bad');
      STATE = d;
      applyState();
    })
    .catch(function(){
      applyState();
      toast('树暂时没连上，刷新一下试试');
    });
}

/* ---------------- 绑定 ---------------- */
document.getElementById('openBtn').addEventListener('click', openSheet);

document.addEventListener('keydown', function(e){
  if (e.key === 'Escape') closeModal();
});

if (mqWide.addEventListener) mqWide.addEventListener('change', renderPinned);
else if (mqWide.addListener) mqWide.addListener(renderPinned);

load();

})();
