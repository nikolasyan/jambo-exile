'use strict';

// Os chefes da Expedition e o que cada um pode dar. Os preços não ficam aqui: vêm do precos.js,
// e é por eles que o site ordena os drops e os chefes.
//   drops: páginas dos chefes na wiki (https://www.poe2wiki.net), conferidas com o guia da 1.0:
//          https://conquestcapped.com/guides/path-of-exile-2/olroth/
//   Sem chance de drop: as que existem são estimativas da 0.3 e da 0.5, e não achei medição na 1.0 (27/12/2026).
// Nome novo aqui precisa de `node ferramentas/atualizar-precos.js` para ganhar preço.
window.CHEFES = [
  {
    nome: 'Olroth, Origin of the Fall', onde: 'Obscure Island · Origin of the fall... · Waystone 14+',
    pt: 'Sempre dá um item único e pelo menos um Shattered Triskelion, que abre a luta contra a Aberration.',
    en: 'Always drops a unique item and at least one Shattered Triskelion, which opens the Aberration fight.',
    drops: [
      "Uhtred's Exodus", "Uhtred's Augury", "Uhtred's Omen", "Olroth's Reliquary Key",
      'Svalinn', 'Heroic Tragedy', 'Shattered Triskelion', "Olroth's Resolve",
      'Keeper of the Arc', 'Olrovasara',
    ],
  },
  {
    nome: 'Medved, the Fallen Seer', onde: 'Sprawling Jungle · End of the circle... · Waystone 11+',
    pt: 'Na 1.0, jogadores dizem que é o que mais paga entre os quatro chefes das ilhas.',
    en: 'In 1.0, players rate him the best-paying of the four island bosses.',
    drops: ["Vorana's Siege", "Medved's Crest of the Circle"],
  },
  {
    nome: 'The Aberration', onde: 'Verisium Crater · The Triskelion Reforged',
    pt: 'Sempre dá um Starlit Ore ou a Twisted Empyrean. É o chefe final da Expedition.',
    en: 'Always drops a Starlit Ore or Twisted Empyrean. This is the final Expedition boss.',
    drops: [
      'Emergent Vigour', 'Emergent Protection', 'Twisted Empyrean', 'Emergent Possibility',
      'Emergent Instinct', "Olroth's Hubris", "Olroth's Conviction", 'Warding Starlit Ore',
      'Venerable Starlit Ore', 'Veridical Starlit Ore', 'Revered Starlit Ore',
    ],
  },
  {
    nome: 'Vorana, Last to Fall', onde: 'Mournful Cliffside · The last to fall... · Waystone 11+',
    pt: 'Você precisa vencer uma vez para a missão. Depois, o que compensa é o Medved’s Felling.',
    en: 'You need one kill for the quest. After that, Medved’s Felling is what makes her worth it.',
    drops: ["Medved's Felling", "Vorana's Crest of the Scythe"],
  },
  {
    nome: 'Uhtred, the Stardrinker', onde: 'Secluded Temple · Stardrinker... · Waystone 14+',
    pt: 'Bem raramente dá a Depleted Mana Rune, item de missão que leva à Runeseeker’s Call.',
    en: 'Very rarely drops the Depleted Mana Rune, a quest item that leads to Runeseeker’s Call.',
    alvo: "Runeseeker's Call",
    drops: [
      "Uhtred's Chalice", "Uhtred's Constellation", "Uhtred's Rite", "Uhtred's Crest of the Chalice",
    ],
  },
  {
    nome: 'Styrn, Fallen Knight of Aldur', onde: 'Tomb of the Fallen Knight',
    pt: 'Fica numa tumba rara, embaixo de Expeditions de tier alto. Sempre dá um Expedition Logbook e um Crest.',
    en: 'Found in a rare tomb under high-tier Expeditions. Always drops an Expedition Logbook and a Crest.',
    drops: [
      "Styrn's Ferocity", "Olroth's Crest of the Sun", "Styrn's Mountain", "Uhtred's Crest of the Chalice",
      "Vorana's Crest of the Scythe", "Medved's Crest of the Circle",
    ],
  },
];
