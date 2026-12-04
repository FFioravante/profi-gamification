/* Testes simples, sem dependências. Rode com: node test.js */
const assert = require('node:assert/strict');
const Gamificacao = require('./profi-gamification.js');

let ok = 0;
function teste(nome, fn) {
  fn();
  ok++;
  console.log('ok -', nome);
}

teste('combo segue a tabela: 1.0, 1.2, 1.4, 1.7, 2.0 e trava', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1 });
  const pontos = [1, 2, 3, 4, 5, 6].map(() => g.registrarAcerto().pontos);
  assert.deepEqual(pontos, [100, 120, 140, 170, 200, 200]);
});

teste('erro tira pontos, zera o combo e nunca deixa o placar negativo', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1 });
  g.registrarAcerto();
  g.registrarAcerto();
  g.registrarErro({ tipo: 'x' });
  assert.equal(g.combo, 0);
  assert.equal(g.pontos, 220 - 40);
  g.registrarErro();
  g.registrarErro();
  g.registrarErro();
  g.registrarErro();
  g.registrarErro();
  assert.equal(g.pontos, 0);
});

teste('fator de dificuldade multiplica os pontos', () => {
  const g = new Gamificacao({ dificuldade: 'dificil' });
  g.iniciarFase({ id: 1 });
  assert.equal(g.registrarAcerto().pontos, 130);
});

teste('estrelas seguem a meta da fase e bônus de tempo só vale se concluiu', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1, tempo: 100, metaEstrelas: { 3: 400, 2: 250, 1: 100 } });
  g.registrarAcerto();
  g.registrarAcerto();
  g.registrarAcerto(); // 100 + 120 + 140 = 360
  const r = g.finalizarFase({ concluida: true, segundosRestantes: 30 });
  assert.equal(r.bonusTempo, 60);
  assert.equal(r.pontos, 420);
  assert.equal(r.estrelas, 3);

  g.iniciarFase({ id: 2, tempo: 100, metaEstrelas: { 3: 400, 2: 250, 1: 100 } });
  g.registrarAcerto();
  const r2 = g.finalizarFase({ concluida: false, segundosRestantes: 90 });
  assert.equal(r2.bonusTempo, 0);
  assert.equal(r2.estrelas, 0);
});

teste('XP nunca diminui, mesmo com muitos erros', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1 });
  g.registrarErro();
  g.registrarErro();
  const r = g.finalizarFase({ concluida: true });
  assert.ok(r.xpGanho >= 50);
  assert.equal(g.xpTotal, r.xpGanho);
});

teste('medalha Sem Erros é concedida uma única vez', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1 });
  g.registrarAcerto();
  const r1 = g.finalizarFase({ concluida: true });
  assert.ok(r1.medalhas.some(m => m.codigo === 'sem_erros'));
  g.iniciarFase({ id: 2 });
  g.registrarAcerto();
  const r2 = g.finalizarFase({ concluida: true });
  assert.ok(!r2.medalhas.some(m => m.codigo === 'sem_erros'));
});

teste('nível sobe conforme o XP e emite evento', () => {
  const g = new Gamificacao({ xpInicial: 240 });
  let subiu = null;
  g.on('nivel', n => { subiu = n; });
  g.iniciarFase({ id: 1 });
  g.registrarAcerto();
  g.finalizarFase({ concluida: true });
  assert.equal(subiu.nivel, 2);
});

teste('relatório final aponta os erros mais comuns e as competências exercitadas', () => {
  const g = new Gamificacao();
  g.iniciarFase({ id: 1 });
  g.registrarAcerto({ tipo: 'fifo' });
  g.registrarErro({ tipo: 'validade' });
  g.registrarErro({ tipo: 'validade' });
  g.registrarErro({ tipo: 'lote' });
  g.finalizarFase({ concluida: true });
  const rel = g.relatorioFinal({
    competencias: { fifo: 'Aplica o FIFO', abc: 'Classifica pela curva ABC' },
    sugestoes_melhoria: { validade: 'Confira a data de validade antes de guardar.' }
  });
  assert.equal(rel.principaisDificuldades[0].tipo, 'validade');
  assert.deepEqual(rel.competenciasDesenvolvidas, ['Aplica o FIFO']);
  assert.equal(rel.sugestoesMelhoria[0], 'Confira a data de validade antes de guardar.');
});

teste('exportar e importar estado preserva XP e medalhas', () => {
  const a = new Gamificacao();
  a.iniciarFase({ id: 1 });
  a.registrarAcerto();
  a.finalizarFase({ concluida: true });
  const b = new Gamificacao().importarEstado(a.exportarEstado());
  assert.equal(b.xpTotal, a.xpTotal);
  assert.deepEqual([...b.medalhasConquistadas], [...a.medalhasConquistadas]);
});

teste('finalizarFase sem iniciarFase dá erro claro', () => {
  assert.throws(() => new Gamificacao().finalizarFase({ concluida: true }), /iniciarFase/);
});

console.log(`\n${ok} testes passaram.`);
