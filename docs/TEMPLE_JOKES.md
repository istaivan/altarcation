# The temple as fairground — jokes the ancients made (roadmap item w, ask 44)

Douglas (2026-11-05): "every joke about religious temples in super ancient times down to late antiquity and
classical times about how back in those days temple-going might have been less serious and more a merging of
functions ... jokes back in the actual way back historical times that people made". Built in part at v1.64.

Each joke is said by a friendly person in their own tongue and voice (`tools/voice_cast.py JOKES`, ledger ids
`joke_<person>`), the talk after their scholar's aside (or the first talk, if they have none), and then once in English
by the narrator (`nar_joke_<person>`), so a player who has no Greek still gets it. Nothing is written on the glass.
"Attested" means the words are the ancient author's; "composed" means our Greek, built on the cited passage.

| person | what they say | English | source | grade |
|---|---|---|---|---|
| the herald (games ground) | ἐν Ὀλυμπίᾳ οὐ καυματίζεσθε; οὐ θλίβεσθε; οὐ κακῶς λούεσθε; | At Olympia, don't you roast? Aren't you crushed? Isn't the bathing awful? | Epictetus, *Discourses* 1.6.26-28 (heat, crush, bad baths, rain, din, and everyone goes anyway, for the show) | attested (abridged) |
| the Athenian | οἱ μεγάλοι κλέπται τὸν μικρὸν ἀπάγουσιν. | The big thieves are leading away the little one. | Diogenes Laertius 6.45 (Diogenes, as the temple's officials march off a man who stole a bowl from the treasury) | attested |
| the priest of Pergamon | ἥγιζεν εἰς σάκταν τινά. | He consecrated them. Into a sack. | Aristophanes, *Wealth* 676-681 (the priest of Asclepius clearing the god's table of cakes and figs at night) | attested |
| the Hellanodikes | θύομεν τῷ Ἀπομυίῳ Διί, καὶ αἱ μυῖαι ἀπέρχονται πέραν τοῦ Ἀλφειοῦ. | We sacrifice to Zeus, Averter of Flies, and the flies go off across the Alpheios. | Pausanias 5.14.1 (Zeus Apomyios at Olympia) | composed |
| the guide | οὐ παύσομαι πρὶν πάντα τὰ ἐπιγράμματα ἀναγνῶναι. | I shall not stop until I have read you every inscription. | Plutarch, *On the Pythian Oracles* 395A (the guides who would not cut their speech short) | composed |
| the Carian | ὦ θεοί, ὅσσος ὄχλος. πῶς καὶ πόκα τοῦτο περᾶσαι χρὴ τὸ κακόν; | Gods, what a crowd! How and when are we to get through this plague? | Theocritus, *Idyll* 15.44-45 (two women shoving through the festival crowd at Alexandria, in Doric) | attested |
| the Arcadian shepherd | οὐκ εἰς μύλωνά σ᾽ ἐμβαλῶ, εἰς Ὀλυμπίαν δ᾽ ἄξω. | I won't send you to the mill. I'll take you to Olympia! | Aelian, *Varia Historia* 14.18 (a master's worst threat to his slave) | composed |

## Still open (SOON)
- The rest of the leads in ROADMAP item w: Hesiod's and Menander's gods' share (*Theogony* 535-557; *Dyskolos*
  447-453), Herodas *Mime* 4 (tourists at the Asclepieion), Thales dying of heat at the games (D.L. 1.39), Lucian on
  the gods living on smoke, the oracle as a business (*Alexander*), and the Mesopotamian and Egyptian satire, each
  only once its text has been checked against an edition.
- The AUTOQUESTS Douglas asked to seed from these jokes (catch the priest with his sack; carry the gods their share
  before the picnic eats it; push festival-goers through the crush before the hymn ends; fan the flies off the altar;
  hurry the guide). Each needs a stage machine in `arcade.js` like the Copper Complaint, kept in the snapshot.
