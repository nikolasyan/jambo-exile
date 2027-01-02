'use strict';

// Vem do precos.js, gerado por ferramentas/atualizar-precos.js.
let PRECOS = window.PRECOS ?? null;
let ITENS = PRECOS?.itens ?? {};
const ARTE = 'https://cdn.poe2db.tw/image/Art/';
let IMAGENS = { ...PRECOS?.imagens, ...window.ARTES };

// Runas que vale mais passar adiante na expedição, da melhor para a pior. Para mudar a ordem, mexa só aqui.
// É opinião de jogadores, não um dado do jogo. Ordem do guia da ConquestCapped para a 1.0 (12/12/2026):
// https://conquestcapped.com/guides/path-of-exile-2/expedition-remnants-runes/
// Runa fora desta lista não é indicada.
const MELHORES_RUNAS = ['Opulent Rune', 'Power Rune', 'Death Rune', 'Bond Rune', 'Oath Rune', 'Soul Rune', 'Time Rune'];

// Linhas de mentira para mostrar a tela de resultado. Os preços são os reais.
// `passam` são as runas com borda dourada. No print real elas são lidas da imagem: não dá para deduzir
// pelo nome, porque a posição dourada é sorteada em cada Remnant.
const EXEMPLO = [
  { lido: '3x Exalted Orb', nome: 'Exalted Orb', qtd: 3, passam: ['Moon Rune'] },
  { lido: 'Skyfall (Level 20)', nome: 'Skyfall (Level 20)', qtd: 1 },
  { lido: 'Perfect Exalted Orb', nome: 'Perfect Exalted Orb', qtd: 1, passam: ['Life Rune'] },
  { lido: 'Char ing Rune', nome: 'Charging Rune', qtd: 1, duvida: true, passam: ['Sky Rune'] },
  { lido: "Uhtred's Saga", nome: "Uhtred's Saga", qtd: 1, passam: ['Time Rune'] },
  { lido: '10x Chaos Orb', nome: 'Chaos Orb', qtd: 10 },
  { lido: 'Unique Belt', nome: 'Unique Belt', qtd: 1 },
  { lido: '2x Bla ng F ux', nome: null, qtd: 2 },
];

// Gemas prontas que vêm como recompensa (nomes conferidos no poe2db). São vendidas entre jogadores no site
// oficial, e nenhuma API gratuita traz o preço. A GGG proíbe programas de consultar esse site, então aqui
// só existe um link, que a pessoa abre: https://www.pathofexile.com/developer/docs
const GEMAS = new Set([
  'Animus Exchange', 'Animus Splinters', 'Bitter Dead', 'Concussive Runes', 'Conductive Runes', 'Detonate Living',
  'Eternal March', 'Explosive Transmutation', 'Fist Of Kalguur', 'Fragments Of The Past', 'Frostflame Nova',
  'Grim Pillars', 'Healing Runes', 'Hollow Shell', 'Leylines', 'Powered by Verisium', 'Rain of Blades',
  'Remnants of Kalguur', 'Repulsion', 'Runeforged Blades', 'Runic Extraction', 'Runic Infusion', 'Runic Reprieve',
  'Scouring Flame', 'Skyfall', 'Triskelion Cascade', 'Verisium Manifestations', 'Voltaic Barrier',
  'Wardbound Minions',
]);

const $ = (id) => document.getElementById(id);
let linhas = [];
let editando = null;
let tela = 'inicio'; // 'inicio', 'exemplo' ou 'print'
let avisoAtual = null; // chave do aviso em TEXTOS

let idioma = 'pt';
try { if (localStorage.getItem('idioma') in TEXTOS) idioma = localStorage.getItem('idioma'); } catch { /* Sem memória no navegador: fica em português. */ }

/** Texto no idioma atual. */
function t(chave, ...valores) {
  const texto = TEXTOS[idioma][chave];
  return typeof texto === 'function' ? texto(...valores) : texto;
}

