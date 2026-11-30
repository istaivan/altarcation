// chronicle.js: v2.00 THE EIGHTFOLD OIKOUMENE CHRONICLE (8 Mythic Story Acts x 8 Milestones = 64 Plot Seals).
// Pure module (no Three.js, no DOM) — drives both the zero-text [K] Eightfold Chronicle Wheel in hud.js and
// voiced Act/Milestone recognition via CHOROS. Also defines the 8 Temple-as-Fairground Joke Autoquest tracks.
// Every plot milestone is evaluated directly from real live game state (never fake or uncoupled).

export const CHRONICLE_ACTS = [
  {
    act: 1, id: 'deep_time', sigil: 'fox', color: '#d4a65a', works: ['gobekli', 'jericho', 'cashtal', 'ur'],
    milestones: [
      { id: 'c1_awaken', icon: 'sandal', check: (st) => st.visited.has('gobekli') },
      { id: 'c1_jericho', icon: 'tower', check: (st) => st.visited.has('jericho') },
      { id: 'c1_cashtal', icon: 'cairn', check: (st) => st.visited.has('cashtal') },
      { id: 'c1_ur', icon: 'lyre', check: (st) => st.visited.has('ur') },
      { id: 'c1_key5', icon: 'coin', check: (st) => st.keys.has('tower') },
      { id: 'c1_lock5', icon: 'door', check: (st) => st.locksSolved.has(5) },
      { id: 'c1_copper', icon: 'copper', check: (st) => (st.copperStage | 0) >= 2 },
      { id: 'c1_hunter', icon: 'weapon', check: (st) => (st.kills | 0) >= 5 },
    ],
  },
  {
    act: 2, id: 'labyrinth_silk', sigil: 'bull_leap', color: '#58b4c8', works: ['knossos', 'chysauster', 'kizil'],
    milestones: [
      { id: 'c2_knossos', icon: 'bull_leap', check: (st) => st.visited.has('knossos') },
      { id: 'c2_chysauster', icon: 'cup', check: (st) => st.visited.has('chysauster') },
      { id: 'c2_kizil', icon: 'knight', check: (st) => st.visited.has('kizil') },
      { id: 'c2_key4', icon: 'coin', check: (st) => st.keys.has('bull_leap') },
      { id: 'c2_lock4', icon: 'door', check: (st) => st.locksSolved.has(4) },
      { id: 'c2_thread', icon: 'beads', check: (st) => !!st.thread || !!st.wings },
      { id: 'c2_nikkal', icon: 'lyre', check: (st) => (st.nikkalSlips | 0) >= 1 },
      { id: 'c2_glass', icon: 'eye', check: (st) => !!st.glass },
    ],
  },
  {
    act: 3, id: 'friezes_unbound', sigil: 'lion', color: '#e07a42', works: ['nineveh', 'khorsabad', 'pergamon', 'numantia'],
    milestones: [
      { id: 'c3_nineveh', icon: 'lion', check: (st) => st.visited.has('nineveh') },
      { id: 'c3_khorsabad', icon: 'lamassu', check: (st) => st.visited.has('khorsabad') },
      { id: 'c3_pergamon', icon: 'snake', check: (st) => st.visited.has('pergamon') },
      { id: 'c3_numantia', icon: 'horseman', check: (st) => st.visited.has('numantia') },
      { id: 'c3_key3', icon: 'coin', check: (st) => st.keys.has('horseman') },
      { id: 'c3_lock3', icon: 'door', check: (st) => st.locksSolved.has(3) },
      { id: 'c3_traps', icon: 'pot', check: (st) => (st.trapsSprung | 0) >= 3 },
      { id: 'c3_slayer', icon: 'weapon', check: (st) => (st.kills | 0) >= 20 },
    ],
  },
  {
    act: 4, id: 'royal_roads', sigil: 'sirrush', color: '#4678d6', works: ['babylon', 'persepolis', 'cerveteri'],
    milestones: [
      { id: 'c4_babylon', icon: 'sirrush', check: (st) => st.visited.has('babylon') },
      { id: 'c4_persepolis', icon: 'lionbull', check: (st) => st.visited.has('persepolis') },
      { id: 'c4_cerveteri', icon: 'spouses', check: (st) => st.visited.has('cerveteri') },
      { id: 'c4_key2', icon: 'coin', check: (st) => st.keys.has('lionbull') },
      { id: 'c4_lock2', icon: 'door', check: (st) => st.locksSolved.has(2) },
      { id: 'c4_copper_done', icon: 'copper', check: (st) => (st.copperStage | 0) >= 8 },
      { id: 'c4_scry', icon: 'eye', check: (st) => !!st.scry },
      { id: 'c4_secrets', icon: 'bkey', check: (st) => (st.secrets | 0) >= 3 },
    ],
  },
  {
    act: 5, id: 'classical_crown', sigil: 'owl', color: '#f0cf6a', works: ['parthenon', 'bassae', 'mausoleum', 'agon'],
    milestones: [
      { id: 'c5_parthenon', icon: 'owl', check: (st) => st.visited.has('parthenon') },
      { id: 'c5_bassae', icon: 'centaur', check: (st) => st.visited.has('bassae') },
      { id: 'c5_mausoleum', icon: 'amazon', check: (st) => st.visited.has('mausoleum') },
      { id: 'c5_agon', icon: 'kotinos', check: (st) => st.visited.has('agon') },
      { id: 'c5_key1', icon: 'coin', check: (st) => st.keys.has('owl') },
      { id: 'c5_lock1', icon: 'door', check: (st) => st.locksSolved.has(1) },
      { id: 'c5_race', icon: 'sandal', check: (st) => st.deeds.has('agon') },
      { id: 'c5_hymns', icon: 'lyre', check: (st) => (st.hymnStones | 0) >= 1 || (st.limeniosSlips | 0) >= 1 },
    ],
  },
  {
    act: 6, id: 'descent_march', sigil: 'cerberus', color: '#9a6ce0', works: ['hades', 'anabasis'],
    milestones: [
      { id: 'c6_hades', icon: 'cerberus', check: (st) => st.visited.has('hades') },
      { id: 'c6_anabasis', icon: 'hoplite', check: (st) => st.visited.has('anabasis') },
      { id: 'c6_hades_deed', icon: 'gorgon', check: (st) => st.deeds.has('hades') },
      { id: 'c6_march_deed', icon: 'horse', check: (st) => st.deeds.has('anabasis') },
      { id: 'c6_plan', icon: 'eye', check: (st) => !!st.plan },
      { id: 'c6_hook', icon: 'bkey', check: (st) => !!st.hook },
      { id: 'c6_ally', icon: 'helmet', check: (st) => (st.alliesFreed | 0) >= 1 },
      { id: 'c6_jokes', icon: 'wax', check: (st) => (st.jokesHeard | 0) >= 2 },
    ],
  },
  {
    act: 7, id: 'gothic_storm', sigil: 'gutans', color: '#64c288', works: ['gutthiuda'],
    milestones: [
      { id: 'c7_enter', icon: 'gutans', check: (st) => st.visited.has('gutthiuda') },
      { id: 'c7_act1', icon: 'sandal', check: (st) => (st.gothicStage | 0) >= 4 },
      { id: 'c7_act2', icon: 'horse', check: (st) => (st.gothicStage | 0) >= 8 },
      { id: 'c7_act3', icon: 'coin', check: (st) => (st.gothicStage | 0) >= 12 },
      { id: 'c7_gate', icon: 'door', check: (st) => st.deeds.has('gutthiuda') },
      { id: 'c7_medals', icon: 'cone', check: (st) => (st.medalsCount | 0) >= 3 },
      { id: 'c7_gallery', icon: 'cone', check: (st) => (st.galleryCount | 0) >= 6 },
      { id: 'c7_passive', icon: 'lyre', check: (st) => (st.passiveTriggered | 0) >= 1 },
    ],
  },
  {
    act: 8, id: 'judgment_zeus', sigil: 'eagle', color: '#ffe47a', works: ['olympus', 'olympia'],
    milestones: [
      { id: 'c8_olympus', icon: 'pegasus', check: (st) => st.visited.has('olympus') },
      { id: 'c8_summit', icon: 'wing', check: (st) => st.deeds.has('olympus') },
      { id: 'c8_aspis', icon: 'helmet', check: (st) => !!st.aspis },
      { id: 'c8_olympia', icon: 'eagle', check: (st) => st.visited.has('olympia') },
      { id: 'c8_cella', icon: 'door', check: (st) => st.locksSolved.has(0) },
      { id: 'c8_seikilos', icon: 'lyre', check: (st) => !!st.steleBase || (st.sunSlips | 0) >= 1 },
      { id: 'c8_whole', icon: 'wax', check: (st) => !!st.goalMet },
      { id: 'c8_victory', icon: 'eagle', check: (st) => !!st.won },
    ],
  },
];

