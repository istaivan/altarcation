// ALTARCATION — the narrator's sentence planner (Atari's Gauntlet, 1986). (c) 2026 Douglas P. Stoothoff.
//
// Go's job (TinyGo, wasm-unknown): SENTENCES. Given an event's candidate lines, their cooldowns (written by the
// host into plan_buf), the line said last, the priority and a random draw, choose which line the narrator says,
// or -1 for silence. JS twin: live/src/twins.js planLine (with rngInt = n => r % n). Boot gate: 2000 random cases.
package main

var cool [256]float64

//export plan_buf
func planBuf() *float64 { return &cool[0] }

//export plan_line
func planLine(now, busy float64, prio, n, last, r int32) int32 {
	if now < busy && prio < 2 {
		return -1
	}
	var fresh [256]int32
	m := int32(0)
	for i := int32(0); i < n && i < 256; i++ {
		if cool[i] <= now && i != last {
			fresh[m] = i
			m++
		}
	}
	if m == 0 {
		if prio >= 2 && n > 0 {
			return 0
		}
		return -1
	}
	return fresh[uint32(r)%uint32(m)]
}

//export mouth_admit
func mouthAdmit(kind, heard, explaining, queued, sameHero, otherHero, lifeWaiting, priority int32) int32 {
	pack := func(action, explain, cut, prio int32) int32 {
		return action | (explain << 1) | (cut << 2) | (prio << 8)
	}
	if kind == 2 {
		if otherHero != 0 {
			return pack(1, 1, 1, 5)
		}
		if sameHero != 0 || (heard != 0 && (explaining != 0 || queued != 0)) {
			return pack(0, 1, 0, 5)
		}
		return pack(1, 1, 0, 5)
	}
	if kind == 0 && heard != 0 && (explaining != 0 || queued != 0) {
		return pack(0, 1, 0, 5)
	}
	if kind == 0 {
		return pack(1, 1, 0, 5)
	}
	if lifeWaiting >= 4 && priority < 3 {
		return pack(0, 0, 0, priority)
	}
	return pack(1, 0, 0, priority)
}

//export choros_arbitrate
// v2.00 CHOROS 6-tier vocal flow arbiter (Valve Response Rules + Hades priority queue + Overwatch semantic triage).
// Tiers: 1=MUSIC_RECITAL, 2=LIFE_REACTIVE, 3=TUTORIAL_GUIDE, 4=DIALOGUE_NPC, 5=TACTICAL_URGENT, 6=CRITICAL_UI.
// Returns packed bits:
//   bits 0..1: action (0=DROP, 1=QUEUE, 2=PREEMPT_FADE, 3=REPLACE_QUEUED)
//   bit  2:    duckRoom (1 when tier >= 3)
//   bit  3:    cancelRecital (1 when tier >= 2 && curTier == 1)
//   bits 4..5: earconKind (0=none, 1=narrator, 2=npc/oracle, 3=warning)
func chorosArbitrate(tier, curTier, active, explaining, qDepth, ageMs, ttlMs, isDupe, isCoalesce int32) int32 {
	verdict := func(action, duck, cancel, earcon int32) int32 {
		return (action & 3) | ((duck & 1) << 2) | ((cancel & 1) << 3) | ((earcon & 3) << 4)
	}
	if ttlMs > 0 && ageMs > ttlMs {
		return verdict(0, 0, 0, 0)
	}
	if isDupe != 0 && tier < 6 {
		return verdict(0, 0, 0, 0)
	}
	duck := int32(0)
	if tier >= 3 {
		duck = 1
	}
	cancel := int32(0)
	if tier >= 2 && curTier == 1 {
		cancel = 1
	}
	earcon := int32(0)
	if tier == 3 {
		earcon = 1
	} else if tier == 4 {
		earcon = 2
	} else if tier == 5 {
		earcon = 3
	}
	if tier <= 1 {
		if active != 0 || qDepth > 0 {
			return verdict(0, 0, 0, 0)
		}
		return verdict(1, 0, 0, 0)
	}
	if tier >= 6 {
		return verdict(2, 1, cancel, 0)
	}
	if tier == 5 {
		if active != 0 && curTier <= 2 {
			return verdict(2, duck, cancel, earcon)
		}
		return verdict(1, duck, cancel, earcon)
	}
	if tier == 4 || tier == 3 {
		if active != 0 && curTier == 1 {
			return verdict(2, duck, cancel, earcon)
		}
		if isCoalesce != 0 {
			return verdict(3, duck, cancel, earcon)
		}
		return verdict(1, duck, cancel, earcon)
	}
	// tier == 2 (LIFE_REACTIVE)
	if (explaining != 0 && qDepth >= 2) || qDepth >= 3 {
		return verdict(0, 0, 0, 0)
	}
	if active != 0 && curTier == 1 {
		return verdict(2, 0, cancel, 0)
	}
	return verdict(1, 0, cancel, 0)
}

func main() {}