/** Cria um elemento. Texto entra sempre como texto, nunca como HTML. */
function el(tag, classe, ...filhos) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.append(...filhos.filter((f) => f != null));
  return e;
}

function botao(texto, classe, aoClicar) {
  const b = el('button', classe, texto);
  b.type = 'button';
  b.addEventListener('click', aoClicar);
  return b;
}

function fruta() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#jambo');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

/** Imagem de outro site. Falha de um instante não some com ela: tenta de novo depois de 2 e de 8 segundos. */
function imagemDeFora(endereco, classe) {
  const img = el('img', classe);
  img.alt = ''; // O nome já está escrito ao lado.
  img.referrerPolicy = 'no-referrer';
  img.loading = 'lazy'; // Só baixa o que aparece na tela.
  const esperas = [2000, 8000];
  img.onerror = () => {
    img.style.visibility = 'hidden'; // Sem o desenho de imagem quebrada.
    const espera = esperas.shift();
    if (!espera) { img.remove(); return; }
    setTimeout(() => { img.src = `${endereco}#${esperas.length}`; }, espera);
  };
  img.onload = () => { img.style.visibility = ''; };
  img.src = endereco;
  return img;
}

/** Imagem do item. Sem imagem, ou se ela não abrir, fica o quadrinho vazio e o nome continua alinhado. */
function figura(nome) {
  const quadro = el('span', 'figura');
  if (!IMAGENS[nome]) return quadro;
  quadro.append(imagemDeFora(IMAGENS[nome]));
  return quadro;
}

/** Duas casas; a partir de 100, sem casas, que ali só atrapalham. */
const numero = (n) => n.toLocaleString(t('codigo'), { minimumFractionDigits: n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 });

/** Em Chaos; a partir de 1 Divine, em Divine. */
function dinheiro(divine) {
  if (divine >= 1) return `${numero(divine)} Divine`;
  const chaos = divine * PRECOS.chaosPorDivine;
  return chaos < 0.01 ? t('quaseNada') : `${numero(chaos)} Chaos`;
}

/** O valor em destaque, com o nome da moeda mais discreto ao lado. */
function valor(divine, tag = 'span') {
  const [, n, moeda] = dinheiro(divine).match(/^(.*) (\S+)$/);
  return el(tag, 'total', n, ' ', el('span', 'moeda', moeda));
}

/** Busca pronta da gema no site oficial: mesmo nível, sem qualidade e sem socket extra (o normal são 2). */
function linkMercado(nome) {
  const [, gema, nivel] = nome.match(/^(.*?)(?: \(Level (\d+)\))?$/);
  if (!GEMAS.has(gema) || !PRECOS) return null;
  const misc = { gem_sockets: { max: 2 } };
  if (nivel) misc.gem_level = { min: +nivel, max: +nivel };
  const busca = {
    query: {
      status: { option: 'securable' }, type: gema, stats: [{ type: 'and', filters: [] }],
      filters: { type_filters: { filters: { quality: { max: 0 } } }, misc_filters: { filters: misc } },
    },
    sort: { price: 'asc' },
  };
  const a = el('a', 'mercado', t('verMercado'));
  a.href = `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(PRECOS.liga)}?q=${encodeURIComponent(JSON.stringify(busca))}`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.setAttribute('aria-label', t('verMercadoItem', nome));
  return a;
}

const preco = (l) => ITENS[l.nome];
const total = (l) => preco(l) * l.qtd;
const rotulo = (l) => (l.qtd > 1 ? `${l.qtd}x ${l.nome}` : l.nome);
/** Preço de uma unidade. Abaixo de 1 Chaos ganha uma casa a mais, para a conta fechar aos olhos. */
function unidade(divine) {
  const chaos = divine * PRECOS.chaosPorDivine;
  if (chaos >= 1 || chaos < 0.001) return dinheiro(divine);
  return `${chaos.toLocaleString(t('codigo'), { maximumFractionDigits: 3 })} Chaos`;
}
const conta = (l) => (l.qtd > 1 ? `${l.qtd} × ${unidade(preco(l))}` : null);
const confira = (l) => (l.duvida ? el('p', 'confira', t('confira', l.lido)) : null);

