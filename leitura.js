'use strict';
// Leitura do print: acha a lista pela forma das runas, reconhece cada uma e compara o texto com os nomes reais.
// Só contas sobre os pixels e as letras, sem mexer na página. Tudo roda no navegador de quem usa.
// As medidas valem para uma faixa de 485 pixels de largura e são ajustadas ao tamanho de cada print.
(function (raiz) {
  const ALTURA = 38, PASSO = 40.4, LADO = 28.3, GRADE = 20;
  const PAPEL = 173; // Brilho do papel num print sem filtro nenhum.

  const brilho = (img) => {
    const { data, width, height } = img;
    const L = new Uint8Array(width * height);
    for (let i = 0; i < L.length; i++) L[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
    return L;
  };
  const mediana = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];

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

  /**
   * Borda dourada = passa adiante. Conta os pontos dourados em volta da runa, por fora da borda normal.
   * `luz` desconta o print mais claro ou mais escuro que o normal.
   */
  function borda(img, cx, cy, s, luz) {
    const { data, width: W, height: H } = img;
    let ouro = 0, azul = 0, n = 0;
    for (let k = -16; k <= 16; k++) for (const [dx, dy] of [[k, 18], [-18.5, k], [18.5, k], [k, 17], [-17.5, k], [17.5, k]]) {
      const x = Math.round(cx + dx * s), y = Math.round(cy + dy * s);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = (y * W + x) * 4, r = data[i] * luz, g = data[i + 1] * luz, b = data[i + 2] * luz;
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

  function runasDaFaixa(img, f, x0, passo, s, luz) {
    const casas = [];
    for (let k = 0; k < 10; k++) {
      const cx = x0 + k * passo, cy = f.y0 + 18 * s;
      if (cx > f.b) break;
      const r = reconhecer(img, cx, cy, s, 2);
      if (!k && (r.nota < 0.35 || r.folga < 0.08)) break; // Sem runa na primeira casa, a faixa é só texto.
      casas.push({ ...r, ...borda(img, cx, cy, s, luz) });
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

  /** Tira de cada ponto a média da vizinhança. Sobra o traço fino das runas; mancha e borda do papel somem. */
  function soTracos(g, w, h) {
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 2), x1 = Math.min(w - 1, x + 2), y0 = Math.max(0, y - 2), y1 = Math.min(h - 1, y + 2);
      let t = 0;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) t += g[j * w + i];
      o[y * w + x] = g[y * w + x] - t / ((x1 - x0 + 1) * (y1 - y0 + 1));
    }
    return o;
  }

  /** Os modelos das runas em 10 x 10, só para achar o lugar delas. Para dizer qual é cada uma, valem os de 20 x 20. */
  const POUCOS = GRADE / 2;
  let tracos;
  function prepararTracos() {
    return tracos ??= Object.values(raiz.ASSINATURAS).map((s) => {
      const v = new Float32Array(POUCOS * POUCOS);
      for (let i = 0; i < s.length; i++) v[(i / GRADE >> 1) * POUCOS + (i % GRADE >> 1)] += parseInt(s[i], 16);
      return normal(soTracos(v, POUCOS, POUCOS));
    });
  }

  /** Soma acumulada do brilho, para tirar a média de qualquer retângulo com quatro contas. */
  function acumular(img) {
    const L = brilho(img), { width: W, height: H } = img, A = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let linha = 0;
      for (let x = 0; x < W; x++) { linha += L[y * W + x]; A[(y + 1) * (W + 1) + x + 1] = A[y * (W + 1) + x + 1] + linha; }
    }
    return A;
  }

  /** Brilho das partes claras do print: só 1 em cada 20 pedaços é mais claro. */
  function claroDoPrint(A, W, H) {
    const v = [], p = 8;
    for (let y = 0; y + p <= H; y += p) for (let x = 0; x + p <= W; x += p) {
      const i = y * (W + 1) + x, j = i + p * (W + 1);
      v.push((A[j + p] - A[i + p] - A[j] + A[i]) / (p * p));
    }
    return v.sort((a, b) => a - b)[Math.floor(v.length * 0.95)] ?? 0;
  }

  /** Lugares deste tamanho em que duas runas aparecem lado a lado, do mais parecido para o menos. */
  function lugares(A, W, H, s, desvio0, minimo) {
    const c = LADO * s / POUCOS, fora = desvio0 * c, w = Math.floor((W - fora) / c), h = Math.floor((H - fora) / c), n = w - POUCOS + 1, m = h - POUCOS + 1;
    if (n < 1 || m < 1) return [];
    const xs = Array.from({ length: w + 1 }, (_, i) => Math.min(W, Math.round(fora + i * c))), ys = Array.from({ length: h + 1 }, (_, i) => Math.min(H, Math.round(fora + i * c)) * (W + 1));
    const g = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      g[j * w + i] = (A[ys[j + 1] + xs[i + 1]] - A[ys[j] + xs[i + 1]] - A[ys[j + 1] + xs[i]] + A[ys[j] + xs[i]]) / ((xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]) / (W + 1));
    }
    const f = soTracos(g, w, h), M = prepararTracos(), N = POUCOS * POUCOS, q = new Float32Array(N), notas = new Float32Array(n * m);
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
      let media = 0, desvio = 0, claro = 0;
      for (let j = 0, p = 0; j < POUCOS; j++) for (let i = 0, k = (y + j) * w + x; i < POUCOS; i++, p++, k++) { q[p] = f[k]; media += f[k]; claro += g[k]; }
      media /= N;
      for (let p = 0; p < N; p++) { q[p] -= media; desvio += q[p] * q[p]; }
      if (claro < minimo * N || desvio < claro * claro / N * 0.002) continue; // Escuro ou liso demais para ser runa no papel.
      let maior = 0;
      for (const v of M) {
        let t = 0;
        for (let p = 0; p < N; p++) t += q[p] * v[p];
        // Traço escuro ou claro: vale a forma, não o sinal.
        if (t < 0) t = -t;
        if (t > maior) maior = t;
      }
      notas[y * n + x] = maior / Math.sqrt(desvio);
    }
    const passo = PASSO * s / c, achados = [];
    for (let y = 0; y < m; y++) for (let x = 0; x + passo < n; x++) {
      const k = y * n + x, p = Math.floor(passo);
      const nota = notas[k] + Math.max(notas[k + p], x + p + 1 < n ? notas[k + p + 1] : 0);
      if (nota > 0.85) achados.push({ x, y, nota });
    }
    achados.sort((a, b) => b.nota - a.nota);
    const certos = [];
    for (const a of achados) {
      if (certos.length === 12) break;
      if (certos.every((o) => Math.abs(o.x - a.x) > 2 || Math.abs(o.y - a.y) > 2)) certos.push(a);
    }
    return certos.map((a) => ({ x: fora + (a.x + POUCOS / 2) * c, y: fora + (a.y + POUCOS / 2) * c }));
  }

  /** Confere um lugar com as runas inteiras e em cores. A soma cresce com cada runa que confirma a mesma combinação. */
  function conferir(img, lugar, s) {
    const M = prepararModelos(), indice = new Map(M.map((m, i) => [m.nome, i]));
    let melhor = { soma: 0 };
    // Acerta o lugar e o tamanho pelas duas runas achadas.
    let certo = { nota: -1, x: lugar.x, y: lugar.y, s };
    const tentar = (escalas, passos) => {
      const { x: x0, y: y0, s: s0 } = certo;
      for (const e of escalas) for (const dy of passos) for (const dx of passos) {
        const x = x0 + dx * s, y = y0 + dy * s, um = parecida(img, x, y, s0 * e);
        if (um < 0.3) continue;
        const nota = um + parecida(img, x + PASSO * s0 * e, y, s0 * e);
        if (nota > certo.nota) certo = { nota, x, y, s: s0 * e };
      }
    };
    tentar([0.95, 1, 1.05], [-1.5, 0, 1.5]);
    if (certo.nota < 0.7) return melhor; // Pouco parecido mesmo no melhor ponto: não gasta tempo afinando.
    tentar([0.975, 1, 1.025], [-0.8, 0, 0.8]);
    if (certo.nota < 0.8) return melhor;
    // O par achado pode ser o meio da linha: tenta cada começo possível.
    const casas = [];
    for (let k = -9; k < 10; k++) {
      const q = normal(quadro(img, certo.x + k * PASSO * certo.s, certo.y, certo.s));
      casas.push(M.map((m) => nota(q, m.v)));
    }
    for (let ini = 0; ini < 10; ini++) for (const [, , runas] of raiz.COMBINACOES) {
      let soma = 0;
      for (let k = 0; k < runas.length; k++) soma += (casas[ini + k]?.[indice.get(runas[k])] ?? -1) - 0.3;
      if (soma > melhor.soma) melhor = { soma, x0: certo.x + (ini - 9) * PASSO * certo.s, s: certo.s };
    }
    return melhor;
  }

  /**
   * Tamanho e começo da lista no print, achados pela forma das runas. Não usa brilho nem a borda do papel,
   * então print claro, escuro, cortado rente ou da tela inteira dá no mesmo.
   */
  function acharLista(img) {
    const { width: W, height: H } = img, A = acumular(img);
    // O papel está entre as partes mais claras do print, seja qual for o brilho dele.
    const minimo = claroDoPrint(A, W, H) * 0.4;
    // Print da tela toda: o tamanho acompanha a altura. Recorte: acompanha a largura, e pode ser qualquer um.
    const inteira = W >= 1000 && H >= 700, palpite = inteira ? H / 1080 : W / 530;
    const de = inteira ? palpite * 0.6 : 0.45, ate = Math.min(4.5, W / 100, H / 34); // Tamanho pequeno demora mais; grande sai barato.
    let melhor = { soma: 0 };
    // A busca aceita uns 6% de erro no tamanho. A segunda passada olha os tamanhos do meio, meia casinha para o lado.
    for (const [inicio, desvio] of [[de, 0], [de * 1.04, 0.5]]) {
      const tamanhos = [];
      for (let s = inicio; s < ate; s *= 1.08) tamanhos.push(s);
      tamanhos.sort((a, b) => Math.abs(Math.log(a / palpite)) - Math.abs(Math.log(b / palpite)));
      let depois = 0;
      for (const s of tamanhos) {
        for (const l of lugares(A, W, H, s, desvio, minimo)) {
          const r = conferir(img, l, s);
          if (r.soma > melhor.soma) { melhor = r; depois = 0; }
        }
        // Tantas runas confirmando a mesma combinação não acontecem por acaso. Olha só os tamanhos vizinhos.
        if (melhor.soma > 1.2 && ++depois > 2) return melhor;
      }
    }
    return melhor.soma > 0.5 ? melhor : null;
  }

  /** Tudo que dá para saber do print sem ler as letras. */
  function analisar(img) {
    const melhor = acharLista(img);
    if (!melhor) return null;
    const primeira = acharLinhas(img, melhor.x0, melhor.s, [-1.5, 0, 1.5]);
    if (!primeira.length) return null;
    const { s, x0 } = acertarMedida(img, primeira, melhor.x0, melhor.s);
    const b = x0 + 468.3 * s;
    const ys = acharLinhas(img, x0, s, [-0.7, 0, 0.7]).map((l) => l.y);
    if (!ys.length) return null;

    // Brilho do papel numa altura, longe das runas e das letras mais compridas.
    const L = brilho(img);
    const papel = (y) => {
      const v = [];
      for (let x = Math.round(x0 + 130 * s); x < b - 5 * s; x++) v.push(L[Math.round(y) * img.width + x] ?? 0);
      return y < 0 || y >= img.height ? 0 : mediana(v);
    };
    const luz = PAPEL / Math.max(20, mediana(ys.map(papel)));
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
      const { casas, combos, n } = runasDaFaixa(img, f, x0, PASSO * s, s, luz);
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

  /** Letras que o leitor de texto confunde com número: "Ix" é 1x, "Gx" é 6x, "Level 1O" é 10. */
  const TROCAS = { i: 1, l: 1, '|': 1, '!': 1, o: 0, g: 6, s: 5, z: 2, a: 4, b: 8 };
  const emNumero = (s) => +[...s.toLowerCase()].map((c) => TROCAS[c] ?? c).join('');

  /** Separa quantidade e nome. `talvez` é a quantidade que veio com letra no lugar de número: um palpite. "Skill Level 20: Skyfall" é a gema "Skyfall (Level 20)" da lista. */
  function separar(lido) {
    let nome = lido.replace(/\s+/g, ' ').trim(), qtd = null, talvez = null;
    nome = nome.replace(/(level\s*)([\dilo|]{1,2})(?![a-z\d])/i, (_, l, n) => l + emNumero(n));
    const gema = nome.match(/skill\s*level\s*(\d+)\s*[:;.]?\s*(.+)$/i);
    if (gema) return { qtd: null, talvez: null, nome: gema[1] === '20' ? `${gema[2]} (Level 20)` : gema[2], nivel: gema[1] };
    const m = nome.match(/(?:^|[^\w(])(\d{1,2})\s*[xX×]\s*(?=[A-Za-z€])/);
    if (m) { qtd = +m[1]; nome = nome.slice(m.index + m[0].length); } else {
      const q = nome.match(/^([\dilogszab|!]{1,2})\s?[xX×]\s+(?=[A-Za-z])/i);
      if (q) { talvez = emNumero(q[1]) || null; nome = nome.slice(q[0].length); }
    }
    return { qtd, talvez, nome, nivel: nome.match(/level\s*(\d+)/i)?.[1] ?? null };
  }

  /** Junta o texto e as runas numa resposta só. Se um desmente o outro, a resposta sai com dúvida. */
  function decidir(linha, lido) {
    const { qtd, talvez, nome, nivel } = separar(lido);
    const alvo = limpo(nome);
    const medidas = new Map();
    const texto = (n) => { if (!medidas.has(n)) medidas.set(n, parecido(alvo, limpo(n.replace(/^5x /, '')))); return medidas.get(n); };
    const lista = (linha.combos.length ? linha.combos : porRunas([])).map((c) => {
      const nv = c.nome.match(/Level (\d+)/)?.[1] ?? null;
      const certo = texto(c.nome) - (nivel && nv && nv !== nivel ? 0.3 : 0);
      const runas = linha.combos.length ? c.media : 0;
      return { ...c, texto: certo, total: certo + runas * 0.8 + (qtd === c.qtd ? 0.08 : talvez === c.qtd ? 0.04 : 0) };
    }).sort((x, y) => y.total - x.total);
    const um = lista[0];
    const outro = lista.find((c) => c.nome !== um.nome);
    const saida = { lido, texto: um.texto, runas: um.media, folga: um.total - outro.total, segunda: outro.nome };
    if (um.texto < 0.55 && !(um.media > 0.5 && um.texto > 0.3)) return { ...saida, nome: null, qtd: qtd ?? talvez ?? 1, passam: [] };
    // "5x Random Currency" já é o nome inteiro da recompensa.
    // Quantidade lida com letra no lugar do número não vale sozinha: as runas dizem qual é.
    const quantas = /^\dx /.test(um.nome) ? 1 : qtd ?? (um.media > 0.4 ? um.qtd : talvez ?? um.qtd);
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

  raiz.LEITURA = { esquecer: () => { modelos = tracos = null; }, analisar, acharLista, recortarTexto, quadro, normal, separar, parecido, decidir };
})(globalThis);
