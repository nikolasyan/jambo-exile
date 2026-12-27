'use strict';

// ---------------------------------------------------------------------------
// Dados de EXEMPLO. Os preços são reais (poe.ninja, 27/12/2026), em Divine,
// mas ficam parados: o precos.json atualizado sozinho ainda será feito.
// `null` = item conhecido, sem preço de mercado.
// ---------------------------------------------------------------------------
const EXEMPLO = {
  liga: 'Conquerors of Wraeclast',
  data: '27/12/2026',
  chaosPorDivine: 23.28,
  precos: {
    'Divine Orb': 1,
    'Perfect Exalted Orb': 2.31,
    'Greater Exalted Orb': 0.017,
    'Exalted Orb': 0.002799,
    'Chaos Orb': 0.04296,
    "Uhtred's Saga": 0.58,
    'Charging Rune': 0.1285,
    'Greater Charging Rune': 0.004731,
    'Blazing Flux': 0.0684,
    'Skyfall (Level 20)': null,
    'Unique Belt': null,
  },
  linhas: [
    { lido: '3x Exalted Orb', nome: 'Exalted Orb', qtd: 3 },
    { lido: 'Skyfall (Level 20)', nome: 'Skyfall (Level 20)', qtd: 1 },
    { lido: 'Perfect Exalted Orb', nome: 'Perfect Exalted Orb', qtd: 1 },
    { lido: 'Char ing Rune', nome: 'Charging Rune', qtd: 1, duvida: true },
    { lido: "Uhtred's Saga", nome: "Uhtred's Saga", qtd: 1 },
    { lido: '10x Chaos Orb', nome: 'Chaos Orb', qtd: 10 },
    { lido: 'Unique Belt', nome: 'Unique Belt', qtd: 1 },
    { lido: '2x Bla ng F ux', nome: null, qtd: 2 },
  ],
};

const $ = (id) => document.getElementById(id);
let linhas = [];
let editando = null;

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

const numero = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Em Chaos; a partir de 1 Divine, em Divine. */
function dinheiro(divine) {
  if (divine >= 1) return `${numero(divine)} Divine`;
  const chaos = divine * EXEMPLO.chaosPorDivine;
  return chaos < 0.01 ? 'menos de 0,01 Chaos' : `${numero(chaos)} Chaos`;
}

const preco = (l) => EXEMPLO.precos[l.nome];
const total = (l) => preco(l) * l.qtd;
const rotulo = (l) => (l.qtd > 1 ? `${l.qtd}x ${l.nome}` : l.nome);
/** Preço de uma unidade. Abaixo de 1 Chaos ganha uma casa a mais, para a conta fechar aos olhos. */
function unidade(divine) {
  const chaos = divine * EXEMPLO.chaosPorDivine;
  if (chaos >= 1 || chaos < 0.001) return dinheiro(divine);
  return `${chaos.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} Chaos`;
}
const conta = (l) => (l.qtd > 1 ? `${l.qtd} × ${unidade(preco(l))}` : null);
const confira = (l) => (l.duvida ? el('p', 'confira', `Confira: li “${l.lido}”`) : null);

function botaoCorrigir(l) {
  const b = botao('Corrigir', 'lapis', () => abrir(l));
  b.setAttribute('aria-label', `Corrigir ${rotulo(l)}`);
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
  const salvar = el('button', 'botao', 'Salvar');
  const f = el('form', 'editar', el('label', '', 'Nome do item', nome), el('label', '', 'Quantidade', qtd),
    salvar, botao('Cancelar', 'botao fraco', () => { editando = null; desenhar(); }), erro);
  f.noValidate = true;
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const achado = Object.keys(EXEMPLO.precos).find((n) => n.toLowerCase() === nome.value.trim().toLowerCase());
    const q = Number(qtd.value);
    if (!achado) { erro.textContent = 'Esse nome não está na lista de recompensas. Comece a digitar e escolha uma das sugestões.'; nome.focus(); return; }
    if (!Number.isInteger(q) || q < 1) { erro.textContent = 'A quantidade precisa ser um número inteiro, de 1 para cima.'; qtd.focus(); return; }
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
  const li = el('li', l.duvida ? 'duvida' : '', el('div', 'item',
    el('span', 'lugar', lugar ? `${lugar}º` : ''), texto,
    el('span', temPreco ? 'total' : 'total nada', temPreco ? dinheiro(total(l)) : 'sem preço'), botaoCorrigir(l)));
  if (editando === l) li.append(formulario(l));
  return li;
}