function botaoCorrigir(l) {
  const b = botao(t('corrigir'), 'lapis', () => abrir(l));
  b.setAttribute('aria-label', t('corrigirItem', rotulo(l)));
  return b;
}

function formulario(l) {
  const nome = el('input');
  nome.setAttribute('list', 'nomes');
  nome.value = l.nome ?? '';
  const qtd = el('input');
  qtd.type = 'number';
  qtd.min = 1;
  qtd.value = l.qtd;
  const erro = el('p', 'erro');
  erro.setAttribute('role', 'alert');
  const salvar = el('button', 'botao', t('salvar'));
  const f = el('form', 'editar', el('label', '', t('nomeItem'), nome), el('label', '', t('quantidade'), qtd),
    salvar, botao(t('cancelar'), 'botao fraco', () => { editando = null; desenhar(); }), erro);
  f.noValidate = true;
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const achado = Object.keys(ITENS).find((n) => n.toLowerCase() === nome.value.trim().toLowerCase());
    const q = Number(qtd.value);
    if (!achado) { erro.textContent = t('erroNome'); nome.focus(); return; }
    if (!Number.isInteger(q) || q < 1) { erro.textContent = t('erroQtd'); qtd.focus(); return; }
    Object.assign(l, { nome: achado, qtd: q, duvida: false });
    editando = null;
    desenhar();
  });
  return f;
}

function abrir(l) {
  editando = l;
  desenhar();
  document.querySelector('.editar input').focus();
}

function linhaDaLista(l, lugar) {
  const temPreco = preco(l) != null;
  const texto = el('div', '', el('div', 'nome', rotulo(l)));
  if (l.duvida) texto.append(confira(l));
  else if (temPreco && conta(l)) texto.append(el('div', 'conta', conta(l)));
  const mercado = temPreco ? null : linkMercado(l.nome);
  if (mercado) texto.append(mercado);
  const li = el('li', l.duvida ? 'duvida' : '', el('div', 'item',
    el('span', 'lugar', lugar ? t('lugar', lugar) : ''), figura(l.nome), texto,
    temPreco ? valor(total(l)) : el('span', 'total nada', t('semPreco')), botaoCorrigir(l)));
  if (editando === l) li.append(formulario(l));
  return li;
}

/** Arte original da runa, aberta direto do poe2db. Sem internet, o quadro fica só com o texto. */
function figuraRuna(runa) {
  const nome = runa.replace(' Rune', '');
  const img = imagemDeFora(`${ARTE}2DArt/UIImages/InGame/Expedition/Remnant/Remnant${nome === 'Opulent' ? '' : 'Rare'}Rune${nome}.webp`, 'runa-figura');
  img.width = img.height = 88;
  return img;
}

/** Qual das runas destacadas neste print vale mais passar adiante, e com qual recompensa ela vem. */
function melhorRuna() {
  const lidas = linhas.filter((l) => l.passam);
  if (!lidas.length) return null; // Nenhuma runa lida: não inventa.
  const comRuna = lidas.filter((l) => l.passam.length);
  if (!comRuna.length) return el('div', 'passar', el('p', 'rotulo', t('runaTitulo')), el('p', '', t('runaSemBorda')));
  const runa = MELHORES_RUNAS.find((r) => comRuna.some((l) => l.passam.includes(r)));
  if (!runa) return el('div', 'passar', el('p', 'rotulo', t('runaTitulo')), el('p', '', t('runaNenhuma')));
  const vale = (l) => (l.nome && preco(l) != null ? total(l) : -1);
  const vem = comRuna.filter((l) => l.passam.includes(runa)).sort((a, b) => vale(b) - vale(a)).map((l) => (l.nome ? rotulo(l) : l.lido));
  return el('div', 'passar com-figura', figuraRuna(runa), el('div', '',
    el('p', 'rotulo', t('runaTitulo')),
    el('h3', '', runa),
    el('p', '', t('runaEfeito')[runa]),
    el('p', '', t('runaVem'), el('strong', '', vem.join(', '))),
    el('p', 'nota', t('runaFonte'))));
}

