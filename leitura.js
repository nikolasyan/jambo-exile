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
    const N = GRADE, { data, width: W, height: H } = img;
    const xs = pontos(cx, s, W), ys = pontos(cy, s, H);
    const saida = new Float32Array(N * N);
    CANAIS.fill(0);
    CONTAGEM.fill(0);
    for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let v = 2 * j; v < 2 * j + 2; v++) for (let u = 2 * i; u < 2 * i + 2; u++) {
        if (xs[u] < 0 || ys[v] < 0) continue;
        const k = (ys[v] * W + xs[u]) * 4;
        r += data[k]; g += data[k + 1]; b += data[k + 2]; n++;
      }
      if (n) { r /= n; g /= n; b /= n; }
      CANAIS[p * 3] = r; CANAIS[p * 3 + 1] = g; CANAIS[p * 3 + 2] = b;
      CONTAGEM[r | 0]++; CONTAGEM[256 + (g | 0)]++; CONTAGEM[512 + (b | 0)]++;
    }
    const [fr, fg, fb] = [0, 256, 512].map((c) => {
      let soma = 0, i = 0;
      while ((soma += CONTAGEM[c + i]) <= N * N / 2) i++;
      return i + 0.5;
    });
    for (let p = 0; p < N * N; p++) {
      saida[p] = Math.min(120, Math.abs(CANAIS[p * 3] - fr) + Math.abs(CANAIS[p * 3 + 1] - fg) + Math.abs(CANAIS[p * 3 + 2] - fb));
    }
    return saida;
  }
  const CANAIS = new Float32Array(GRADE * GRADE * 3), CONTAGEM = new Uint16Array(768);

  /** Os dois pontos de cada casinha da grade num eixo. Fora do print vira -1. */
  function pontos(centro, s, limite) {
    const v = new Int32Array(GRADE * 2);
    for (let i = 0; i < v.length; i++) {
      const p = Math.round(centro + ((i + 0.5) / v.length - 0.5) * LADO * s);
      v[i] = p < 0 || p >= limite ? -1 : p;
    }
    return v;
  }

  function normal(v) {
    let m = 0, q = 0;
    for (let i = 0; i < v.length; i++) m += v[i] / v.length;
    const o = new Float32Array(v.length);
    for (let i = 0; i < v.length; i++) { o[i] = v[i] - m; q += o[i] * o[i]; }
    q = Math.sqrt(q) || 1;
    for (let i = 0; i < v.length; i++) o[i] /= q;
    return o;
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

  const nota = (q, v) => { let n = 0; for (let i = 0; i < q.length; i++) n += q[i] * v[i]; return n; };

  /**
   * Altura e combinação provável de cada linha. Olha todas as runas juntas e aceita cada uma um pouco fora do lugar,
   * então uma runa apagada ou uma medida um pouco errada não derruba a linha. Não depende do brilho do print.
   */
  function acharLinhas(img, x0, s, desvios) {
    const M = prepararModelos(), CASAS = 5, passo = Math.max(1, Math.round(s));
    const indice = new Map(M.map((m, i) => [m.nome, i]));
    const combos = raiz.COMBINACOES.map((c) => c[2].slice(0, CASAS).map((r) => indice.get(r) ?? -1));
    const ys = [];
    for (let y = Math.ceil(16 * s); y < img.height - 14 * s; y += passo) ys.push(y);
    // exatas[linha][casa * modelos + modelo]: melhor nota entre os desvios para os lados.
    const exatas = ys.map((y) => {
      const v = new Float32Array(CASAS * M.length).fill(-1);
      for (let k = 0; k < CASAS; k++) for (const dx of desvios) {
        const q = normal(quadro(img, x0 + (k * PASSO + dx) * s, y, s));
        M.forEach((m, i) => { const n = nota(q, m.v), j = k * M.length + i; if (n > v[j]) v[j] = n; });
      }
      return v;
    });
    const achadas = ys.map((y, i) => {
      const solta = exatas[i].slice();
      for (const v of exatas.slice(Math.max(0, i - 2), i + 3)) for (let j = 0; j < v.length; j++) if (v[j] > solta[j]) solta[j] = v[j];
      let melhor = { soma: 0 };
      // Duas runas nítidas bastam, mesmo numa combinação que não está na lista.
      const um = Math.max(...solta.subarray(0, M.length)), dois = Math.max(...solta.subarray(M.length, 2 * M.length));
      if (um + dois > 1.1) melhor = { soma: um + dois - 0.4, firme: 0, runas: null };
      for (const c of combos) {
        let soma = 0, firme = 0;
        c.forEach((m, k) => { if (m < 0) return; soma += solta[k * M.length + m] - 0.2; firme += exatas[i][k * M.length + m]; });
        if (soma > melhor.soma) melhor = { soma, firme, runas: c, media: soma / c.length + 0.2 };
      }
      return { y, ...melhor };
    }).filter((l) => l.soma > 0.75 && (!l.runas || l.media > 0.4));
    const certas = [];
    for (const l of achadas.sort((a, b) => b.soma + b.firme * 0.3 - a.soma - a.firme * 0.3)) {
      if (certas.every((c) => Math.abs(c.y - l.y) > 30 * s)) certas.push(l);
    }
    return certas.sort((a, b) => a.y - b.y);
  }

  /** Com as linhas achadas, acerta a escala e o começo usando todas as runas delas. */
  function acertarMedida(img, linhas, x0, s) {
    const M = prepararModelos(), provas = linhas.filter((l) => l.runas).slice(0, 6);
    if (!provas.length) return { x0, s };
    const medir = (x, e, dys) => {
      let soma = 0;
      for (const l of provas) {
        let maior = -1;
        for (const dy of dys) {
          let n = 0;
          l.runas.forEach((m, k) => { if (m >= 0) n += nota(normal(quadro(img, x + k * PASSO * e, l.y + dy * s, e)), M[m].v) / l.runas.length; });
          if (n > maior) maior = n;
        }
        soma += maior;
      }
      return soma;
    };
    let melhor = { n: -1, x0, s };
    for (let ds = -0.03; ds <= 0.0301; ds += 0.01) for (let dx = -3; dx <= 3; dx++) {
      const n = medir(x0 + dx * s, s * (1 + ds), [-1.5, 0, 1.5]);
      if (n > melhor.n) melhor = { n, x0: x0 + dx * s, s: s * (1 + ds) };
    }
    const meio = melhor;
    for (const ds of [-0.005, 0, 0.005]) for (const dx of [-0.5, 0, 0.5]) {
      const n = medir(meio.x0 + dx * s, meio.s * (1 + ds), [-1.5, -0.75, 0, 0.75, 1.5]);
      if (n > melhor.n) melhor = { n, x0: meio.x0 + dx * s, s: meio.s * (1 + ds) };
    }
    return melhor;
  }

  /** Nota da runa mais parecida num ponto. */
  function parecida(img, cx, cy, s) {
    const q = normal(quadro(img, cx, cy, s));
    let maior = -1;
    for (const m of prepararModelos()) maior = Math.max(maior, nota(q, m.v));
    return maior;
  }

  /** Tudo que dá para saber do print sem ler as letras. */
  function analisar(img) {
    // A borda esquerda muda com a moldura da runa; acerta a posição comparando as duas primeiras runas.
    let melhor = { nota: 0 };
    for (const g of acharFaixas(img)) for (let ds = -0.02; ds <= 0.021; ds += 0.01) for (let dx = -6; dx <= 6; dx++) {
      const s = g.s * (1 + ds), x0 = g.b - 468.3 * s + dx * s;
      // A borda de cima também engana (coroa dourada, papel gasto), então cada faixa pode subir ou descer um pouco.
      let nota = 0;
      const provas = g.faixas.slice(0, 4);
      for (const f of provas) {
        nota += Math.max(...[-2.5, 0, 2.5].map((dy) => (parecida(img, x0, f.y0 + (18 + dy) * s, s) + parecida(img, x0 + PASSO * s, f.y0 + (18 + dy) * s, s)) / 2)) / provas.length;
      }
      if (nota > melhor.nota) melhor = { nota, s, x0 };
    }
    if (melhor.nota < 0.4) return null;
    const primeira = acharLinhas(img, melhor.x0, melhor.s, [-1.5, 0, 1.5]);
    if (!primeira.length) return null;
    const { s, x0 } = acertarMedida(img, primeira, melhor.x0, melhor.s);
    const b = x0 + 468.3 * s;
    const ys = acharLinhas(img, x0, s, [0]).map((l) => l.y);
    if (!ys.length) return null;

    // Brilho do papel numa altura, longe das runas e das letras mais compridas.
    const L = brilho(img);
    const papel = (y) => {
      const v = [];
      for (let x = Math.round(x0 + 130 * s); x < b - 5 * s; x++) v.push(L[Math.round(y) * img.width + x] ?? 0);
      return y < 0 || y >= img.height ? 0 : mediana(v);
    };
    // Outra faixa depois da última, ou antes da primeira. Inteira no print: a leitura falhou. Pela metade: a lista continua fora dele.
    const vizinha = (centro, daqui, lado) => {
      const corte = mediana([-9, 0, 9].map((dy) => papel(daqui + dy * s))) * 0.85;
      const claro = (...dys) => dys.some((dy) => papel(centro + dy * lado * s) > corte);
      return !claro(-17, -16, -15, -14, -13) ? [] : claro(0) && claro(12, 14) ? [{ falhou: true }] : [{ cortada: true }];
    };

    const linhas = [];
    linhas.push(...vizinha(ys[0] - 46 * s, ys[0], -1));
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
      if (i === ys.length - 1) linhas.push(...vizinha(cy + altura, cy, 1));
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
