'use strict';

// Os chefes da Expedition e o que cada um pode dar. Os preços não ficam aqui: vêm do precos.js,
// e é por eles que o site ordena os drops e os chefes.
//   drops: páginas dos chefes na wiki (https://www.poe2wiki.net), conferidas com o guia da 1.0:
//          https://conquestcapped.com/guides/path-of-exile-2/olroth/
//   chance: estimativa de jogadores, na versão indicada em `chanceDe`. Pode ter mudado na 1.0.
// Nome novo aqui precisa de `node ferramentas/atualizar-precos.js` para ganhar preço.
window.CHEFES = [
  {
    nome: 'Olroth, Origin of the Fall', onde: 'Obscure Island · Origin of the fall... · Waystone 14+', chanceDe: '0.3',
    pt: 'Sempre dá um item único e pelo menos um Shattered Triskelion, que abre a luta contra a Aberration.',
    en: 'Always drops a unique item and at least one Shattered Triskelion, which opens the Aberration fight.',
    drops: {
      "Uhtred's Exodus": '18%', "Uhtred's Augury": '<1%', "Uhtred's Omen": '3%', "Olroth's Reliquary Key": '1,5%',
      Svalinn: '11%', 'Heroic Tragedy': '12,5%', 'Shattered Triskelion': null, "Olroth's Resolve": '<1%',
      'Keeper of the Arc': '32%', Olrovasara: '42%',
    },
  },
  {
    nome: 'Medved, the Fallen Seer', onde: 'Sprawling Jungle · End of the circle... · Waystone 11+',
    pt: 'Na 1.0, jogadores dizem que é o que mais paga entre os quatro chefes das ilhas.',
    en: 'In 1.0, players rate him the best-paying of the four island bosses.',
    drops: { "Vorana's Siege": null, "Medved's Crest of the Circle": null },
  },
  {
    nome: 'The Aberration', onde: 'Verisium Crater · The Triskelion Reforged', chanceDe: '0.5',
    pt: 'Sempre dá um Starlit Ore ou a Twisted Empyrean. É o chefe final da Expedition.',
    en: 'Always drops a Starlit Ore or Twisted Empyrean. This is the final Expedition boss.',
    drops: {
      'Emergent Vigour': '0,7%', 'Emergent Protection': '3,5%', 'Twisted Empyrean': '3%', 'Emergent Possibility': '2%',
      'Emergent Instinct': '3%', "Olroth's Hubris": '5%', "Olroth's Conviction": '5%', 'Warding Starlit Ore': '37%',
      'Venerable Starlit Ore': '37%', 'Veridical Starlit Ore': '15%', 'Revered Starlit Ore': '8%',
    },
  },
  {
    nome: 'Vorana, Last to Fall', onde: 'Mournful Cliffside · The last to fall... · Waystone 11+',
    pt: 'Você precisa vencer uma vez para a missão. Depois, o que compensa é o Medved’s Felling.',
    en: 'You need one kill for the quest. After that, Medved’s Felling is what makes her worth it.',
    drops: { "Medved's Felling": null, "Vorana's Crest of the Scythe": null },
  },
  {
    nome: 'Uhtred, the Stardrinker', onde: 'Secluded Temple · Stardrinker... · Waystone 14+',
    pt: 'Bem raramente dá a Depleted Mana Rune, item de missão que leva à Runeseeker’s Call.',
    en: 'Very rarely drops the Depleted Mana Rune, a quest item that leads to Runeseeker’s Call.',
    alvo: "Runeseeker's Call",
    drops: {
      "Uhtred's Chalice": null, "Uhtred's Constellation": null, "Uhtred's Rite": null, "Uhtred's Crest of the Chalice": null,
    },
  },
  {
    nome: 'Styrn, Fallen Knight of Aldur', onde: 'Tomb of the Fallen Knight',
    pt: 'Fica numa tumba rara, embaixo de Expeditions de tier alto. Sempre dá um Expedition Logbook e um Crest.',
    en: 'Found in a rare tomb under high-tier Expeditions. Always drops an Expedition Logbook and a Crest.',
    drops: {
      "Styrn's Ferocity": null, "Olroth's Crest of the Sun": null, "Styrn's Mountain": null, "Uhtred's Crest of the Chalice": null,
      "Vorana's Crest of the Scythe": null, "Medved's Crest of the Circle": null,
    },
  },
];