function desenhar() {
  const comPreco = linhas.filter((l) => l.nome && preco(l) != null).sort((a, b) => total(b) - total(a));
  const semPreco = linhas.filter((l) => l.nome && preco(l) == null);
  const perdidas = linhas.filter((l) => !l.nome);
  const partes = [];

  if (comPreco.length) {
    const m = comPreco[0];
    const emChaos = total(m) >= 1 ? `${numero(total(m) * PRECOS.chaosPorDivine)} Chaos` : null;
    partes.push(el('div', 'melhor', fruta(),
      el('p', 'rotulo', semPreco.length || perdidas.length || cortada ? t('melhorComPreco') : t('melhorDeTodas')),
      el('div', 'quem', figura(m.nome), el('h2', '', rotulo(m))), valor(total(m), 'p'),
      el('p', 'conta', [conta(m), emChaos].filter(Boolean).join(' · ')), confira(m), botaoCorrigir(m)));
    if (editando === m) partes.push(formulario(m));
  }
  const runa = melhorRuna();
  if (runa) partes.push(runa);
  if (comPreco.length > 1) {
    partes.push(el('ol', 'lista', ...comPreco.slice(1).map((l, i) => linhaDaLista(l, i + 2))));
  }
  if (perdidas.length) {
    partes.push(el('div', 'grupo perdidas',
      el('h3', '', t('perdidas', perdidas.length)),
      el('p', '', t('perdidasNota')),
      el('ul', 'lista', ...perdidas.map((l) => el('li', '',
        ...(editando === l ? [formulario(l)] : [el('code', '', l.lido || t('semTexto')), botao(t('corrigir'), 'lapis', () => abrir(l))]))))));
  }
  if (cortada) partes.push(el('div', 'grupo perdidas', el('h3', '', t('cortada')), el('p', '', t('cortadaNota'))));
  if (semPreco.length) {
    partes.push(el('div', 'grupo', el('h3', '', t('semPrecoTitulo')),
      el('p', '', t('semPrecoNota')),
      el('ul', 'lista', ...semPreco.map((l) => linhaDaLista(l)))));
  }
  $('resultado').replaceChildren(...partes);
}

function mostrarMesa() {
  $('inicio').hidden = true;
  $('mesa').hidden = false;
  window.scrollTo(0, 0);
  avisar(null);
}

/** Mostra um aviso pela chave dele em TEXTOS; null esconde. */
function avisar(chave) {
  avisoAtual = chave;
  $('aviso').textContent = chave ? t(chave) : '';
  $('aviso').hidden = !chave;
}

function verExemplo() {
  mostrarMesa();
  tela = 'exemplo';
  ultimo = null;
  linhas = EXEMPLO.map((l) => ({ ...l }));
  cortada = false;
  editando = null;
  $('print').replaceChildren(el('div', 'falso', el('h3', '', 'Runeshape Combinations'),
    el('ul', '', ...linhas.map((l) => el('li', '', l.nome ? rotulo(l) : '2x Blazing Flux')))));
  desenharMesa();
}

