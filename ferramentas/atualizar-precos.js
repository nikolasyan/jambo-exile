'use strict';
// Baixa os preços do poe.ninja e grava precos.js, o único arquivo de preços que o site lê.
// Uso: node ferramentas/atualizar-precos.js
//
// Se qualquer pedido falhar ou a resposta vier estranha, nada é gravado: fica o último arquivo bom.
// É um .js, e não .json, para o site também funcionar abrindo o index.html com dois cliques.

const fs = require('fs');
const path = require('path');

const BASE = 'https://poe.ninja/poe2/api/economy';
// As Sagas ficam em Ritual. LineageSupportGems e Fragments só têm drops de chefe.
const TIPOS = ['Currency', 'Runes', 'Verisium', 'Expedition', 'UncutGems', 'Ritual', 'LineageSupportGems', 'Fragments'];
// Únicos: só para os drops de chefe. Como recompensa, o único é sorteado ("Unique Belt") e fica sem preço.
const TIPOS_UNICOS = ['UniqueWeapons', 'UniqueArmours', 'UniqueAccessories', 'UniqueFlasks', 'UniqueJewels'];
const RECOMPENSAS = require('./recompensas.json');
globalThis.window = {};
require('../chefes.js');
require('../imagens.js');
const DROPS = [...new Set(window.CHEFES.flatMap((c) => [...c.drops, ...(c.alvo ? [c.alvo] : [])]))];
const DESTINO = path.join(__dirname, '..', 'precos.js');

async function baixar(caminho) {
  const r = await fetch(BASE + caminho, {
    headers: { 'User-Agent': 'jambo-exile/0.1' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`poe.ninja respondeu ${r.status} em ${caminho}`);
  return r.json();
}

async function principal() {
  const liga = (await baixar('/leagues'))[0].id;
  const achados = new Map();
  const figuras = new Map();
  let chaosPorDivine;

  for (const tipo of TIPOS) {
    const d = await baixar(`/exchange/current/overview?league=${encodeURIComponent(liga)}&type=${tipo}`);
    if (d.core.primary !== 'divine') throw new Error(`${tipo}: esperava preços em Divine, vieram em ${d.core.primary}`);
    if (tipo === 'Currency') chaosPorDivine = d.core.rates.chaos;
    const nomes = new Map(d.items.map((i) => [i.id, i.name]));
    for (const l of d.lines) {
      if (l.primaryValue > 0) achados.set(nomes.get(l.id).toLowerCase(), l.primaryValue);
    }
  }

  const unicos = new Map();
  for (const tipo of TIPOS_UNICOS) {
    const d = await baixar(`/stash/current/item/overview?league=${encodeURIComponent(liga)}&type=${tipo}`);
    if (d.core.primary !== 'divine') throw new Error(`${tipo}: esperava preços em Divine, vieram em ${d.core.primary}`);
    for (const l of d.lines) {
      // Runemastered é a versão melhorada depois; o chefe solta a normal.
      if (l.corrupted || l.baseType?.startsWith('Runemastered') || !(l.primaryValue > 0)) continue;
      unicos.set(l.name.toLowerCase(), l.primaryValue);
      // Só o endereço, no servidor da GGG. As imagens dos outros itens estão no imagens.js.
      if (l.icon?.startsWith('https://web.poecdn.com/')) figuras.set(l.name.toLowerCase(), l.icon);
    }
  }

  // Um Chaos convertido tem que dar perto de 1 Chaos. Se não der, a conversão mudou de sentido.
  const prova = achados.get('chaos orb') * chaosPorDivine;
  if (!(prova > 0.9 && prova < 1.1)) throw new Error(`conversão para Chaos não fecha (deu ${prova})`);

  // Preço de 1 unidade, em Divine. null = recompensa conhecida, sem preço de mercado.
  const itens = {};
  for (const nome of RECOMPENSAS) itens[nome] = achados.get(nome.toLowerCase()) ?? null;
  const drops = {};
  for (const nome of DROPS) drops[nome] = achados.get(nome.toLowerCase()) ?? unicos.get(nome.toLowerCase()) ?? null;
  const imagens = {};
  for (const nome of [...RECOMPENSAS, ...DROPS]) if (figuras.has(nome.toLowerCase())) imagens[nome] = figuras.get(nome.toLowerCase());
  // Uma aba aberta há dias usa só as imagens que vêm com os preços: a lista aqui tem de ser a completa.
  Object.assign(imagens, window.ARTES);
  const comPreco = Object.values(itens).filter((p) => p != null).length;
  if (comPreco < 100) throw new Error(`só ${comPreco} recompensas com preço, parece resposta incompleta`);

  // A versão do código muda a cada publicação de mudança; é por ela que a aba aberta sabe que precisa recarregar.
  const dados = { versao: process.env.GITHUB_SHA ?? null, liga, atualizado: new Date().toISOString(), chaosPorDivine, itens, drops, imagens };
  fs.writeFileSync(DESTINO, `// Gerado por ferramentas/atualizar-precos.js. Não editar à mão.\nwindow.PRECOS = ${JSON.stringify(dados, null, 1)};\n`);
  console.log(`${liga}: ${comPreco} de ${Object.keys(itens).length} recompensas com preço, ${Object.keys(imagens).length} imagens.`);
  const semPreco = DROPS.filter((n) => drops[n] == null);
  console.log(`Drops de chefe: ${DROPS.length - semPreco.length} de ${DROPS.length} com preço.${semPreco.length ? ` Sem preço: ${semPreco.join(', ')}.` : ''}`);
}

principal().catch((e) => {
  console.error(`Preços não atualizados, o arquivo anterior foi mantido. Motivo: ${e.message}`);
  process.exitCode = 1;
});
