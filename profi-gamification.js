/* =========================================================
   PROFI Interactive Labs — Motor de Gamificação
   Arquivo: profi-gamification.js   |   Versão: 1.1
   O que faz: controla pontos, XP, estrelas, combo, medalhas,
              níveis e o histórico de erros do aluno.
   Sem dependências. Funciona offline.
   Onde o professor mexe: nada aqui — os números vêm de config.json
   ========================================================= */

(function (global) {
  'use strict';

  /* ---------- Valores padrão (sobrescreva via config.json) ---------- */
  const PADRAO = {
    base_acerto: 100,
    penalidade_erro: -40,
    bonus_por_segundo: 2,
    combo_multiplicadores: [1, 1.2, 1.4, 1.7, 2.0], // trava no último
    dificuldade: 'medio',
    fator_dificuldade: { facil: 0.8, medio: 1.0, dificil: 1.3 },
    xp_por_acerto: 10,
    xp_por_estrela: 25,
    xp_conclusao_fase: 50
  };

  /* ---------- Curva de níveis: cada nível custa um pouco mais ---------- */
  const NIVEIS = [
    { nivel: 1, xp: 0,    titulo: 'Aprendiz' },
    { nivel: 2, xp: 250,  titulo: 'Auxiliar' },
    { nivel: 3, xp: 650,  titulo: 'Operador' },
    { nivel: 4, xp: 1200, titulo: 'Técnico' },
    { nivel: 5, xp: 2000, titulo: 'Analista' },
    { nivel: 6, xp: 3200, titulo: 'Especialista' },
    { nivel: 7, xp: 5000, titulo: 'Mestre PROFI' }
  ];

  /* ---------- Catálogo de medalhas ----------
     'condicao' recebe o resumo da fase e devolve true/false. */
  const MEDALHAS = [
    { codigo:'sem_erros',   nome:'Sem Erros',         icone:'ic-alvo',      texto:'Fase inteira sem nenhum erro.',
      condicao: r => r.concluida && r.erros === 0 },
    { codigo:'mira_certa',  nome:'Mira Certa',        icone:'ic-mira',      texto:'5 acertos seguidos.',
      condicao: r => r.comboMax >= 5 },
    { codigo:'relampago',   nome:'Relâmpago',         icone:'ic-raio',      texto:'Concluiu com mais da metade do tempo sobrando.',
      condicao: r => r.concluida && r.tempoTotal > 0 && r.segundosRestantes > r.tempoTotal / 2 },
    { codigo:'tres_estrelas',nome:'Ouro Puro',        icone:'ic-estrela',   texto:'3 estrelas na fase.',
      condicao: r => r.estrelas === 3 },
    { codigo:'segunda_chance',nome:'Segunda Chance',  icone:'ic-refazer',   texto:'Refez a fase e melhorou o resultado.',
      condicao: r => r.tentativa > 1 && r.melhorouEmRelacaoAnterior },
    { codigo:'especialista',nome:'Especialista',      icone:'ic-diploma',   texto:'3 estrelas na dificuldade difícil.',
      condicao: r => r.estrelas === 3 && r.dificuldade === 'dificil' },
    { codigo:'maratonista', nome:'Maratonista',       icone:'ic-corrida',   texto:'5 fases concluídas na mesma sessão.',
      condicao: r => r.fasesConcluidasNaSessao >= 5 },
    { codigo:'virada',      nome:'Virada de Jogo',    icone:'ic-subida',    texto:'Errou no começo e fechou com combo alto.',
      condicao: r => r.erros > 0 && r.comboMax >= 6 }
  ];

  class ProfiGamificacao {
    constructor(config = {}) {
      this.cfg = Object.assign({}, PADRAO, config);
      this.cfg.fator_dificuldade = Object.assign({}, PADRAO.fator_dificuldade, config.fator_dificuldade || {});

      /* Estado permanente da sessão */
      this.xpTotal = config.xpInicial || 0;
      this.medalhasConquistadas = new Set(config.medalhasIniciais || []);
      this.fasesConcluidasNaSessao = 0;
      this.melhoresPorFase = {};           // { idFase: {pontos, estrelas} }
      this.tentativasPorFase = {};

      /* Estado da fase atual */
      this._zerarFase();

      this._ouvintes = {};                 // eventos: acerto, erro, combo, medalha, nivel, fase
    }

    /* ===================== Eventos ===================== */
    on(evento, fn) {
      (this._ouvintes[evento] = this._ouvintes[evento] || []).push(fn);
      return this;
    }
    _emitir(evento, dado) {
      (this._ouvintes[evento] || []).forEach(fn => { try { fn(dado); } catch (e) { console.warn(e); } });
    }

    /* ===================== Ciclo da fase ===================== */
    _zerarFase() {
      this.fase = null;
      this.pontos = 0;
      this.acertos = 0;
      this.erros = 0;
      this.combo = 0;
      this.comboMax = 0;
      this.errosPorTipo = {};
      this.acertosPorTipo = {};
      this.inicioMs = 0;
    }

    /**
     * @param {{id:number, tempo?:number, metaEstrelas?:object, dificuldade?:string}} fase
     */
    iniciarFase(fase) {
      this._zerarFase();
      this.fase = Object.assign({ tempo: 0, metaEstrelas: { 3: 900, 2: 600, 1: 300 } }, fase);
      this.fase.dificuldade = fase.dificuldade || this.cfg.dificuldade;
      this.tentativasPorFase[fase.id] = (this.tentativasPorFase[fase.id] || 0) + 1;
      this.inicioMs = Date.now();
      this._emitir('fase', { estado: 'inicio', fase: this.fase });
      return this;
    }

    _multiplicadorCombo() {
      const m = this.cfg.combo_multiplicadores;
      return m[Math.min(this.combo, m.length - 1)];
    }

    _fator() {
      const d = (this.fase && this.fase.dificuldade) || this.cfg.dificuldade;
      return this.cfg.fator_dificuldade[d] || 1;
    }

    /**
     * Registra um acerto.
     * @param {{tipo?:string, peso?:number}} info  'tipo' identifica a competência exercitada
     * @returns {{pontos:number, combo:number, multiplicador:number}}
     */
    registrarAcerto(info = {}) {
      const peso = info.peso != null ? info.peso : 1;
      const mult = this._multiplicadorCombo();   // combo ANTES deste acerto: 1º acerto = 1.0x
      this.acertos++;
      this.combo++;
      if (this.combo > this.comboMax) this.comboMax = this.combo;
      if (info.tipo) this.acertosPorTipo[info.tipo] = (this.acertosPorTipo[info.tipo] || 0) + 1;
      const ganho = Math.round(this.cfg.base_acerto * peso * mult * this._fator());
      this.pontos += ganho;

      this._emitir('acerto', { pontos: ganho, combo: this.combo, multiplicador: mult, tipo: info.tipo });
      if (this.combo > 1) this._emitir('combo', this.combo);
      return { pontos: ganho, combo: this.combo, multiplicador: mult };
    }

    /**
     * Registra um erro. O 'tipo' é o que permite o feedback educativo
     * e as sugestões de melhoria da tela final.
     * @param {{tipo?:string}} info
     */
    registrarErro(info = {}) {
      this.erros++;
      this.combo = 0;
      const tipo = info.tipo || 'generico';
      this.errosPorTipo[tipo] = (this.errosPorTipo[tipo] || 0) + 1;

      const perda = this.cfg.penalidade_erro;
      this.pontos = Math.max(0, this.pontos + perda);

      this._emitir('erro', { pontos: perda, tipo, totalDoTipo: this.errosPorTipo[tipo] });
      this._emitir('combo', 0);
      return { pontos: perda, tipo };
    }

    /** Calcula quantas estrelas os pontos valem, conforme a meta da fase. */
    calcularEstrelas(pontos) {
      const meta = this.fase.metaEstrelas;
      if (pontos >= meta[3]) return 3;
      if (pontos >= meta[2]) return 2;
      if (pontos >= meta[1]) return 1;
      return 0;
    }

    /**
     * Fecha a fase e devolve o resumo completo.
     * @param {{concluida:boolean, segundosRestantes?:number}} opcoes
     */
    finalizarFase(opcoes = {}) {
      if (!this.fase) throw new Error('Chame iniciarFase() antes de finalizarFase().');
      const concluida = !!opcoes.concluida;
      const sobra = opcoes.segundosRestantes || 0;
      const bonus = concluida ? Math.round(sobra * this.cfg.bonus_por_segundo) : 0;
      const pontosFinais = Math.max(0, this.pontos + bonus);
      const estrelas = concluida ? this.calcularEstrelas(pontosFinais) : 0;

      const anterior = this.melhoresPorFase[this.fase.id];
      const melhorou = !!anterior && pontosFinais > anterior.pontos;

      /* XP nunca diminui — é o que mantém o aluno com dificuldade jogando */
      const xpGanho =
        this.acertos * this.cfg.xp_por_acerto +
        estrelas * this.cfg.xp_por_estrela +
        (concluida ? this.cfg.xp_conclusao_fase : 0);
      const nivelAntes = this.nivel().nivel;
      this.xpTotal += xpGanho;
      const nivelDepois = this.nivel().nivel;
      if (nivelDepois > nivelAntes) this._emitir('nivel', this.nivel());

      if (concluida) this.fasesConcluidasNaSessao++;

      const resumo = {
        faseId: this.fase.id,
        concluida,
        pontos: pontosFinais,
        bonusTempo: bonus,
        estrelas,
        acertos: this.acertos,
        erros: this.erros,
        comboMax: this.comboMax,
        errosPorTipo: Object.assign({}, this.errosPorTipo),
        acertosPorTipo: Object.assign({}, this.acertosPorTipo),
        tempoTotal: this.fase.tempo,
        segundosRestantes: sobra,
        duracaoSegundos: Math.round((Date.now() - this.inicioMs) / 1000),
        dificuldade: this.fase.dificuldade,
        tentativa: this.tentativasPorFase[this.fase.id],
        melhorouEmRelacaoAnterior: melhorou,
        fasesConcluidasNaSessao: this.fasesConcluidasNaSessao,
        xpGanho,
        xpTotal: this.xpTotal,
        nivel: this.nivel()
      };

      /* Guarda o melhor resultado da fase */
      if (!anterior || pontosFinais > anterior.pontos) {
        this.melhoresPorFase[this.fase.id] = { pontos: pontosFinais, estrelas };
      }

      resumo.medalhas = this._verificarMedalhas(resumo);
      this._emitir('fase', { estado: 'fim', resumo });
      return resumo;
    }

    _verificarMedalhas(resumo) {
      const novas = [];
      MEDALHAS.forEach(m => {
        if (this.medalhasConquistadas.has(m.codigo)) return;
        let ok = false;
        try { ok = m.condicao(resumo); } catch (e) { ok = false; }
        if (ok) {
          this.medalhasConquistadas.add(m.codigo);
          const medalha = { codigo: m.codigo, nome: m.nome, icone: m.icone, texto: m.texto };
          novas.push(medalha);
          this._emitir('medalha', medalha);
        }
      });
      return novas;
    }

    /* ===================== Nível e progresso ===================== */
    nivel() {
      let atual = NIVEIS[0];
      for (const n of NIVEIS) if (this.xpTotal >= n.xp) atual = n;
      const prox = NIVEIS.find(n => n.xp > this.xpTotal) || null;
      const base = atual.xp;
      const alvo = prox ? prox.xp : atual.xp;
      const progresso = prox ? (this.xpTotal - base) / (alvo - base) : 1;
      return {
        nivel: atual.nivel,
        titulo: atual.titulo,
        xpTotal: this.xpTotal,
        xpProximoNivel: prox ? alvo : null,
        progresso: Math.max(0, Math.min(1, progresso))
      };
    }

    /* ===================== Relatório final da sessão ===================== */
    /**
     * Monta o relatório de fim de jogo.
     * @param {object} textos  vem de conteudo.json:
     *   { competencias:[...], sugestoes_melhoria:{ tipo_erro: 'texto' } }
     */
    relatorioFinal(textos = {}) {
      const totalErros = Object.values(this.errosPorTipo).reduce((a, b) => a + b, 0);
      const ranking = Object.entries(this.errosPorTipo).sort((a, b) => b[1] - a[1]);
      const sugestoes = ranking.slice(0, 3).map(([tipo]) =>
        (textos.sugestoes_melhoria && textos.sugestoes_melhoria[tipo]) ||
        'Revise este ponto com o professor.'
      );
      /* competencias: objeto { tipo: 'texto' } (só as exercitadas entram)
         ou lista de textos (entra tudo se houve ao menos um acerto) */
      const comp = textos.competencias;
      let dominadas = [];
      if (Array.isArray(comp)) {
        dominadas = Object.keys(this.acertosPorTipo).length ? comp.slice() : [];
      } else if (comp && typeof comp === 'object') {
        dominadas = Object.keys(comp).filter(t => this.acertosPorTipo[t] > 0).map(t => comp[t]);
      }

      return {
        xpTotal: this.xpTotal,
        nivel: this.nivel(),
        medalhas: Array.from(this.medalhasConquistadas),
        fasesConcluidas: this.fasesConcluidasNaSessao,
        errosPorTipo: this.errosPorTipo,
        acertosPorTipo: this.acertosPorTipo,
        totalErros,
        principaisDificuldades: ranking.slice(0, 3).map(([t, n]) => ({ tipo: t, vezes: n })),
        competenciasDesenvolvidas: dominadas,
        sugestoesMelhoria: sugestoes
      };
    }

    /* ===================== Persistência ===================== */
    exportarEstado() {
      return {
        xpTotal: this.xpTotal,
        medalhas: Array.from(this.medalhasConquistadas),
        melhoresPorFase: this.melhoresPorFase
      };
    }
    importarEstado(e) {
      if (!e) return this;
      this.xpTotal = e.xpTotal || 0;
      this.medalhasConquistadas = new Set(e.medalhas || []);
      this.melhoresPorFase = e.melhoresPorFase || {};
      return this;
    }
  }

  ProfiGamificacao.MEDALHAS = MEDALHAS;
  ProfiGamificacao.NIVEIS = NIVEIS;

  global.ProfiGamificacao = ProfiGamificacao;
  if (typeof module !== 'undefined' && module.exports) module.exports = ProfiGamificacao;
})(typeof window !== 'undefined' ? window : globalThis);
