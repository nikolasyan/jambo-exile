# Jambo Exile

Site pessoal para usar jogando Path of Exile 2 (liga Conquerors of Wraeclast). Você cola o print da tela **Runeshape Combinations** e ele mostra as recompensas da mais cara para a mais barata.

Projeto de fã, sem ligação com a Grinding Gear Games.

> Em construção: o visual está pronto, com preços reais e as 10 melhores recompensas na página inicial. Faltam a leitura do print e a atualização automática dos preços. Por enquanto, atualize com `node ferramentas/atualizar-precos.js`. Para ver, abra o `index.html` no navegador.

## Como vai funcionar

1. Colar o print com Ctrl+V no computador.
2. Ajustar, se precisar, um retângulo em volta da lista.
3. O site lê o texto no próprio navegador e corrige erros comparando com os nomes reais ("Divlne Orb" vira "Divine Orb").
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

Fonte principal: [poe.ninja](https://poe.ninja/docs/api), tipos `Currency`, `Runes`, `Verisium`, `Expedition`, `UncutGems` e `Ritual` (as Sagas estão nele). O navegador não chama o poe.ninja direto: uma tarefa agendada baixa os preços uma vez por hora e salva um `precos.js` (é `.js` para o site abrir também com dois cliques). Se ela falhar, fica o último arquivo bom e o site avisa que os preços estão antigos.

- Gemas prontas, como Skyfall (Level 20), só são vendidas no site oficial de trocas. Nenhuma API gratuita tem o preço, e a GGG proíbe programas de consultar esse site. Por isso o site mostra um link com a busca pronta (mesmo nível, sem qualidade, até 2 sockets), que a pessoa abre.
- As imagens dos itens abrem direto do endereço que o poe.ninja informa, e as das runas, do poe2db. Não são copiadas para o repositório, porque a arte é da GGG.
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

- [ ] Ctrl+V de um print mostra a lista ordenada em poucos segundos.
- [ ] Em pelo menos 5 prints reais, a melhor recompensa está certa.
- [ ] `3x Exalted Orb` conta como três unidades.
- [ ] Item sem preço ou leitura duvidosa aparece marcado.
- [ ] Os preços se atualizam sozinhos e o site mostra a hora.
- [ ] O custo mensal é zero.

## Licença

Todos os direitos reservados. Você pode ler o código, mas não pode copiar, vender nem usar em outro projeto sem autorização do autor. Os detalhes estão em [LICENSE](LICENSE).
