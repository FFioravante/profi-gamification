# profi-gamification

**Motor de gamificação para jogos e atividades educacionais.** Um único arquivo
JavaScript, sem dependências, que funciona offline no navegador ou no Node.

*English:* a zero-dependency, single-file gamification engine for educational games
(points, XP, stars, combo, badges, levels and an error report that feeds
"what to review" suggestions). Works in the browser and in Node. Documentation is in
Portuguese because it was built for vocational-training classrooms in Brazil.

Criado por um instrutor do SENAI (Jaú, SP) para jogos de logística e produção em sala
de aula, onde a conexão com a internet nem sempre é confiável.

## O que ele faz

| Camada | O que controla |
|---|---|
| Pontos | Placar da rodada, com bônus de tempo e penalidade por erro |
| XP | Progresso que **nunca diminui**, mesmo quando o aluno erra |
| Estrelas (1 a 3) | Meta de qualidade por fase |
| Combo | Multiplicador por acertos seguidos (1.0 a 2.0, com teto) |
| Medalhas | 8 medalhas prontas, de eixos diferentes (precisão, velocidade, persistência) |
| Níveis | 7 níveis, com títulos que você pode trocar |
| Relatório | Erros por tipo, principais dificuldades e sugestões de revisão |

## Uso rápido

No navegador:

```html
<script src="profi-gamification.js"></script>
<script>
  const g = new ProfiGamificacao({ dificuldade: 'medio' });

  g.iniciarFase({ id: 1, tempo: 180, metaEstrelas: { 3: 900, 2: 600, 1: 300 } });
  g.registrarAcerto({ tipo: 'fifo_correto' });
  g.registrarErro({ tipo: 'lote_novo' });
  const r = g.finalizarFase({ concluida: true, segundosRestantes: 42 });
  // r => { pontos, estrelas, xpGanho, comboMax, acertos, erros, medalhas, nivel, ... }

  g.on('medalha', m => console.log('Medalha:', m.nome));
  g.on('combo', n => console.log('Combo:', n));
</script>
```

No Node:

```js
const ProfiGamificacao = require('./profi-gamification.js');
```

**Demonstração ao vivo:** https://ffioravante.github.io/profi-gamification/demo/
(o mesmo arquivo de [`demo/index.html`](demo/index.html), que também abre direto no
navegador, sem servidor).

Jogo completo da mesma família: [PROFI Quiz Arena](https://github.com/FFioravante/profi-quiz-arena),
um Passa ou Repassa para sala de aula com 325 perguntas e bancos em JSON aberto.

## API

| Método | Descrição |
|---|---|
| `new ProfiGamificacao(config)` | Cria o motor. Veja as opções abaixo. |
| `iniciarFase({ id, tempo, metaEstrelas, dificuldade })` | Começa uma fase. |
| `registrarAcerto({ tipo, peso })` | Soma pontos com o multiplicador de combo. |
| `registrarErro({ tipo })` | Tira pontos, zera o combo e guarda o tipo do erro. |
| `finalizarFase({ concluida, segundosRestantes })` | Fecha a fase e devolve o resumo. |
| `relatorioFinal({ competencias, sugestoes_melhoria })` | Relatório de fim de jogo. |
| `nivel()` | Nível, título e progresso até o próximo. |
| `exportarEstado()` / `importarEstado(e)` | Guarda e restaura XP e medalhas (por exemplo, no `localStorage`). |
| `on(evento, fn)` | Eventos: `acerto`, `erro`, `combo`, `medalha`, `nivel`, `fase`. |

Opções de `config`: `base_acerto` (100), `penalidade_erro` (-40), `bonus_por_segundo` (2),
`combo_multiplicadores` ([1, 1.2, 1.4, 1.7, 2.0]), `dificuldade` (`facil`, `medio`
ou `dificil`), `fator_dificuldade`, `xp_por_acerto`, `xp_por_estrela`,
`xp_conclusao_fase`, `xpInicial` e `medalhasIniciais`.

## Ideias de design que o motor segue

1. **Pontos podem cair, XP nunca cai.** Quem errou muito ainda sai da aula tendo
   progredido, e esse é o aluno que mais precisa continuar jogando.
2. **O combo tem teto.** Sem teto, o melhor aluno abre uma distância que desanima a turma.
3. **Erro tem tipo.** Saber *qual* erro o aluno cometeu permite uma mensagem útil
   e uma sugestão de revisão no fim.
4. **Placar nunca fica negativo.**

Detalhes das fórmulas e da calibração de estrelas estão em [`docs/formulas.md`](docs/formulas.md).
O catálogo de medalhas está em [`docs/medalhas.md`](docs/medalhas.md).

## Testes

```bash
node test.js
```

Não há nada para instalar. Os testes cobrem combo, penalidade, estrelas, XP, medalhas,
níveis, relatório e persistência.

## Contribuindo

Sugestões são bem-vindas, principalmente de professores e instrutores. Abra uma *issue*
com a ideia ou envie um *pull request*. Tente manter o motor em um único arquivo e sem
dependências. Rode `node test.js` antes de enviar.

## Licença

[MIT](LICENSE)
