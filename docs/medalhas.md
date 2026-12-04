# Catálogo de medalhas e conquistas

As medalhas do padrão PROFI cobrem eixos diferentes de propósito: o aluno rápido, o aluno cuidadoso e o aluno persistente precisam ter, cada um, algo alcançável.

## Conjunto padrão (já implementado em `profi-gamification.js`)

| Código | Nome | Condição | Eixo |
|---|---|---|---|
| `sem_erros` | Sem Erros | Concluiu a fase com 0 erros | Precisão |
| `mira_certa` | Mira Certa | Combo máximo ≥ 5 | Precisão |
| `relampago` | Relâmpago | Sobrou mais da metade do tempo | Velocidade |
| `tres_estrelas` | Ouro Puro | 3 estrelas em uma fase | Desempenho |
| `segunda_chance` | Segunda Chance | Refez a fase e melhorou o placar | Persistência |
| `especialista` | Especialista | 3 estrelas na dificuldade difícil | Domínio |
| `maratonista` | Maratonista | 5 fases concluídas na mesma sessão | Persistência |
| `virada` | Virada de Jogo | Errou no começo e fechou com combo ≥ 6 | Recuperação |

## Medalhas específicas do conteúdo

Cada app deve acrescentar de 2 a 4 medalhas ligadas à competência que ele ensina. Exemplos:

- **FIFO no Armazém** → *Guardião da Validade* (nenhum lote vencido na sessão)
- **Curva ABC** → *Olho de Gestor* (classificou os itens A sem erro)
- **Caça aos Desperdícios** → *Caçador de Muda* (achou os 7 desperdícios)
- **5S na Prática** → *Senso em Dia* (completou os 5 sensos na ordem)
- **Kanban Vivo** → *Fluxo Contínuo* (nenhuma parada de linha)

Declare no `conteudo.json`:

```json
"medalhas_extras": [
  { "codigo":"guardiao_validade", "nome":"Guardião da Validade", "icone":"ic-escudo",
    "texto":"Nenhum lote venceu no seu turno.",
    "condicao":"lotes_vencidos == 0" }
]
```
e resolva a condição no `engine.js` do jogo, usando os contadores próprios dele.

## Como apresentar

- **Pop-up de 2 s** no canto: ícone + nome + frase, com som curto e ascendente. Não bloqueia o jogo.
- **Vitrine** na tela final e no perfil: medalhas conquistadas coloridas, as não conquistadas em silhueta cinza **com a dica da condição**. A silhueta é o que gera vontade de jogar de novo.
- **Máximo de 12 medalhas por app.** Acima disso vira lista de tarefas e perde a graça.

## Missões da aula

Diferente de medalhas (permanentes), missões são objetivos do dia, definidos pelo professor no painel:

```json
"missoes": [
  { "texto":"A turma somar 10.000 pontos", "meta":10000, "tipo":"pontos_turma" },
  { "texto":"Ninguém deixar lote vencer",  "meta":0,     "tipo":"lotes_vencidos_max" }
]
```

Missão coletiva na tela inicial, com barra de progresso da turma, cria o efeito mais forte em sala: os alunos passam a torcer uns pelos outros em vez de só competir.
