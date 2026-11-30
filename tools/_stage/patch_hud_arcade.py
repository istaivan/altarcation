"""One-off (sitting 5): the arcade layer's pictures in live/src/hud.js (title hero cards, key caps, the status strip)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(ROOT, "live", "src", "hud.js")
s = open(p, encoding="utf-8").read()
rep = [
 # two more weapons, and the arcade's own pictograms
 ("""      if (i === 3) { g.beginPath(); g.moveTo(-s * 0.1, -s * 0.5); g.lineTo(s * 0.15, -s * 0.05); g.lineTo(-s * 0.02, -s * 0.02); g.lineTo(s * 0.1, s * 0.5); g.lineTo(-s * 0.15, s * 0.05); g.lineTo(s * 0.02, s * 0.02); g.closePath(); g.fill(); }
      g.restore();
    },""",
  """      if (i === 3) { g.beginPath(); g.moveTo(-s * 0.1, -s * 0.5); g.lineTo(s * 0.15, -s * 0.05); g.lineTo(-s * 0.02, -s * 0.02); g.lineTo(s * 0.1, s * 0.5); g.lineTo(-s * 0.15, s * 0.05); g.lineTo(s * 0.02, s * 0.02); g.closePath(); g.fill(); }
      if (i === 4) { g.fillRect(-s * 0.45, -s * 0.07, s * 0.6, s * 0.14); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(s * 0.15, 0); g.quadraticCurveTo(s * 0.4, -s * 0.3, s * 0.5, 0); g.quadraticCurveTo(s * 0.4, s * 0.3, s * 0.15, 0); g.fill(); }
      if (i === 5) { for (const dx of [-0.22, 0, 0.22]) { g.save(); g.translate(dx * s, 0); g.scale(0.6, 1); g.beginPath(); g.moveTo(-s * 0.1, -s * 0.5); g.lineTo(s * 0.15, -s * 0.05); g.lineTo(-s * 0.02, -s * 0.02); g.lineTo(s * 0.1, s * 0.5); g.lineTo(-s * 0.15, s * 0.05); g.lineTo(s * 0.02, s * 0.02); g.closePath(); g.fill(); g.restore(); } }
      g.restore();
    },
    // v0.95 the arcade layer (arcade.js): each a picture, never a word
    gorgon(x, y, s) { g.save(); g.fillStyle = '#d2b45a'; g.beginPath(); g.arc(x, y, s * 0.42, 0, 6.283); g.fill(); g.strokeStyle = '#3c6a2e'; g.lineWidth = Math.max(1, s * 0.07); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4); g.quadraticCurveTo(x + Math.cos(a + 0.4) * s * 0.62, y + Math.sin(a + 0.4) * s * 0.62, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7); g.stroke(); } g.fillStyle = '#2a1f12'; g.beginPath(); g.arc(x - s * 0.14, y - s * 0.06, s * 0.06, 0, 6.283); g.arc(x + s * 0.14, y - s * 0.06, s * 0.06, 0, 6.283); g.fill(); g.fillRect(x - s * 0.15, y + s * 0.15, s * 0.3, s * 0.06); g.restore(); },
    pot(x, y, s) { g.save(); g.fillStyle = '#a4552a'; g.beginPath(); g.arc(x, y + s * 0.08, s * 0.3, 0, 6.283); g.fill(); g.fillRect(x - s * 0.08, y - s * 0.35, s * 0.16, s * 0.2); g.fillStyle = '#ff8a2a'; g.beginPath(); g.ellipse(x, y - s * 0.42, s * 0.08, s * 0.14, 0, 0, 6.283); g.fill(); g.restore(); },
    bkey(x, y, s) { g.save(); g.strokeStyle = '#c99040'; g.lineWidth = Math.max(1.5, s * 0.1); g.beginPath(); g.arc(x - s * 0.22, y, s * 0.16, 0, 6.283); g.moveTo(x - s * 0.06, y); g.lineTo(x + s * 0.42, y); g.moveTo(x + s * 0.3, y); g.lineTo(x + s * 0.3, y + s * 0.16); g.moveTo(x + s * 0.4, y); g.lineTo(x + s * 0.4, y + s * 0.12); g.stroke(); g.restore(); },
    piece(x, y, s, has) { g.save(); g.globalAlpha = has ? 1 : 0.22; g.fillStyle = '#ffd75a'; g.beginPath(); g.moveTo(x - s * 0.08, y - s * 0.4); g.lineTo(x + s * 0.12, y - s * 0.04); g.lineTo(x - s * 0.02, y); g.lineTo(x + s * 0.08, y + s * 0.4); g.lineTo(x - s * 0.12, y + s * 0.04); g.lineTo(x + s * 0.02, y); g.closePath(); g.fill(); g.restore(); },
    coin(x, y, s) { g.save(); g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(x, y, s * 0.36, 0, 6.283); g.fill(); g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#7a5a20'; g.beginPath(); g.ellipse(x, y + s * 0.02, s * 0.12, s * 0.16, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(x - s * 0.06, y - s * 0.08, s * 0.035, 0, 6.283); g.arc(x + s * 0.06, y - s * 0.08, s * 0.035, 0, 6.283); g.fillStyle = '#f2dc8a'; g.fill(); g.restore(); },
    amulet(id, x, y, s) { g.save(); g.lineWidth = Math.max(1.5, s * 0.1);
      if (id === 'gyges') { g.strokeStyle = '#ffd75a'; g.beginPath(); g.arc(x, y, s * 0.3, 0, 6.283); g.stroke(); g.setLineDash([2, 3]); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x, y, s * 0.48, 0, 6.283); g.stroke(); }
      else if (id === 'lion') { g.fillStyle = '#c69a4a'; g.beginPath(); g.arc(x, y, s * 0.36, 0, 6.283); g.fill(); g.fillStyle = '#8a5a2a'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.38, y + Math.sin(a) * s * 0.38, s * 0.09, 0, 6.283); g.fill(); } }
      else if (id === 'mirror') { g.fillStyle = '#dfe8ee'; g.beginPath(); g.arc(x, y, s * 0.4, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x - s * 0.12, y - s * 0.12, s * 0.08, s * 0.18, 0.7, 0, 6.283); g.fill(); }
      else { g.fillStyle = '#8fb04a'; g.beginPath(); g.moveTo(x - s * 0.4, y - s * 0.3); g.quadraticCurveTo(x, y + s * 0.6, x + s * 0.4, y - s * 0.3); g.closePath(); g.fill(); pict.gorgon(x, y - s * 0.02, s * 0.36); }
      g.restore(); },
    wing(x, y, s, frac = 1) { g.save(); for (let i = 0; i < 6; i++) { g.globalAlpha = i / 6 < frac ? 1 : 0.15; g.fillStyle = '#f0ead8'; g.beginPath(); g.ellipse(x - s * 0.3 + i * s * 0.12, y - i * s * 0.05, s * 0.07, s * 0.3, -0.5, 0, 6.283); g.fill(); } g.restore(); },
    horse(x, y, s) { g.save(); g.fillStyle = '#c8a070'; g.beginPath(); g.moveTo(x - s * 0.3, y + s * 0.35); g.quadraticCurveTo(x - s * 0.2, y - s * 0.3, x + s * 0.1, y - s * 0.4); g.lineTo(x + s * 0.38, y - s * 0.15); g.lineTo(x + s * 0.3, y - s * 0.02); g.lineTo(x + s * 0.05, y - s * 0.12); g.quadraticCurveTo(x + s * 0.05, y + s * 0.2, x + s * 0.15, y + s * 0.35); g.closePath(); g.fill(); g.restore(); },
    pig(x, y, s) { g.save(); g.fillStyle = '#e8a0a8'; g.beginPath(); g.ellipse(x, y, s * 0.42, s * 0.3, 0, 0, 6.283); g.fill(); g.fillStyle = '#b0606a'; g.beginPath(); g.ellipse(x - s * 0.12, y, s * 0.06, s * 0.1, 0, 0, 6.283); g.ellipse(x + s * 0.12, y, s * 0.06, s * 0.1, 0, 0, 6.283); g.fill(); g.restore(); },
    helmet(x, y, s) { g.save(); g.fillStyle = '#b5803a'; g.beginPath(); g.arc(x, y, s * 0.32, Math.PI, 0); g.lineTo(x + s * 0.32, y + s * 0.3); g.lineTo(x + s * 0.1, y + s * 0.3); g.lineTo(x + s * 0.1, y + s * 0.05); g.lineTo(x - s * 0.1, y + s * 0.05); g.lineTo(x - s * 0.1, y + s * 0.3); g.lineTo(x - s * 0.32, y + s * 0.3); g.closePath(); g.fill(); g.fillStyle = '#d24a2a'; g.fillRect(x - s * 0.04, y - s * 0.55, s * 0.08, s * 0.25); g.restore(); },
    foot(x, y, s) { g.save(); g.fillStyle = '#efe3c6'; g.beginPath(); g.ellipse(x, y, s * 0.18, s * 0.42, 0.9, 0, 6.283); g.fill(); g.restore(); },"""),
 # title: the four heroes as cards, and the new key caps
 ("""    // best run: its sigils and its abacus""",
  """    // v0.95 the four heroes: cards of the works' own figures, the chosen one lit; left/right or 1-4 chooses
    { const HERO = ['hero_heracles', 'hero_penthesilea', 'hero_medea', 'hero_atalanta'], cw = Math.min(120, W / 10), chh = cw * 1.3, hy = Hh * 0.43;
      HERO.forEach((id, i) => { const x = W / 2 + (i - 1.5) * (cw + 18), on = (H.heroIdx || 0) === i;
        g.save(); roundRect(x - cw / 2, hy, cw, chh, 8); g.fillStyle = on ? 'rgba(216,180,90,0.35)' : 'rgba(20,14,8,0.55)'; g.fill(); g.lineWidth = on ? 3 : 1; g.strokeStyle = on ? '#ffd76a' : 'rgba(239,227,198,0.4)'; g.stroke(); g.clip();
        const sp = art.sprites && art.sprites.get(id), img = sp && sp.tex.image;
        if (img && img.width) { const k = Math.min((cw - 8) / img.width, (chh - 8) / img.height); g.drawImage(img, x - img.width * k / 2, hy + chh - 4 - img.height * k, img.width * k, img.height * k); }
        else drawGlyph(g, ['eagle', 'amazon', 'snake', 'centaur'][i], x, hy + chh / 2, cw * 0.7);
        g.restore(); });
      keycap('←', W / 2 - 2 * (cw + 18) - 10, hy + chh / 2, 26); keycap('→', W / 2 + 2 * (cw + 18) + 10, hy + chh / 2, 26); }
    // the arcade layer's keys: Q the Gorgon's head, F a fire-pot, C a kick, X the wings, 5-6 the new weapons
    { const ay = Hh * 0.875, st2 = Math.min(110, W / 9); let ax = W / 2 - st2 * 2;
      keycap('Q', ax - 14, ay, 24); pict.gorgon(ax + 16, ay, 26); ax += st2;
      keycap('F', ax - 14, ay, 24); pict.pot(ax + 14, ay, 26); ax += st2;
      keycap('C', ax - 14, ay, 24); pict.foot(ax + 14, ay, 26); ax += st2;
      keycap('X', ax - 14, ay, 24); pict.wing(ax + 18, ay, 28); ax += st2;
      ['5', '6'].forEach((k, i) => { keycap(k, ax - 20 + i * 28, ay, 24); pict.weapon(4 + i, ax - 20 + i * 28, ay + 28, 18); }); }
    // best run: its sigils and its abacus"""),
 # status strip and washes
 ("""    // medals: one gold sigil per work cleared""",
  """    // v0.95 the arcade strip (top left, under the medals): hero, Gorgon heads, pots, bronze keys, the six pieces, coins
    { const P2 = G.player, y0 = 70, sz = 22; let x = 18;
      const hs = art.sprites && P2.hero && art.sprites.get(P2.hero.art), himg = hs && hs.tex.image;
      g.fillStyle = 'rgba(20,14,8,0.5)'; g.fillRect(8, y0 - 18, 46, 56);
      if (himg && himg.width) { const k = Math.min(42 / himg.width, 52 / himg.height); g.drawImage(himg, 31 - himg.width * k / 2, y0 + 36 - himg.height * k, himg.width * k, himg.height * k); }
      x = 66;
      const row = (n, drawOne, cap = 9) => { for (let i = 0; i < Math.min(cap, n); i++) drawOne(x + i * (sz * 0.7), y0); if (n > 0) x += Math.min(cap, n) * sz * 0.7 + 10; };
      row(P2.gorgon || 0, (a, b) => pict.gorgon(a, b, sz));
      row(P2.pots || 0, (a, b) => pict.pot(a, b, sz));
      row(P2.bkeys || 0, (a, b) => pict.bkey(a, b, sz));
      if ((P2.pieces || []).length || P2.cyclT) { for (let i = 1; i <= 6; i++) pict.piece(x + (i - 1) * 11, y0, sz, (P2.pieces || []).includes(i) || P2.cyclT > G.t); x += 76; }
      // coins: a small abacus of owl coins (one coin per unit, a gold bar per five)
      if (P2.coins) { pict.coin(x, y0, sz); const fives = Math.floor(P2.coins / 5), ones = P2.coins % 5; for (let i = 0; i < fives; i++) { g.fillStyle = '#d9b44a'; g.fillRect(x + 14 + i * 7, y0 - 9, 5, 18); } for (let i = 0; i < ones; i++) { g.fillStyle = '#f2dc8a'; g.beginPath(); g.arc(x + 18 + fives * 7 + i * 7, y0, 2.6, 0, 6.283); g.fill(); } x += 30 + fives * 7 + ones * 7; }
      // second row: amulet with its time as a ring, wax of the wings, the horses' wind, the comrades
      const y1 = y0 + 34; let x2 = 66;
      if (P2.amulet && P2.amulet.until > G.t) { pict.amulet(P2.amulet.id, x2, y1, sz); const k = (P2.amulet.until - G.t) / 22; g.strokeStyle = '#ffd76a'; g.lineWidth = 2.5; g.beginPath(); g.arc(x2, y1, sz * 0.62, -1.57, -1.57 + k * 6.283); g.stroke(); x2 += 34; }
      if (P2.wings) { pict.wing(x2 + 10, y1, sz * 1.2, (P2.wax || 0) / 100); x2 += 42; }
      if (P2.chariot) { pict.horse(x2, y1, sz); g.fillStyle = 'rgba(239,227,198,0.25)'; g.fillRect(x2 + 14, y1 - 3, 40, 6); g.fillStyle = P2.chariot.stam > 0.25 ? '#9fd86a' : '#d24a2a'; g.fillRect(x2 + 14, y1 - 3, 40 * P2.chariot.stam, 6); x2 += 64; }
      const allies = G.arcade ? G.arcade.allies.filter((a) => !a.dead).length : 0; for (let i = 0; i < allies; i++) pict.helmet(x2 + i * 18, y1, sz * 0.9);
    }
    // Circe's swine: the world through a pig's pink haze, a snout in the corner; Medusa's gaze greys the edges
    if (G.player.pig > G.t) { g.fillStyle = 'rgba(232,150,170,0.22)'; g.fillRect(0, 0, W, H.barH ? Hh - H.barH() : Hh); pict.pig(W / 2, 70, 60); }
    if (G.player.stoneT > 0) { g.fillStyle = `rgba(150,150,150,${Math.min(0.6, G.player.stoneT * 0.5)})`; g.fillRect(0, 0, W, Hh); }
    if (G.gorgonT > G.t) { g.globalAlpha = Math.min(1, (G.gorgonT - G.t) * 2); pict.gorgon(W / 2, Hh * 0.38, Math.min(W, Hh) * 0.35); g.globalAlpha = 1; }
    // medals: one gold sigil per work cleared"""),
 ("    amphora(cx(5), cy, bh * 0.8, Math.max(0, P.hp) / 100);",
  "    amphora(cx(5), cy, bh * 0.8, Math.min(1, Math.max(0, P.hp) / 100));\n    if (P.hp > 100) { g.fillStyle = 'rgba(255,215,106,0.85)'; for (let i = 0; i < Math.min(5, Math.ceil((P.hp - 100) / 10)); i++) { g.beginPath(); g.arc(cx(5) + bh * 0.3, cy + bh * 0.3 - i * bh * 0.12, bh * 0.045, 0, 6.283); g.fill(); } }   // overfed: drops above the brim"),
 ("    const ammo = [null, 'sling', 'bow', 'bolt'][wi];",
  "    const ammo = [null, 'sling', 'bow', 'bolt', 'pitch', null][wi];"),
 ("    for (let i = 0; i < 4; i++) pict.weapon(i, cx(7) + (i - 1.5) * cell * 0.22, by + bh - pad * 2.2, bh * 0.22, P.owned[i] ? (i === wi ? '#ffd76a' : '#efe3c6') : 'rgba(239,227,198,0.2)');",
  "    for (let i = 0; i < 6; i++) pict.weapon(i, cx(7) + (i - 2.5) * cell * 0.17, by + bh - pad * 2.2, bh * 0.2, P.owned[i] ? (i === wi ? '#ffd76a' : '#efe3c6') : 'rgba(239,227,198,0.2)');"),
]
for a, b in rep:
    assert s.count(a) == 1, "MISSING: " + a[:80]
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("hud wired")