function desenhar() {
  const comPreco = linhas.filter((l) => l.nome && preco(l) != null).sort((a, b) => total(b) - total(a));
  const semPreco = linhas.filter((l) => l.nome && preco(l) == null);
  const perdidas = linhas.filter((l) => !l.nome);
  const partes = [];

  if (comPreco.length) {
    const m = comPreco[0];
    const emChaos = total(m) >= 1 ? `${numero(total(m) * EXEMPLO.chaosPorDivine)} Chaos` : null;
    partes.push(el('div', 'melhor', fruta(),
      el('p', 'rotulo', semPreco.length || perdidas.length ? 'Melhor entre as que têm preço' : 'Melhor recompensa'),
      el('h2', '', rotulo(m)), el('p', 'total', dinheiro(total(m))),
      el('p', 'conta', [conta(m), emChaos].filter(Boolean).join(' · ')), confira(m), botaoCorrigir(m)));
    if (editando === m) partes.push(formulario(m));
    partes.push(el('ol', 'lista', ...comPreco.slice(1).map((l, i) => linhaDaLista(l, i + 2))));
  }
  if (perdidas.length) {
    partes.push(el('div', 'grupo perdidas',
      el('h3', '', perdidas.length === 1 ? '1 linha não foi reconhecida' : `${perdidas.length} linhas não foram reconhecidas`),
      el('p', '', 'A lista está incompleta até você corrigir.'),
      el('ul', 'lista', ...perdidas.map((l) => el('li', '',
        ...(editando === l ? [formulario(l)] : [el('code', '', l.lido), botao('Corrigir', 'lapis', () => abrir(l))]))))));
  }
  if (semPreco.length) {
    partes.push(el('div', 'grupo', el('h3', '', 'Sem preço de mercado'),
      el('p', '', 'Podem valer algo, mas não há como comparar.'),
      el('ul', 'lista', ...semPreco.map((l) => linhaDaLista(l)))));
  }
  $('resultado').replaceChildren(...partes);
}

function mostrarMesa() {
  $('inicio').hidden = true;
  $('mesa').hidden = false;
  avisar('');
}

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

function verExemplo() {
  mostrarMesa();
  ultimo = null;
  linhas = EXEMPLO.linhas.map((l) => ({ ...l }));
  editando = null;
  $('tituloPrint').textContent = 'Print de exemplo';
  $('notaPrint').textContent = 'O retângulo rosa marca a parte que o site lê.';
  $('print').replaceChildren(el('div', 'falso', el('h3', '', 'Runeshape Combinations'),
    el('ul', '', ...linhas.map((l) => el('li', '', l.nome ? rotulo(l) : '2x Blazing Flux')))));
  $('precos').replaceChildren(el('strong', '', EXEMPLO.liga), ` · exemplo com preços de ${EXEMPLO.data}`);
  desenhar();
}

let ultimo = null;
/** Recebe um print a qualquer momento. O que está na tela só sai depois que a imagem nova abre. */
function receber(arquivo) {
  if (!arquivo || !arquivo.type.startsWith('image/')) {
    avisar('Não encontrei uma imagem no que você colou. Tire o print com Win + Shift + S e cole de novo com Ctrl + V.');
    return;
  }
  const endereco = URL.createObjectURL(arquivo);
  const img = el('img');
  img.alt = 'Print que você colou';
  ultimo = img;
  img.onload = () => {
    URL.revokeObjectURL(endereco);
    if (ultimo === img) mostrarPrint(img); // Se já veio outro print, este ficou velho.
  };
  img.onerror = () => {
    URL.revokeObjectURL(endereco);
    if (ultimo === img) avisar('Não consegui abrir essa imagem. O arquivo pode estar danificado. Tire outro print e tente de novo.');
  };
  img.src = endereco;
}

function mostrarPrint(img) {
  mostrarMesa();
  linhas = [];
  editando = null;
  $('tituloPrint').textContent = 'Seu print';
  $('notaPrint').textContent = '';
  $('print').replaceChildren(img);
  $('precos').replaceChildren();
  // Nunca mostrar um resultado inventado: sem leitura, sem lista.
  $('resultado').replaceChildren(el('div', 'grupo', el('h3', '', 'A leitura do print ainda não foi feita'),
    el('p', '', 'O site já recebe a imagem, mas esta versão mostra só o visual. Para conhecer o resultado, clique no logo e depois em “Ver um exemplo”.')));
  window.scrollTo(0, 0);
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

$('nomes').append(...Object.keys(EXEMPLO.precos).map((n) => { const o = el('option'); o.value = n; return o; }));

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
