# Fórmulas, calibração e regras numéricas

## Pontuação

```
jogada    = base_acerto × peso_do_item × multiplicador_combo × fator_dificuldade
erro      = penalidade_erro  (e zera o combo)
fim_fase  = Σ jogadas + (segundos_restantes × bonus_por_segundo)
```

| Parâmetro | Padrão | Observação |
|---|---|---|
| `base_acerto` | 100 | número redondo é mais legível no projetor |
| `peso_do_item` | 1 | use 1.5 ou 2 em itens que exigem raciocínio maior |
| `penalidade_erro` | −40 | menos que meio acerto: pune sem desmotivar |
| `bonus_por_segundo` | 2 | só se a fase foi concluída |
| `fator_dificuldade` | 0.8 / 1.0 / 1.3 | fácil / médio / difícil |

Pontos nunca ficam negativos (`Math.max(0, ...)`). Placar negativo na frente da turma humilha e o aluno desiste.

## Combo

| Acertos seguidos | Multiplicador | Efeito na tela |
|---|---|---|
| 1 | 1.0 | — |
| 2 | 1.2 | badge aparece |
| 3 | 1.4 | badge pulsa |
| 4 | 1.7 | contorno laranja |
| 5+ | 2.0 (trava) | "EM CHAMAS", som subindo |

O combo trava em 2.0 de propósito: sem teto, o aluno bom abre uma distância impossível no ranking e o resto para de tentar.

## Estrelas

Meta por fase em `metaEstrelas: {3: X, 2: Y, 1: Z}`. Para calibrar, calcule o **placar perfeito teórico** (todos os acertos, combo cheio, tempo sobrando) e use:

- 3 estrelas = 80% do placar perfeito
- 2 estrelas = 55%
- 1 estrela = 30%

Exemplo: fase com 10 itens, base 100, combo médio 1.6, dificuldade média, 60s de sobra → perfeito ≈ 10×100×1.6 + 120 = 1720. Metas: 3★=1380, 2★=950, 1★=520.

Depois da primeira aula com a turma, ajuste no `config.json`. O alvo é a turma média fazer 2★ na primeira tentativa.

## XP e níveis

XP mede **participação**, não acerto. Por isso:

```
xp = acertos×10 + estrelas×25 + (concluiu ? 50 : 0)
```

Note que quem erra muito mas termina ainda ganha 50. E XP nunca é subtraído.

| Nível | XP | Título |
|---|---|---|
| 1 | 0 | Aprendiz |
| 2 | 250 | Auxiliar |
| 3 | 650 | Operador |
| 4 | 1.200 | Técnico |
| 5 | 2.000 | Analista |
| 6 | 3.200 | Especialista |
| 7 | 5.000 | Mestre PROFI |

Os títulos acompanham a carreira real da área — o aluno se vê progredindo na profissão, não só no jogo. Em cursos de produção/PCP, troque os nomes no `config.json` (Auxiliar de Linha → Líder de Linha → Programador de Produção, etc.).

## Modo equipe

- Pontos somam para o time, não para o indivíduo.
- Combo é **do time**: o erro de um zera o combo de todos. Isso faz a equipe se ajudar em voz alta, que é o efeito desejado.
- Placar sempre mostra a diferença ("Time Laranja +180") em vez de só os totais — diferença pequena mantém o jogo vivo.
- Se um time abrir mais de 40% de vantagem, ative o **empate técnico**: a última rodada vale pontos dobrados. Ninguém desiste no meio.

## Tempo

- Fase 1 e 2: sem cronômetro ou com tempo generoso. Pressão antes do domínio gera chute, não aprendizagem.
- Fase 3 em diante: cronômetro visível, com aviso sonoro nos últimos 10 s.
- Nunca encerre a fase abruptamente no zero sem mostrar o que aconteceu. Uma tela de "tempo esgotado" com o placar e o convite para tentar de novo.

## Anti-frustração

Três regras que evitam o aluno largar o jogo:

1. **Piso de tentativas:** após 3 erros no mesmo item, ofereça uma dica (vale menos pontos, mas destrava).
2. **Nunca travar progresso.** Mesmo com 0 estrelas, a próxima fase abre. Estrelas são meta, não pedágio.
3. **Sempre mostrar o que falta.** "Faltam 120 pontos para 2 estrelas" converte frustração em objetivo.
