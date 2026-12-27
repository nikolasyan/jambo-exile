'use strict';
// Baixa os preços do poe.ninja e grava precos.js, o único arquivo de preços que o site lê.
// Uso: node ferramentas/atualizar-precos.js
//
// Se qualquer pedido falhar ou a resposta vier estranha, nada é gravado: fica o último arquivo bom.
// É um .js, e não .json, para o site também funcionar abrindo o index.html com dois cliques.

const fs = require('fs');
const path = require('path');

const BASE = 'https://poe.ninja/poe2/api/economy';
// As Sagas ficam em Ritual. Únicos ficam de fora: a recompensa é sorteada ("Unique Belt").
const TIPOS = ['Currency', 'Runes', 'Verisium', 'Expedition', 'UncutGems', 'Ritual'];
const RECOMPENSAS = require('./recompensas.json');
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
    for (const i of d.items) {
      // Só o endereço: a imagem é da GGG e continua hospedada no poe.ninja, não é copiada para cá.
      if (i.image?.startsWith('https://assets.poe.ninja/')) figuras.set(i.name.toLowerCase(), i.image);
    }
    for (const l of d.lines) {
      if (l.primaryValue > 0) achados.set(nomes.get(l.id).toLowerCase(), l.primaryValue);
    }
  }

  // Um Chaos convertido tem que dar perto de 1 Chaos. Se não der, a conversão mudou de sentido.
  const prova = achados.get('chaos orb') * chaosPorDivine;
  if (!(prova > 0.9 && prova < 1.1)) throw new Error(`conversão para Chaos não fecha (deu ${prova})`);

  // Preço de 1 unidade, em Divine. null = recompensa conhecida, sem preço de mercado.
  const itens = {};
  for (const nome of RECOMPENSAS) itens[nome] = achados.get(nome.toLowerCase()) ?? null;
  const imagens = {};
  for (const nome of RECOMPENSAS) if (figuras.has(nome.toLowerCase())) imagens[nome] = figuras.get(nome.toLowerCase());
  const comPreco = Object.values(itens).filter((p) => p != null).length;
  if (comPreco < 100) throw new Error(`só ${comPreco} recompensas com preço, parece resposta incompleta`);

  const dados = { liga, atualizado: new Date().toISOString(), chaosPorDivine, itens, imagens };
  fs.writeFileSync(DESTINO, `// Gerado por ferramentas/atualizar-precos.js. Não editar à mão.\nwindow.PRECOS = ${JSON.stringify(dados, null, 1)};\n`);
  console.log(`${liga}: ${comPreco} de ${Object.keys(itens).length} recompensas com preço, ${Object.keys(imagens).length} com imagem.`);
}

principal().catch((e) => {
  console.error(`Preços não atualizados, o arquivo anterior foi mantido. Motivo: ${e.message}`);
  process.exitCode = 1;
});