export const FAIRGROUND_QUESTS = [
  { id: 'fq_epictetus', npc: 'keryx', work: 'agon', jokeEvent: 'joke_keryx', enEvent: 'joke_en_keryx', reward: 600 },
  { id: 'fq_diogenes', npc: 'athenian', work: 'parthenon', jokeEvent: 'joke_athenian', enEvent: 'joke_en_athenian', reward: 600 },
  { id: 'fq_aristophanes', npc: 'priest', work: 'pergamon', jokeEvent: 'joke_priest', enEvent: 'joke_en_priest', reward: 600 },
  { id: 'fq_apomyios', npc: 'hellanodikes', work: 'olympia', jokeEvent: 'joke_hellanodikes', enEvent: 'joke_en_hellanodikes', reward: 600 },
  { id: 'fq_plutarch', npc: 'guide', work: 'anabasis', jokeEvent: 'joke_guide', enEvent: 'joke_en_guide', reward: 600 },
  { id: 'fq_theocritus', npc: 'carian', work: 'mausoleum', jokeEvent: 'joke_carian', enEvent: 'joke_en_carian', reward: 600 },
  { id: 'fq_aelian', npc: 'arcadian', work: 'bassae', jokeEvent: 'joke_arcadian', enEvent: 'joke_en_arcadian', reward: 600 },
  { id: 'fq_nippur', npc: 'ea_nasir', work: 'ur', jokeEvent: 'scholar_ea_nasir', enEvent: 'scholar_ea_nasir', reward: 800 },
];

