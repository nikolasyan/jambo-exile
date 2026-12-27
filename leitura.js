'use strict';
// Leitura do print: acha as faixas de pergaminho, reconhece as runas e compara o texto com os nomes reais.
// Só contas sobre os pixels e as letras, sem mexer na página. Tudo roda no navegador de quem usa.
// As medidas valem para uma faixa de 485 pixels de largura e são ajustadas ao tamanho de cada print.
(function (raiz) {
  const LARGURA = 485, ALTURA = 38, PASSO = 40.4, LADO = 28.3, GRADE = 20;

  const brilho = (img) => {
    const { data, width, height } = img;
    const L = new Uint8Array(width * height);
    for (let i = 0; i < L.length; i++) L[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
    return L;
  };
  const mediana = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];

  /** Trechos claros e largos, linha por linha, juntos em faixas alinhadas. */
  function faixasCom(L, W, H, corte) {
    const vao = Math.min(W * 0.05, 34 * Math.max(1, H / 1080));
    const minimo = Math.max(180, W * 0.12);
    const faixas = [];
    let aberta = [];
    for (let y = 0; y < H; y++) {
      const trechos = [];
      let ini = -1, ult = -1, n = 0;
      const fecha = () => { if (ini >= 0 && ult - ini >= minimo && n > (ult - ini) * 0.45) trechos.push([ini, ult]); };
      for (let x = 0, i = y * W; x < W; x++, i++) {
        if (L[i] <= corte) continue;
        if (ini < 0 || x - ult > vao) { fecha(); ini = x; n = 0; }
        ult = x; n++;
      }
      fecha();
      for (const [a, b] of trechos) {
        let f = aberta.find((q) => Math.abs(q.b - b) < minimo * 0.12 && y - q.y1 <= 4);
        if (!f) { f = { y0: y, as: [], bs: [], b }; aberta.push(f); faixas.push(f); }
        f.y1 = y; f.as.push(a); f.bs.push(b); f.b = b;
      }
      aberta = aberta.filter((q) => y - q.y1 <= 4);
    }
    return faixas.filter((f) => f.y1 > f.y0).map((f) => ({ y0: f.y0, y1: f.y1, a: mediana(f.as), b: mediana(f.bs) }));
  }

  /** Conjuntos de faixas com a mesma borda direita e a altura certa para a largura: um palpite por corte de brilho. */
  function acharFaixas(img) {
    const L = brilho(img), { width: W, height: H } = img;
    const palpites = [];
    for (const corte of [145, 130, 115, 160]) {
      const todas = faixasCom(L, W, H, corte);
      let melhor = [];
      for (const f of todas) {
        const s = (f.b - f.a) / LARGURA, h = f.y1 - f.y0 + 1;
        if (h < ALTURA * s * 0.8 || h > ALTURA * s * 1.15) continue;
        const irmas = todas.filter((q) => Math.abs(q.b - f.b) < 10 * s && Math.abs(q.a - f.a) < 70 * s
          && q.y1 - q.y0 + 1 >= ALTURA * s * 0.8 && q.y1 - q.y0 < ALTURA * s * 2.3);
        if (irmas.length > melhor.length) melhor = irmas;
      }
      if (!melhor.length) continue;
      const a = mediana(melhor.map((f) => f.a)), b = mediana(melhor.map((f) => f.b));
      if (!palpites.some((p) => Math.abs(p.a - a) < 3 && Math.abs(p.b - b) < 3)) palpites.push({ faixas: melhor, a, b, s: (b - a) / LARGURA });
    }
    return palpites;
  }

  /** Quanto cada ponto da runa foge da cor do fundo dela. Serve para traço preto, roxo, branco ou amarelo. */
  function quadro(img, cx, cy, s) {
    const lado = LADO * s, N = GRADE, soma = [];
    const { data, width: W, height: H } = img;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (const dy of [0.25, 0.75]) for (const dx of [0.25, 0.75]) {
        const x = Math.round(cx + ((i + dx) / N - 0.5) * lado), y = Math.round(cy + ((j + dy) / N - 0.5) * lado);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = (y * W + x) * 4;
        r += data[k]; g += data[k + 1]; b += data[k + 2]; n++;
      }
      soma.push(n ? [r / n, g / n, b / n] : [0, 0, 0]);
    }
    const f = [0, 1, 2].map((c) => mediana(soma.map((p) => p[c])));
    return soma.map((p) => Math.min(120, Math.abs(p[0] - f[0]) + Math.abs(p[1] - f[1]) + Math.abs(p[2] - f[2])));
  }

  function normal(v) {
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    let q = 0;
    const o = Float32Array.from(v, (x) => x - m);
    for (const x of o) q += x * x;
    q = Math.sqrt(q) || 1;
    return o.map((x) => x / q);
  }

  let modelos;
  function prepararModelos() {
    modelos ??= Object.entries(raiz.ASSINATURAS).map(([nome, s]) => ({ nome, v: normal([...s].map((c) => parseInt(c, 16))) }));
    return modelos;
  }

  /** Runa mais parecida num ponto, e quanto ela ganha da segunda. */
  function reconhecer(img, cx, cy, s, folga) {
    const notas = new Map();
    for (let dy = -folga; dy <= folga; dy++) for (let dx = -folga; dx <= folga; dx++) {
      const q = normal(quadro(img, cx + dx * s, cy + dy * s, s));
      for (const m of prepararModelos()) {
        let t = 0;
        for (let i = 0; i < q.length; i++) t += q[i] * m.v[i];
        if (t > (notas.get(m.nome) ?? -1)) notas.set(m.nome, t);
      }
    }
    const [um, dois] = [...notas].sort((x, y) => y[1] - x[1]);
    return { cx, cy, nome: um[0], nota: um[1], folga: um[1] - dois[1], notas };
  }

  /** Borda dourada = passa adiante. Conta os pontos dourados em volta da runa, por fora da borda normal. */
  function borda(img, cx, cy, s) {
    const { data, width: W, height: H } = img;
    let ouro = 0, azul = 0, n = 0;
    for (let k = -16; k <= 16; k++) for (const [dx, dy] of [[k, 18], [-18.5, k], [18.5, k], [k, 17], [-17.5, k], [17.5, k]]) {
      const x = Math.round(cx + dx * s), y = Math.round(cy + dy * s);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = (y * W + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
      n++;
      if (r - b > 62 && g - b > 38) ouro++;
      if (b - r > 15) azul++;
    }
    return { ouro: ouro / n, azul: azul / n };
  }

  /** Combinações do jogo, com a chance de cada uma pelas runas desta faixa. Soma por runa: sequência certa e completa ganha. */
  function porRunas(casas) {
    return raiz.COMBINACOES.map(([nome, qtd, runas]) => {
      let soma = 0;
      runas.forEach((r, k) => { soma += (casas[k]?.notas.get(r) ?? -1) - 0.2; });
      return { nome, qtd, runas, soma, media: soma / runas.length + 0.2 };
    }).sort((x, y) => y.soma - x.soma);
  }

  function runasDaFaixa(img, f, x0, passo, s) {
    const casas = [];
    for (let k = 0; k < 10; k++) {
      const cx = x0 + k * passo, cy = f.y0 + 18 * s;
      if (cx > f.b) break;
      const r = reconhecer(img, cx, cy, s, 2);
      if (!k && (r.nota < 0.35 || r.folga < 0.08)) break; // Sem runa na primeira casa, a faixa é só texto.
      casas.push({ ...r, ...borda(img, cx, cy, s) });
    }
    if (casas.length < 2) return { casas: [], combos: [], n: 0 };
    const combos = porRunas(casas);
    // Sem combinação conhecida parecida, conta só as runas nítidas.
    let n = combos[0].runas.length;
    if (combos[0].media < 0.38) { n = 0; while (casas[n]?.nota > 0.5 && casas[n].folga > 0.12) n++; }
    return { casas, combos, n };
  }

  /** Altura de cada linha: onde as duas primeiras casas têm runas. Não depende do brilho do print. */
  function acharLinhas(img, x0, s) {
    const notas = [];
    const passo = Math.max(1, Math.round(s));
    for (let y = Math.ceil(16 * s); y < img.height - 14 * s; y += passo) {
      let soma = 0;
      for (const k of [0, 1]) {
        const q = normal(quadro(img, x0 + k * PASSO * s, y, s));
        let maior = 0;
        for (const m of prepararModelos()) {
          let n = 0;
          for (let i = 0; i < q.length; i++) n += q[i] * m.v[i];
          if (n > maior) maior = n;
        }
        soma += maior / 2;
      }
      notas.push([y, soma]);
    }
    const certas = [];
    for (const [y, n] of notas.filter((q) => q[1] > 0.5).sort((a, b) => b[1] - a[1])) {
      if (certas.every((c) => Math.abs(c - y) > 30 * s)) certas.push(y);
    }
    return certas.sort((a, b) => a - b);
  }

  /** Tudo que dá para saber do print sem ler as letras. */
  function analisar(img) {
    // A borda esquerda muda com a moldura da runa; acerta a posição comparando as duas primeiras runas.
    let melhor = { nota: 0 };
    for (const g of acharFaixas(img)) for (let ds = -0.02; ds <= 0.021; ds += 0.01) for (let dx = -6; dx <= 6; dx++) {
      const s = g.s * (1 + ds), x0 = g.b - 468.3 * s + dx * s;
      let nota = 0;
      const provas = g.faixas.slice(0, 4);
      for (const f of provas) for (const k of [0, 1]) nota += reconhecer(img, x0 + k * PASSO * s, f.y0 + 18 * s, s, 0).nota / provas.length / 2;
      if (nota > melhor.nota) melhor = { nota, s, x0, b: g.b };
    }
    if (melhor.nota < 0.4) return null;
    const { s, x0, b } = melhor;
    const ys = acharLinhas(img, x0, s);
    if (!ys.length) return null;

    // Brilho do papel numa altura, longe das runas e das letras mais compridas.
    const L = brilho(img);
    const papel = (y) => {
      const v = [];
      for (let x = Math.round(x0 + 130 * s); x < b - 5 * s; x++) v.push(L[Math.round(y) * img.width + x] ?? 0);
      return y < 0 || y >= img.height ? 0 : mediana(v);
    };
    // Outra faixa logo depois da última, ou antes da primeira: a lista continua fora do print.
    const continua = (y, daqui) => papel(y) > papel(daqui) * 0.8;

    const linhas = [];
    if (continua(ys[0] - 30 * s, ys[0] - 15 * s)) linhas.push({ cortada: true });
    ys.forEach((cy, i) => {
      const f = { y0: cy - 18 * s, y1: cy + 19 * s, b };
      const { casas, combos, n } = runasDaFaixa(img, f, x0, PASSO * s, s);
      const fim = x0 + (Math.max(n, 2) - 0.5) * PASSO * s + 3 * s;
      let texto = { x: fim, y: f.y0, w: b - fim + 6 * s, h: ALTURA * s };
      // Nome comprido fica embaixo das runas.
      const alta = !recortarTexto(img, texto, s);
      if (alta) texto = { x: x0, y: f.y0 + 37 * s, w: b - x0 + 6 * s, h: 34 * s };
      linhas.push({ f, casas, combos, n, texto });
      const altura = (alta ? 81 : 47.2) * s;
      const falta = ys[i + 1] - cy - altura;
      if (falta > 30 * s) linhas.push({ falhou: true });
      if (i === ys.length - 1 && continua(cy - 18 * s + altura + 2 * s, cy - 15 * s)) linhas.push({ cortada: true });
    });
    marcarDouradas(linhas);
    return { linhas, s, x0 };
  }

  /** O dourado fica nas mesmas posições em todas as linhas do print, então cada posição decide pelo conjunto. */
  function marcarDouradas(linhas) {
    const lidas = linhas.filter((l) => l.n);
    for (let k = 0; k < 10; k++) {
      const v = lidas.filter((l) => k < l.n).map((l) => l.casas[k].ouro);
      const sim = v.length > 0 && mediana(v) > 0.3;
      for (const l of lidas) if (k < l.n) l.casas[k].dourada = sim;
    }
  }

  /** Recorta só as letras: elas são escuras e ficam encostadas à direita. Mancha do papel fica de fora. */
  function recortarTexto(img, c, s) {
    const { data, width: W, height: H } = img;
    const y0 = Math.max(0, Math.round(c.y + 4 * s)), y1 = Math.min(H, Math.round(c.y + c.h - 3 * s));
    const x0 = Math.max(0, Math.round(c.x)), x1 = Math.min(W, Math.round(c.x + c.w - 7 * s));
    const L = (x, y) => { const i = (y * W + x) * 4; return 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]; };
    if (y1 <= y0 || x1 <= x0) return null;
    const tons = [];
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) tons.push(L(x, y));
    const claro = mediana(tons);
    let ini = null, fim = null, vazio = 0;
    for (let x = x1 - 1; x >= x0; x--) {
      let n = 0;
      for (let y = y0; y < y1; y++) if (L(x, y) < claro * 0.5) n++;
      if (n >= Math.max(1, 1.5 * s)) { fim ??= x; ini = x; vazio = 0; } else if (fim != null && ++vazio > 20 * s) break;
    }
    if (fim == null || fim - ini < 40 * s) return null; // Mancha, não palavra.
    ini = Math.max(x0, ini - 3); fim = Math.min(W - 1, fim + 3);
    // Letras de uns 100 pixels de altura de faixa: é onde o leitor de texto erra menos.
    const k = 3 / s, m = 12, w = Math.round((fim - ini + 1) * k), h = Math.round((y1 - y0) * k);
    const saida = { width: w + 2 * m, height: h + 2 * m, data: new Uint8ClampedArray((w + 2 * m) * (h + 2 * m) * 4).fill(255) };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const fx = Math.min(fim - ini - 0.001, Math.max(0, (i + 0.5) / k - 0.5)), fy = Math.min(y1 - y0 - 1.001, Math.max(0, (j + 0.5) / k - 0.5));
      const X = ini + Math.floor(fx), Y = y0 + Math.floor(fy), u = fx % 1, v = fy % 1;
      const l = (L(X, Y) * (1 - u) + L(X + 1, Y) * u) * (1 - v) + (L(X, Y + 1) * (1 - u) + L(X + 1, Y + 1) * u) * v;
      const o = ((j + m) * saida.width + i + m) * 4;
      saida.data[o] = saida.data[o + 1] = saida.data[o + 2] = (l / claro - 0.26) * 420;
    }
    return saida;
  }

  const limpo = (s) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();

  /** 1 = igual, 0 = nada a ver. Conta letras trocadas, a mais e a menos. */
  function parecido(a, b) {
    let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const at = [i];
      for (let j = 1; j <= b.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      ant = at;
    }
    return 1 - ant[b.length] / Math.max(a.length, b.length, 1);
  }

  /** Separa quantidade e nome. "Skill Level 20: Skyfall" é a gema "Skyfall (Level 20)" da lista. */
  function separar(lido) {
    let nome = lido.replace(/\s+/g, ' ').trim(), qtd = null;
    const gema = nome.match(/skill\s*level\s*(\d+)\s*[:;.]?\s*(.+)$/i);
    if (gema) return { qtd: null, nome: gema[1] === '20' ? `${gema[2]} (Level 20)` : gema[2], nivel: gema[1] };
    const m = nome.match(/(?:^|[^\w(])(\d{1,2})\s*[xX×]\s*(?=[A-Za-z])/);
    if (m) { qtd = +m[1]; nome = nome.slice(m.index + m[0].length); }
    return { qtd, nome, nivel: nome.match(/level\s*(\d+)/i)?.[1] ?? null };
  }

  /** Junta o texto e as runas numa resposta só. Se um desmente o outro, a resposta sai com dúvida. */
  function decidir(linha, lido) {
    const { qtd, nome, nivel } = separar(lido);
    const alvo = limpo(nome);
    const medidas = new Map();
    const texto = (n) => { if (!medidas.has(n)) medidas.set(n, parecido(alvo, limpo(n.replace(/^5x /, '')))); return medidas.get(n); };
    const lista = (linha.combos.length ? linha.combos : porRunas([])).map((c) => {
      const nv = c.nome.match(/Level (\d+)/)?.[1] ?? null;
      const certo = texto(c.nome) - (nivel && nv && nv !== nivel ? 0.3 : 0);
      const runas = linha.combos.length ? c.media : 0;
      return { ...c, texto: certo, total: certo + runas * 0.8 + (qtd === c.qtd ? 0.08 : 0) };
    }).sort((x, y) => y.total - x.total);
    const um = lista[0];
    const outro = lista.find((c) => c.nome !== um.nome);
    const saida = { lido, texto: um.texto, runas: um.media, folga: um.total - outro.total, segunda: outro.nome };
    if (um.texto < 0.55 && !(um.media > 0.5 && um.texto > 0.3)) return { ...saida, nome: null, qtd: qtd ?? 1, passam: [] };
    // "5x Random Currency" já é o nome inteiro da recompensa.
    const quantas = /^\dx /.test(um.nome) ? 1 : qtd ?? um.qtd;
    const quantidadeCerta = /^\dx /.test(um.nome) || qtd === um.qtd || (qtd == null && um.media > 0.4);
    const runasFecham = um.media > 0.38;
    const duvida = um.texto < 0.8 || !quantidadeCerta || (!runasFecham && um.texto < 0.93) || saida.folga < 0.08;
    const passam = linha.casas.slice(0, linha.n).flatMap((c, k) => {
      if (!c.dourada) return [];
      const r = runasFecham && um.runas.length === linha.n ? um.runas[k] : c.folga > 0.12 ? c.nome : null;
      return r ? [`${r} Rune`] : [];
    });
    return { ...saida, nome: um.nome, qtd: quantas, duvida, passam };
  }

  raiz.LEITURA = { esquecer: () => { modelos = null; }, analisar, acharFaixas, recortarTexto, quadro, normal, separar, parecido, decidir };
})(globalThis);