/** Escreve os textos da tela do print, no idioma atual. */
function desenharMesa() {
  $('tituloPrint').textContent = t(tela === 'exemplo' ? 'printExemplo' : 'seuPrint');
  $('notaPrint').textContent = tela === 'exemplo' ? t('notaExemplo') : '';
  if (tela === 'exemplo') { desenhar(); return; }
  $('print').querySelector('img').alt = t('printAlt');
  if (estado === 'pronto') { desenhar(); return; }
  // Nunca mostrar um resultado inventado: sem leitura, sem lista.
  $('resultado').replaceChildren(el('div', `grupo ${estado === 'lendo' ? 'lendo' : 'perdidas'}`,
    el('h3', '', t(estado)), el('p', '', t(`${estado}Nota`))));
}

/** Liga e hora dos preços, no topo. Passou de 3 horas, avisa que estão antigos. */
function mostrarPrecos() {
  if (!PRECOS) {
    avisar('avisoSemPrecos');
    $('melhores').hidden = true;
    $('verExemplo').hidden = true;
    return;
  }
  const quando = new Date(PRECOS.atualizado);
  const horas = Math.floor((Date.now() - quando) / 3600000);
  const dia = quando.toLocaleDateString(t('codigo'), { day: 'numeric', month: 'short' });
  const hora = quando.toLocaleTimeString(t('codigo'), { hour: '2-digit', minute: '2-digit' });
  $('faixaPrecos').replaceChildren(el('strong', '', PRECOS.liga), ` · ${t('precosDe', dia, hora)}`);
  if (horas >= 3) $('faixaPrecos').append(el('span', 'antigos', horas < 48 ? t('antigosHoras', horas) : t('antigosDias', Math.floor(horas / 24))));
}

function mostrarMelhores() {
  const dez = Object.entries(ITENS).filter(([, p]) => p != null).sort((a, b) => b[1] - a[1]).slice(0, 10);
  $('dez').replaceChildren(...dez.map(([nome, p], i) => el('li', '',
    el('span', 'lugar', t('lugar', i + 1)), figura(nome), el('span', 'nome', nome), valor(p))));
}

/** Rumores agrupados pela nota, e as grandes expedições em ordem. */
function mostrarRumores() {
  const notas = [...new Set(RUMORES.map((r) => r.nota))];
  $('rumores').replaceChildren(...notas.map((nota) => el('div', `faixa nota-${nota}`, el('h3', '', nota),
    el('ul', '', ...RUMORES.filter((r) => r.nota === nota).map((r) => el('li', r.tipo,
      el('strong', '', r.rumor), el('span', 'mapa', r.mapa), el('p', '', r[idioma][0]),
      el('p', 'pe', el('span', 'tipo', t('tipos')[r.tipo] + (r.waystone ? ` · Waystone ${r.waystone}+` : '')))))))));
  $('grandes').replaceChildren(...RUMORES.filter((r) => r.tipo === 'grande').map((r, i) => el('li', `nota-${r.nota}`,
    el('span', 'lugar', t('lugar', i + 1)),
    el('div', '', el('strong', '', r.mapa), el('span', 'mapa', r.rumor)),
    el('p', '', `${r[idioma][0]} `, el('span', 'dica', r[idioma][1])),
    el('b', 'selo', r.nota))));
}

/** Drops de cada chefe, do mais caro para o mais barato. Primeiro o chefe com o drop mais valioso. */
function mostrarChefes() {
  const DROPS = PRECOS?.drops ?? {};
  const chefes = CHEFES.map((c) => ({ ...c, lista: [...c.drops].sort((a, b) => (DROPS[b] ?? -1) - (DROPS[a] ?? -1)) }))
    .sort((a, b) => (DROPS[b.lista[0]] ?? -1) - (DROPS[a.lista[0]] ?? -1));
  $('chefes').replaceChildren(...chefes.map((c) => el('article', '',
    el('h2', '', c.nome), el('p', 'mapa', c.onde),
    el('p', '', c[idioma], DROPS[c.alvo] ? ` ${t('alvoHoje', dinheiro(DROPS[c.alvo]))}` : null),
    el('ul', '', ...c.lista.slice(0, 6).map((nome) => el('li', '', figura(nome),
      el('div', 'nome', nome),
      DROPS[nome] != null ? valor(DROPS[nome]) : el('span', 'antes', t('semPreco'))))))));
}