/**
 * Evaluate all 8 Acts x 8 Milestones = 64 Chronicle Seals from a normalized snapshot/game state.
 */
export function evaluateChronicle(st) {
  const safe = {
    visited: st && st.visited instanceof Set ? st.visited : new Set(st && st.visited || []),
    deeds: st && st.deeds instanceof Set ? st.deeds : new Set(st && st.deeds || []),
    keys: st && st.keys instanceof Set ? st.keys : new Set(st && st.keys || []),
    locksSolved: st && st.locksSolved instanceof Set ? st.locksSolved : new Set(st && st.locksSolved || []),
    copperStage: (st && st.copperStage) || 0,
    gothicStage: (st && st.gothicStage) || 0,
    kills: (st && st.kills) || 0,
    secrets: (st && st.secrets) || 0,
    trapsSprung: (st && st.trapsSprung) || 0,
    passiveTriggered: (st && st.passiveTriggered) || 0,
    alliesFreed: (st && st.alliesFreed) || 0,
    jokesHeard: (st && st.jokesHeard) || 0,
    medalsCount: (st && st.medalsCount) || 0,
    galleryCount: (st && st.galleryCount) || 0,
    hymnStones: (st && st.hymnStones) || 0,
    limeniosSlips: (st && st.limeniosSlips) || 0,
    sunSlips: (st && st.sunSlips) || 0,
    nikkalSlips: (st && st.nikkalSlips) || 0,
    steleBase: !!(st && st.steleBase),
    thread: !!(st && st.thread),
    wings: !!(st && st.wings),
    glass: !!(st && st.glass),
    scry: !!(st && st.scry),
    plan: !!(st && st.plan),
    hook: !!(st && st.hook),
    aspis: !!(st && st.aspis),
    goalMet: !!(st && st.goalMet),
    won: !!(st && st.won),
  };
  let done = 0;
  let total = 0;
  const acts = CHRONICLE_ACTS.map((a) => {
    const seals = a.milestones.map((m) => {
      total++;
      const ok = !!m.check(safe);
      if (ok) done++;
      return { id: m.id, icon: m.icon, done: ok };
    });
    const actDone = seals.filter((s) => s.done).length;
    return { act: a.act, id: a.id, sigil: a.sigil, color: a.color, done: actDone, total: seals.length, complete: actDone === seals.length, seals };
  });
  return { done, total, acts, completeActs: acts.filter((a) => a.complete).length };
}

export function chronicleSelfCheck() {
  const f = [];
  if (CHRONICLE_ACTS.length !== 8) f.push('chronicle: expected 8 acts');
  const empty = evaluateChronicle({});
  if (empty.total !== 64 || empty.done !== 0) f.push(`chronicle: empty expected 0/64, got ${empty.done}/${empty.total}`);
  const full = evaluateChronicle({
    visited: ['gobekli', 'jericho', 'cashtal', 'ur', 'knossos', 'chysauster', 'kizil', 'nineveh', 'khorsabad', 'pergamon', 'numantia', 'babylon', 'persepolis', 'cerveteri', 'parthenon', 'bassae', 'mausoleum', 'agon', 'hades', 'anabasis', 'gutthiuda', 'olympus', 'olympia'],
    deeds: ['agon', 'hades', 'anabasis', 'gutthiuda', 'olympus'],
    keys: ['tower', 'bull_leap', 'horseman', 'lionbull', 'owl'],
    locksSolved: [0, 1, 2, 3, 4, 5],
    copperStage: 8, gothicStage: 16, kills: 30, secrets: 5, trapsSprung: 5, passiveTriggered: 2, alliesFreed: 2, jokesHeard: 4, medalsCount: 4, galleryCount: 10,
    hymnStones: 2, limeniosSlips: 1, sunSlips: 1, nikkalSlips: 1, steleBase: true, thread: true, wings: true, glass: true, scry: true, plan: true, hook: true, aspis: true, goalMet: true, won: true,
  });
  if (full.done !== 64 || full.completeActs !== 8) f.push(`chronicle: full expected 64/64 (8 acts), got ${full.done}/${full.total} (${full.completeActs})`);
  if (FAIRGROUND_QUESTS.length !== 8) f.push('chronicle: expected 8 fairground quests');
  return f;
}
