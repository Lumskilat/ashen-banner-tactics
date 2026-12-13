// The three campaign maps: terrain rows, deployments, objectives.
export const MAPS = [
  {
    title: "Map 1 — The Ashen Ford",
    objective: "Rout the raiders holding the ford",
    kind: "rout",
    intro: "Raiders burned the toll-house and hold the bridge. Cross the river and drive them off.",
    rows: [
      "..F...~..F.",
      ".F.H..~.H..",
      "....F.~....",
      "..R...=..F.",
      ".R.R..~....",
      "..F...~.F..",
      ".H....~..H.",
      "....F.~....",
    ],
    players: [
      ["knight", "Bram", 2, 3], ["archer", "Wren", 1, 2], ["mage", "Odile", 1, 5],
      ["cavalry", "Tomas", 0, 4], ["cleric", "Sister May", 0, 3],
    ],
    enemies: [
      ["knight", "Raider Brute", 8, 3], ["archer", "Raider Bow", 9, 2],
      ["cavalry", "Raider Rider", 9, 5], ["mage", "Hexer", 10, 4],
      ["cleric", "Cult Acolyte", 10, 3],
    ],
  },
  {
    title: "Map 2 — Pines of the Toll Road",
    objective: "Seize the fort (end a turn on it) or rout the ambush",
    kind: "seize",
    intro: "The toll road winds through pine forest. Archers love the hills; so do theirs.",
    rows: [
      "FF....H..FF",
      "F..FF...F..",
      "..F..R..H..",
      ".H..RRR..#.",
      "....R..F...",
      ".F.RR....F.",
      "..R...FF...",
      ".R..H...F..",
    ],
    players: [
      ["knight", "Bram", 1, 6], ["archer", "Wren", 0, 5], ["mage", "Odile", 1, 7],
      ["cavalry", "Tomas", 2, 7], ["cleric", "Sister May", 0, 7],
    ],
    enemies: [
      ["knight", "Toll Captain", 9, 3], ["archer", "Pine Sniper", 8, 2],
      ["archer", "Pine Sniper", 7, 5], ["cavalry", "Road Lancer", 8, 6],
      ["mage", "Ember Witch", 10, 4], ["cleric", "Cult Acolyte", 10, 2],
    ],
  },
  {
    title: "Map 3 — Bannerfall Keep",
    objective: "Defeat Warlord Vess and raise the banner",
    kind: "boss",
    intro: "Vess holds the keep above the crags. The fort heals him — cut him off from it.",
    rows: [
      "..M....M...",
      ".FF..H...F.",
      "..F....#...",
      ".H..FF...H.",
      "....~~.....",
      ".F..==..F..",
      "..H....H...",
      "....F......",
    ],
    players: [
      ["knight", "Bram", 4, 7], ["archer", "Wren", 3, 6], ["mage", "Odile", 6, 7],
      ["cavalry", "Tomas", 2, 7], ["cleric", "Sister May", 5, 7],
    ],
    enemies: [
      ["knight", "Warlord Vess", 7, 2], ["archer", "Keep Bowman", 8, 1],
      ["mage", "Ember Witch", 9, 3], ["cavalry", "Keep Lancer", 6, 3],
      ["cleric", "Cult Acolyte", 8, 2], ["knight", "Keep Guard", 6, 1],
    ],
    bossScale: 1.45,
  },
];
