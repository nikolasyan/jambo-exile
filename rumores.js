'use strict';

// Os 20 rumores dos logbooks, do melhor para o pior. Para mudar o ranking, mude a `nota` ou a ordem aqui.
// É opinião de jogadores, não um dado do jogo:
//   nota:  guia da ConquestCapped para a 1.0 (12/12/2026)
//          https://conquestcapped.com/guides/path-of-exile-2/expedition-tier-list/
//   antes: planilha da comunidade na 0.5, indicada pelo Farm of Exile (The Jade Isles: AOEAH, 0.5).
//          Desempata a ordem dentro da mesma nota.
// Qual rumor leva a qual mapa vem dos dados do jogo: https://poe2db.tw/us/Island_Rumours
// (guias costumam trocar Barren Atoll com Bleached Shoals e Lush Isle com Grazed Prairie).
// tipo: 'grande' (grande expedição), 'chefe' ou 'unico' (mapa único).
window.RUMORES = [
  {
    rumor: 'Fallen stars...', mapa: 'Moor of Fallen Skies', tipo: 'grande', nota: 'S', antes: 'S+',
    pt: ['Remnants reforçados, incluindo um de 10 runas.', 'O melhor de todos: abra sempre que aparecer.'],
    en: ['Buffed Remnants, including one with 10 runes.', 'The best of all: open it whenever it shows up.'],
  },
  {
    rumor: 'Origin of the fall...', mapa: 'Obscure Island', tipo: 'chefe', nota: 'S', antes: 'B', waystone: 14,
    pt: ['Olroth e o Shattered Triskelion, que abre a luta contra a Aberration.'],
    en: ['Olroth and the Shattered Triskelion, which opens the Aberration fight.'],
  },
  {
    rumor: 'Unknown ruins...', mapa: 'Exhumed Ruins', tipo: 'grande', nota: 'S', antes: 'B',
    pt: ['Uma torre revela outra região sem gastar logbook.', 'Exploda as três leylines, marcadas com X. Se tiver Sagas, ative antes da última.'],
    en: ['A tower reveals another region without spending a logbook.', 'Blast all three leylines, marked with an X. If you have Sagas, activate them before the last one.'],
  },
  {
    rumor: 'Crazed Chieftain...', mapa: 'The Jade Isles', tipo: 'unico', nota: 'A', antes: 'S', waystone: 6,
    pt: ['Três lutas contra Manoki, com chance do Lineage Support Rakiata’s Flow. Se morrer, perde o mapa.'],
    en: ['Three Manoki fights with a chance at the Rakiata’s Flow Lineage Support. Die and you lose the map.'],
  },
  {
    rumor: 'Endless cliffs...', mapa: 'Craggy Peninsula', tipo: 'grande', nota: 'A', antes: 'A',
    pt: ['Mais raridade de itens e Rogue Exiles extras.', 'Boa opção geral, bem avaliada antes e depois da 1.0.'],
    en: ['More item rarity and extra Rogue Exiles.', 'A solid all-round pick, rated well before and after 1.0.'],
  },
  {
    rumor: 'Sulphite!', mapa: 'Scorched Cay', tipo: 'grande', nota: 'A', antes: 'A',
    pt: ['Mais raridade de itens e um chefe escondido.', 'Solte o chefe para ele comer os depósitos de sulphite.'],
    en: ['More item rarity and a hidden boss.', 'Free the boss so it eats the sulphite deposits.'],
  },
  {
    rumor: 'A good fellow...', mapa: 'Moment of Zen', tipo: 'unico', nota: 'A', antes: 'D',
    pt: ['O Nameless Seer, que oferece um item único aleatório.'],
    en: ['The Nameless Seer, who offers a random unique item.'],
  },
  {
    rumor: 'Bleak and awful...', mapa: 'Bleached Shoals', tipo: 'grande', nota: 'A', antes: 'C',
    pt: ['Vários Strongboxes extras.', 'Alguns ficam enterrados e outros numa caverna, o Smuggler’s Den.'],
    en: ['Several extra Strongboxes.', 'Some are buried and others are in a cave, the Smuggler’s Den.'],
  },
  {
    rumor: 'End of the circle...', mapa: 'Sprawling Jungle', tipo: 'chefe', nota: 'A', antes: 'F', waystone: 11,
    pt: ['Medved, the Fallen Seer.'],
    en: ['Medved, the Fallen Seer.'],
  },
  {
    rumor: 'Reflective waters...', mapa: 'The Fractured Lake', tipo: 'unico', nota: 'A', antes: 'F',
    pt: ['Monstros raros espelhados e, no fim, um anel ou amuleto de base especial.'],
    en: ['Mirrored rare monsters and, at the end, a ring or amulet with a special base.'],
  },
  {
    rumor: 'Cold as ice...', mapa: 'Frigid Bluffs', tipo: 'grande', nota: 'B', antes: 'A+',
    pt: ['Vaal Relics somam bônus e recompensas antigas da Expedition.', 'Só com build forte: há chefes congelados pelo mapa.'],
    en: ['Vaal Relics add old Expedition buffs and rewards.', 'Strong builds only: there are bosses frozen around the map.'],
  },
  {
    rumor: 'Nothin’ to drink...', mapa: 'Stagnant Basin', tipo: 'grande', nota: 'B', antes: 'A+',
    pt: ['Torres de petróleo aumentam o alcance das explosões.', 'Acerte as torres cedo: o alcance maior vale para as explosões seguintes.'],
    en: ['Oil derricks widen your explosions.', 'Hit the derricks early: the wider blast applies to every later explosive.'],
  },
  {
    rumor: 'All that glitters...', mapa: 'Castaway', tipo: 'unico', nota: 'B', antes: 'B',
    pt: ['Todo item vira ouro. Compensa se você precisa de ouro.'],
    en: ['Every item turns into gold. Worth it if you need gold.'],
  },
  {
    rumor: 'Warm but risky...', mapa: 'Grazed Prairie', tipo: 'grande', nota: 'B', antes: 'B-',
    pt: ['Espíritos Azmeri, experiência, Beyond e hoards.', 'Tem um pouco de tudo, sem um grande destaque.'],
    en: ['Azmeri wisps, experience, Beyond and hoards.', 'A bit of everything, with no big highlight.'],
  },
  {
    rumor: 'Somethin’ fishy...', mapa: 'Barren Atoll', tipo: 'grande', nota: 'B', antes: 'C',
    pt: ['Conchas com Pearlescent Amulets, de resistência elemental.', 'Vale se os amuletos estiverem vendendo.'],
    en: ['Clams with Pearlescent Amulets, for elemental resistances.', 'Worth it if the amulets are selling.'],
  },
  {
    rumor: 'It’s dry at least...', mapa: 'Sloughed Gully', tipo: 'grande', nota: 'B', antes: 'D',
    pt: ['Vários baús Woodman’s Locker.', 'Os monstros aqui são mais fortes.'],
    en: ['Several Woodman’s Locker chests.', 'Monsters are stronger here.'],
  },
  {
    rumor: 'Wild roaming free...', mapa: 'Lush Isle', tipo: 'grande', nota: 'C', antes: 'D',
    pt: ['Mais experiência, Coalesced Corruption e totens.', 'Bom para subir de nível, fraco para lucro.'],
    en: ['More experience, Coalesced Corruption and totems.', 'Good for levelling, weak for profit.'],
  },
  {
    rumor: 'The last to fall...', mapa: 'Mournful Cliffside', tipo: 'chefe', nota: 'C', antes: 'F', waystone: 11,
    pt: ['Vorana. Serve para a missão; depois, só se os itens dela estiverem vendendo.'],
    en: ['Vorana. Needed for the quest; after that, only if her drops are selling.'],
  },
  {
    rumor: 'Almost paradise.', mapa: 'Untainted Paradise', tipo: 'unico', nota: 'C', antes: 'F',
    pt: ['Muita experiência, mas os monstros não deixam itens.'],
    en: ['Lots of experience, but monsters drop no items.'],
  },
  {
    rumor: 'Stardrinker...', mapa: 'Secluded Temple', tipo: 'chefe', nota: 'D', antes: 'A+', waystone: 14,
    pt: ['Uhtred, com chance bem pequena de uma runa de mana rara.'],
    en: ['Uhtred, with a very small chance at a rare mana rune.'],
  },
];
