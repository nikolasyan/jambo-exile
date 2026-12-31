# Jambo Exile

Site pessoal para usar jogando Path of Exile 2 (liga Conquerors of Wraeclast). Você cola o print da tela **Runeshape Combinations** e ele mostra as recompensas da mais cara para a mais barata.

**Site no ar: https://nikolasyan.github.io/jambo-exile/**

Projeto de fã, sem ligação com a Grinding Gear Games.

> Para testar no computador, sirva a pasta com qualquer servidor local. Abrindo o `index.html` com dois cliques, tudo funciona menos a leitura do print, que o navegador bloqueia.

## Como funciona

1. Colar o print com Ctrl+V no computador.
2. O site acha a lista sozinho pela forma das runas, mesmo num print da tela inteira, claro ou escuro (`leitura.js`, rodando fora da página pelo `analise.js`).
3. Ele lê o texto no próprio navegador, com o Tesseract (`leitor/`), e reconhece as runas (`modelos.js`). A sequência de runas de cada recompensa é conhecida, então uma leitura confere a outra. Se discordarem, a linha sai marcada com "confira".
4. Ele calcula quantidade × preço e mostra a lista ordenada.

## O que o resultado mostra

- A melhor recompensa **entre as que têm preço**, em destaque.
- Nome, quantidade, preço unitário e total em Chaos (em Divine a partir de 1 Divine).
- A melhor runa para passar adiante na expedição, entre as que o jogo destaca no print. A ordem é opinião de jogadores e fica em `MELHORES_RUNAS`, no `app.js`.
- Parte "Rumores e logbooks": ranking dos 20 rumores e dos 11 mapas de grande expedição. As notas são opinião de jogadores; as fontes e a ordem ficam em `rumores.js`.
- Na mesma parte, os melhores drops de cada chefe da Expedition, ordenados pelo preço. A lista fica em `chefes.js`.
- "Sem preço" quando o item não tem mercado. Nunca um valor inventado.
- "Confira" quando a leitura ficou em dúvida, com correção à mão.
- As linhas que não foram reconhecidas.
- A liga usada e a hora da última atualização dos preços.

## Regras que não mudam

- Custo zero, sem API paga.
- Só a imagem que o usuário cola. Sem overlay, sem ler a tela, a memória ou os arquivos do jogo, sem automação.
- A imagem não sai do computador.
- Interface em português do Brasil e em inglês, com troca no topo. Os textos ficam em `textos.js`; os nomes dos itens ficam em inglês, como no jogo.

## Preços

Fonte principal: [poe.ninja](https://poe.ninja/docs/api), tipos `Currency`, `Runes`, `Verisium`, `Expedition`, `UncutGems` e `Ritual` (as Sagas estão nele). Os drops dos chefes usam também `LineageSupportGems`, `Fragments` e os itens únicos. O navegador não chama o poe.ninja direto: o GitHub baixa os preços e publica o site com um `precos.js` novo (`.github/workflows/publicar.yml`). Cada rodada espera 1 hora e dispara a próxima; o agendador do GitHub, que atrasa e pula horários, fica só de reserva. Com a página aberta, o site confere se há preço novo a cada 10 minutos e quando você volta para a aba. Se a busca falhar, o site continua com os últimos preços bons e avisa quando eles passam de 3 horas. O `precos.js` do repositório é só uma cópia de reserva; para atualizá-la, use `node ferramentas/atualizar-precos.js`.

- Gemas prontas, como Skyfall (Level 20), só são vendidas no site oficial de trocas. Nenhuma API gratuita tem o preço, e a GGG proíbe programas de consultar esse site. Por isso o site mostra um link com a busca pronta (mesmo nível, sem qualidade, até 2 sockets), que a pessoa abre.
- As imagens dos itens (`imagens.js`) e das runas abrem direto do poe2db, e as dos itens únicos, do servidor da GGG. Não são copiadas para o repositório, porque a arte é da GGG. As do poe.ninja não servem: ele bloqueia o uso em outros sites.
- `primaryValue` vem em Divine. Para Chaos, multiplicar por `core.rates.chaos`.
- Fonte reserva: [histórico público de trocas da GGG](https://www.pathofexile.com/developer/docs/reference).
- Em 27/12/2026, 186 das 283 recompensas tinham preço. Ficam de fora principalmente gemas de skill, únicos aleatórios ("Unique Belt") e alguns Flux de nível baixo.

Lista de nomes: [All Runeshape Combinations](https://pathofexile2.th.gl/guides/all-runeshape-combinations).

## Fora da primeira versão

- Celular (foto, galeria e tela adaptada).
- Overlay, login e histórico.
- Outras telas do jogo e o perigo das runas.
- Montar a linha de explosão passo a passo.

## Pronto quando

- [x] Ctrl+V de um print mostra a lista ordenada em poucos segundos.
- [x] Em pelo menos 5 prints reais, a melhor recompensa está certa.
- [x] `3x Exalted Orb` conta como três unidades.
- [x] Item sem preço ou leitura duvidosa aparece marcado.
- [ ] Os preços se atualizam sozinhos e o site mostra a hora.
- [x] O custo mensal é zero.

## Licença

Todos os direitos reservados. Você pode ler o código, mas não pode copiar, vender nem usar em outro projeto sem autorização do autor. Os detalhes estão em [LICENSE](LICENSE).