/** Mostra uma lista da página de logbooks por vez. */
const abas = [...document.querySelectorAll('.abas button')];
function abrirAba(aba) {
  for (const b of abas) {
    b.setAttribute('aria-selected', String(b === aba));
    b.tabIndex = b === aba ? 0 : -1;
    $(b.getAttribute('aria-controls')).hidden = b !== aba;
  }
  $('fonteRumores').hidden = aba.id === 'abaChefes'; // As notas são só dos rumores e mapas.
}
abas.forEach((b, i) => {
  b.addEventListener('click', () => abrirAba(b));
  b.addEventListener('keydown', (ev) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (!passo) return;
    const outra = abas[(i + passo + abas.length) % abas.length];
    abrirAba(outra);
    outra.focus();
  });
});

/** O endereço diz qual parte do site está aberta: #logbooks ou preços. */
function mostrarPagina() {
  const logbooks = location.hash === '#logbooks';
  $('paginaPrecos').hidden = $('faixaPrecos').hidden = logbooks;
  $('paginaLogbooks').hidden = !logbooks;
  for (const a of document.querySelectorAll('.paginas a')) {
    if ((a.hash === '#logbooks') === logbooks) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', mostrarPagina);

let ultimo = null;
let cortada = false; // A lista do jogo continua para fora do print.
let estado = 'lendo'; // Do print colado: lendo, pronto, semLista, semMotor ou semMotorLocal.
/** Recebe um print a qualquer momento. O que está na tela só sai depois que a imagem nova abre. */
function receber(arquivo) {
  if (location.hash === '#logbooks') { location.hash = '#precos'; mostrarPagina(); } // O print é sempre da parte de preços.
  if (!arquivo || !arquivo.type.startsWith('image/')) {
    avisar('avisoSemImagem');
    return;
  }
  const endereco = URL.createObjectURL(arquivo);
  const img = el('img');
  ultimo = img;
  img.onload = () => {
    URL.revokeObjectURL(endereco);
    if (ultimo === img) mostrarPrint(img); // Se já veio outro print, este ficou velho.
  };
  img.onerror = () => {
    URL.revokeObjectURL(endereco);
    if (ultimo === img) avisar('avisoImagemRuim');
  };
  img.src = endereco;
}

async function mostrarPrint(img) {
  mostrarMesa();
  tela = 'print';
  linhas = [];
  cortada = false;
  editando = null;
  $('print').replaceChildren(img);
  const mudar = (novo) => { estado = novo; desenharMesa(); };
  mudar('lendo');
  let lido;
  try {
    lido = await lerPrint(img, () => ultimo === img);
  } catch (e) {
    console.error(e);
    if (ultimo === img) mudar(location.protocol === 'file:' ? 'semMotorLocal' : 'semMotor');
    return;
  }
  if (ultimo !== img) return; // Outro print entrou enquanto este era lido.
  if (!lido) { mudar('semLista'); return; }
  linhas = lido.linhas;
  cortada = lido.cortada;
  mudar('pronto');
}

/** O leitor de texto (Tesseract) fica na pasta leitor/ e roda neste computador. São uns 7 MB, só na primeira vez. */
let motor = null;
function ligarMotor() {
  motor ??= (async () => {
    await new Promise((certo, erro) => {
      const s = el('script');
      s.src = 'leitor/tesseract.min.js';
      s.onload = certo;
      s.onerror = () => erro(new Error('leitor/tesseract.min.js não abriu'));
      document.head.append(s);
    });
    const pasta = new URL('leitor', document.baseURI).href;
    const w = await Tesseract.createWorker('eng', 1, { workerPath: `${pasta}/worker.min.js`, corePath: pasta, langPath: pasta });
    // 7 = uma linha só de texto por vez.
    await w.setParameters({ tessedit_pageseg_mode: '7', user_defined_dpi: '150' });
    return w;
  })();
  motor.catch(() => { motor = null; }); // Falhou agora, tenta de novo no próximo print.
  return motor;
}

/** Acha a lista e as runas fora da página, para ela não travar em print grande. Se não der, faz a conta aqui mesmo. */
const VERSAO = new URL(document.currentScript.src).search; // O ?v= que a publicação põe, para não misturar versões.
function analisarFora(pontos) {
  return new Promise((certo, erro) => {
    const w = new Worker(`analise.js${VERSAO}`);
    const fim = (f, v) => { w.terminate(); f(v); };
    w.onmessage = (ev) => fim(certo, ev.data);
    w.onerror = (ev) => { ev.preventDefault(); fim(erro, new Error(ev.message || 'analise.js não abriu')); };
    w.postMessage(pontos);
  }).catch((e) => { console.warn('Análise dentro da página:', e); return LEITURA.analisar(pontos); });
}

/** Devolve as linhas do print, ou null se a lista não estiver nele. */
async function lerPrint(img, aindaVale) {
  const tela = el('canvas');
  tela.width = img.naturalWidth;
  tela.height = img.naturalHeight;
  const c = tela.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0);
  const pontos = c.getImageData(0, 0, tela.width, tela.height);
  const pronto = ligarMotor();
  pronto.catch(() => {}); // O erro é tratado no await lá embaixo.
  await new Promise((r) => setTimeout(r, 30)); // Deixa o "lendo" aparecer antes da conta pesada.
  const achado = await analisarFora(pontos);
  if (!achado) return null;
  const w = await pronto;
  const linhas = [];
  for (const l of achado.linhas) {
    if (!aindaVale()) return null;
    if (l.cortada) continue;
    if (l.falhou) { linhas.push({ lido: '', nome: null, qtd: 1 }); continue; }
    const letras = LEITURA.recortarTexto(pontos, l.texto, achado.s);
    let lido = '';
    if (letras) {
      const q = el('canvas');
      q.width = letras.width;
      q.height = letras.height;
      q.getContext('2d').putImageData(new ImageData(letras.data, letras.width, letras.height), 0, 0);
      lido = (await w.recognize(q)).data.text.trim();
    }
    const { nome, qtd, duvida, passam } = LEITURA.decidir(l, lido);
    linhas.push({ lido, nome, qtd, duvida, passam });
  }
  return { linhas, cortada: achado.linhas.some((l) => l.cortada) };
}

document.addEventListener('paste', (ev) => {
  const item = [...(ev.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
  // Texto colado no campo de correção é texto mesmo; imagem sempre troca o print.
  if (!item && ev.target.closest?.('input')) return;
  ev.preventDefault();
  receber(item?.getAsFile());
});
document.addEventListener('dragover', (ev) => { ev.preventDefault(); $('area').classList.add('solta'); });
document.addEventListener('dragleave', (ev) => { if (!ev.relatedTarget) $('area').classList.remove('solta'); });
document.addEventListener('drop', (ev) => { ev.preventDefault(); $('area').classList.remove('solta'); receber(ev.dataTransfer.files[0]); });
$('escolher').addEventListener('click', () => $('arquivo').click());
$('arquivo').addEventListener('change', (ev) => { if (ev.target.files[0]) receber(ev.target.files[0]); ev.target.value = ''; });
$('verExemplo').addEventListener('click', verExemplo);

/** Reescreve a página inteira no idioma escolhido, sem sair da tela em que a pessoa está. */
function usarIdioma(novo) {
  idioma = novo;
  document.documentElement.lang = t('codigo');
  document.querySelector('meta[name=description]').content = t('descricao');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-t-nome]')) e.setAttribute('aria-label', t(e.dataset.tNome));
  for (const b of document.querySelectorAll('.idioma button')) b.setAttribute('aria-pressed', String(b.value === idioma));
  avisar(avisoAtual);
  mostrarPrecos();
  mostrarMelhores();
  mostrarRumores();
  mostrarChefes();
  if (tela === 'inicio') return;
  const digitado = [...document.querySelectorAll('.editar input')].map((i) => i.value);
  desenharMesa();
  document.querySelectorAll('.editar input').forEach((i, n) => { i.value = digitado[n]; });
}

for (const b of document.querySelectorAll('.idioma button')) {
  b.addEventListener('click', () => {
    usarIdioma(b.value);
    try { localStorage.setItem('idioma', b.value); } catch { /* Não guardou: vale só até fechar a página. */ }
  });
}

/**
 * Preço novo com a página aberta: confere quando a pessoa volta para a aba e a cada 10 minutos.
 * Sem internet, ou se vier algo estranho, ficam os preços que já estavam, com a hora deles à vista.
 */
let conferido = Date.now();
const versaoDoSite = PRECOS?.versao;
/** Saiu versão nova do site: recarrega a aba antiga, uma vez só e nunca com um print na tela. */
function renovar(versao) {
  if (!versao || !$('mesa').hidden) return false;
  try {
    if (sessionStorage.getItem('renovada') === versao) return false;
    sessionStorage.setItem('renovada', versao);
  } catch { return false; } // Sem onde anotar, poderia recarregar sem parar.
  location.reload();
  return true;
}
async function buscarPrecos() {
  if (document.hidden || location.protocol === 'file:' || Date.now() - conferido < 60000) return;
  conferido = Date.now();
  try {
    const r = await fetch('precos.js', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`precos.js respondeu ${r.status}`);
    const texto = await r.text();
    const novos = JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1));
    if (!novos.itens || !(novos.chaosPorDivine > 0)) throw new Error('precos.js veio incompleto');
    if (PRECOS && !(new Date(novos.atualizado) > new Date(PRECOS.atualizado))) return;
    PRECOS = novos;
    ITENS = novos.itens;
    IMAGENS = { ...novos.imagens, ...window.ARTES };
    if (novos.versao !== versaoDoSite && renovar(novos.versao)) return;
  } catch (e) {
    console.warn('Preços não conferidos agora:', e);
    return;
  } finally {
    if (PRECOS) mostrarPrecos(); // A idade dos preços muda mesmo sem preço novo.
  }
  usarIdioma(idioma); // Refaz as contas da página inteira, sem perder o print nem o que está sendo digitado.
}
document.addEventListener('visibilitychange', buscarPrecos);
setInterval(buscarPrecos, 10 * 60000);

usarIdioma(idioma);
mostrarPagina();
$('nomes').append(...Object.keys(ITENS).map((n) => { const o = el('option'); o.value = n; return o; }));

// Símbolos inventados para o Jambo Exile, em volta da fruta.
['M10 3l4 5-4 5-4-5zM10 13v4', 'M5 4h10L5 16h10z', 'M5 4v12M15 4v12M5 4l10 12M15 4L5 16', 'M5 4v6l5 6 5-6V4',
  'M4 16L10 4l6 12M7 10h6', 'M5 5h10v6H5zM10 11v5', 'M5 16V4l10 6z', 'M10 4a6 6 0 1 0 .01 0M10 9v2'].forEach((d, i) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('class', 'runa');
  const a = (i / 8) * 2 * Math.PI - Math.PI / 2;
  svg.style.cssText = `--i:${i};transform:translate(${(Math.cos(a) * 113).toFixed(1)}px,${(Math.sin(a) * 113).toFixed(1)}px)`;
  svg.append(p);
  $('roda').append(svg);
});

// Deixa o leitor de texto pronto antes do primeiro print. Se falhar, o aviso aparece só quando alguém colar um.
if (location.protocol !== 'file:') setTimeout(() => ligarMotor().catch(() => {}), 1500);
