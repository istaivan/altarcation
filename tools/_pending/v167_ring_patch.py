import re


def edit(p, a, b):
    s = open(p, encoding='utf-8').read()
    assert s.count(a) == 1, (p, a[:60])
    open(p, 'w', encoding='utf-8', newline='\n').write(s.replace(a, b))


# 1. the ring closes through the title when the deck was opened from a run
edit('live/src/main.js', """    const dir = (code === 'ArrowRight' || code === 'ArrowDown' || code === 'Space') ? 1 : (code === 'ArrowLeft' || code === 'ArrowUp') ? -1 : 0;
    if (!dir) return;
""", """    const dir = (code === 'ArrowRight' || code === 'ArrowDown' || code === 'Space') ? 1 : (code === 'ArrowLeft' || code === 'ArrowUp') ? -1 : 0;
    if (!dir) return;
    // v1.67 (Douglas: the pages opened from pause were not a full ring; the title was missing after the line-count page):
    // from a run, stepping past the last page, or back past the first, reaches the TITLE, for a fresh game. A run kept
    // on a tablet is kept once more, silently (quitKeep, as when the window closes); an unkept run ends, as on the title.
    if (S.briefBack !== 'TITLE' && ((dir > 0 && (S.briefI | 0) === BRIEF.length - 1) || (dir < 0 && (S.briefI | 0) === 0))) {
      stopCount(); quitKeep(); S.sfx.play('page_turn'); toTitle().catch(failBoot); return;
    }
""")
edit('live/src/main.js', """    S.hud.drawBrief(S.briefI | 0, onCountPage()""", """    S.hud.briefRing = back !== 'TITLE';
    S.hud.drawBrief(S.briefI | 0, onCountPage()""")
# 2. the page row shows the title as one more dot (a ring, as on the title deck) at the far right
edit('live/src/hud.js', """    for (let k = 0; k < BRIEF.length; k++) {
      g.fillStyle = k === (i | 0) ? '#ffd76a' : 'rgba(239,227,198,0.35)';
      g.beginPath(); g.arc(cx + (k - (BRIEF.length - 1) / 2) * 16, dotY, k === (i | 0) ? 4.5 : 2.6, 0, 6.283); g.fill();
    }""", """    const m = BRIEF.length + (H.briefRing ? 1 : 0);
    for (let k = 0; k < m; k++) {
      const dx = cx + (k - (m - 1) / 2) * 16;
      if (k === BRIEF.length) {   // v1.67: the title, one step on (or one back): a ring with a dot, as on the title deck
        g.strokeStyle = 'rgba(239,227,198,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(dx, dotY, 4.5, 0, 6.283); g.stroke();
        g.fillStyle = 'rgba(239,227,198,0.6)'; g.beginPath(); g.arc(dx, dotY, 1.6, 0, 6.283); g.fill();
        continue;
      }
      g.fillStyle = k === (i | 0) ? '#ffd76a' : 'rgba(239,227,198,0.35)';
      g.beginPath(); g.arc(dx, dotY, k === (i | 0) ? 4.5 : 2.6, 0, 6.283); g.fill();
    }""")
# 3. the nudge probe (a ship gate) proves it: pause, T, back past the first page -> the title
edit('tools/probe_nudge.mjs', """clearTimeout(watchdog);
await browser.close(); server.close();""", """// v1.67 THE RING FROM PAUSE: pause, open the pages, step back past the first one -> the title
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await page.keyboard.press('KeyT'); await page.waitForTimeout(400);
const inBrief = await page.evaluate(() => window.ALTARCATION.S.state + ':' + window.ALTARCATION.S.briefBack);
await page.keyboard.press('ArrowLeft');
const home = await waitFor(() => window.ALTARCATION.S.state === 'TITLE', 30000);
if (!home) fail.push('pause pages do not ring to the title: ' + inBrief + ' -> ' + await page.evaluate(() => window.ALTARCATION.S.state));
clearTimeout(watchdog);
await browser.close(); server.close();""")
s = open('live/version.js', encoding='utf-8').read(); open('live/version.js', 'w', encoding='utf-8', newline='\n').write(s.replace("VERSION = '1.66'", "VERSION = '1.67'"))
edit('package.json', '"version": "1.66.0"', '"version": "1.67.0"')
s = open('package-lock.json', encoding='utf-8').read(); s = re.sub(r'("name": "altarcation",\s*\n\s*"version": )"1\.66\.0"', r'\1"1.67.0"', s); open('package-lock.json', 'w', encoding='utf-8', newline='\n').write(s)
edit('spoilers.txt', "Version 1.66. Keep this file current", "Version 1.67. Keep this file current")
edit('spoilers.txt', "THE MUSIC BAR'S TEXT FITS (v1.66).", """THE PAGES FROM PAUSE ARE A RING (v1.67). Pause, press T, and the arrows walk the pages; past the line-count page (or
back past the first) comes the TITLE, shown as a ring-dot at the right end of the page row. Arriving there leaves the
run for a fresh game; a run kept on a tablet is kept once more first, silently.

THE MUSIC BAR'S TEXT FITS (v1.66).""")
edit('ROADMAP.md', "## Interaction log\n\n", """## Interaction log

### 2026-11-06 — v1.67 (Claude Opus 5.5): the pages from pause close their ring through the title

**Version arithmetic:** 1.66 + **0.01** = 1.67. Douglas: "from the pause menu you can't directly get back to the title
screen to restart a full new game ... your progression of splash screens accessible from pause ... LACKS the title
screen again after the line-count at far-right so it isn't cyclical or rotary fully". From a run, the page arrows now
step past the line-count page (or back past the first) to the TITLE; the page row draws it as a ring-dot at the right;
a bound journey is kept silently first (`quitKeep`). Proven in `tools/probe_nudge.mjs` (pause, T, back -> TITLE).

""")
print('ring patch applied')
