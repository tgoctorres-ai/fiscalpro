/**
 * FiscalPro — Motor de Plano de Estudos v1.0
 * Gera o plano semanal automaticamente baseado no progresso de cada matéria.
 */

// ─── CONSTANTES ─────────────────────────────────────────────────────────────

const MOTOR_VERSION = '1.0';

// Fases do ciclo de cada matéria
const FASES = {
  TEORIA:      'teoria',
  MAPEAMENTO:  'mapeamento',
  QUESTOES:    'questoes',
  TESTE:       'teste',
  REVISAO:     'revisao',   // Revisão 1 — 7 dias após o Teste
  REVISAO_2:   'revisao2',  // Revisão 2 — 30 dias após Revisão 1
  REVISAO_3:   'revisao3',  // Revisão 3 — 60 dias após Revisão 2
  REFORCO:     'reforco',
  MANUTENCAO:  'manutencao', // Manutenção contínua — 90d, 120d, 180d...
  CONCLUIDA:   'concluida',
  AGUARDANDO:  'aguardando' // PDF concluido e proximo ainda nao cadastrado: so revisoes
};

// Tipos de atividade e como finalizar cada um
const TIPOS_ATIVIDADE = {
  Teoria:      { finalizacao: 'tempo',   icone: '📘', cor: '#3b82f6' },
  Mapeamento:  { finalizacao: 'tempo',   icone: '🗺️', cor: '#f97316' },
  Questões:    { finalizacao: 'questoes', icone: '📝', cor: '#a855f7' },
  Revisão:     { finalizacao: 'tempo',   icone: '🔄', cor: '#06b6d4' },
  'Revisão 1': { finalizacao: 'tempo',   icone: '🔄', cor: '#06b6d4' },
  'Revisão 2': { finalizacao: 'tempo',   icone: '🔁', cor: '#0891b2' },
  'Revisão 3': { finalizacao: 'tempo',   icone: '✅', cor: '#059669' },
  Teste:       { finalizacao: 'questoes', icone: '🎯', cor: '#f59e0b' },
  Reforço:     { finalizacao: 'questoes', icone: '💪', cor: '#ef4444' },
  'Reforço Leve':    { finalizacao: 'questoes', icone: '💪', cor: '#ef4444' },
  'Reforço Médio':   { finalizacao: 'questoes', icone: '💪', cor: '#ef4444' },
  'Reforço Intenso': { finalizacao: 'questoes', icone: '💪', cor: '#ef4444' },
  Aprofundamento:    { finalizacao: 'tempo',   icone: '🔎', cor: '#7a9e1a' },
  'Lei Seca':  { finalizacao: 'tempo',   icone: '⚖️', cor: '#64748b' },
  Videoaula:   { finalizacao: 'tempo',   icone: '🎬', cor: '#22c55e' },
  Manutenção:  { finalizacao: 'questoes', icone: '🔁', cor: '#7c3aed' },
};

// Intervalos de revisão espaçada de longo prazo (em dias)
// Baseado na curva de Ebbinghaus + adaptação para concursos 2+ anos
const INTERVALOS_MANUTENCAO = [90, 120, 180, 270, 365]; // começa 90d após Revisão 3

// Threshold de desempenho
const THRESHOLD_APROVADO = 70; // >= 70% passa para próxima fase
const THRESHOLD_MANUTENCAO = 80; // >= 80% aumenta intervalo de manutenção

// Matérias padrão AFRFB com pesos baseados no edital 2022 (FGV)
// Peso 5 = mais cobrado, Peso 1 = menos cobrado
const MATERIAS_AFRFB = [
  {
    id: 1, nome: 'Direito Tributário', peso: 5, cor: '#f5a623',
    tipo: 'pdf', status: 'ativa',
    topicos: 'CTN, Fato Gerador, Obrigação Tributária, Crédito Tributário, Exclusão, Extinção, Garantias, Administração Tributária',
    questoesEdital: 8
  },
  {
    id: 2, nome: 'Legislação Tributária', peso: 5, cor: '#f59e0b',
    tipo: 'pdf', status: 'pausada', // ativar quando quiser
    topicos: 'IR, IPI, IOF, IRPF, IRPJ, Simples Nacional, CSLL, PIS, COFINS, Contribuições Sociais',
    questoesEdital: 10
  },
  {
    id: 3, nome: 'Legislação Aduaneira', peso: 5, cor: '#ef4444',
    tipo: 'pdf', status: 'pausada', // ativar quando quiser
    topicos: 'Regulamento Aduaneiro, Despacho Aduaneiro, Importação, Exportação, Drawback, Regime Aduaneiro Especial',
    questoesEdital: 14
  },
  {
    id: 4, nome: 'Contabilidade Geral e Avançada', peso: 5, cor: '#22c55e',
    tipo: 'pdf', status: 'ativa',
    topicos: 'Patrimônio, Balanço Patrimonial, DRE, Escrituração, Plano de Contas, CPC, IFRS',
    questoesEdital: 12
  },
  {
    id: 5, nome: 'Direito Constitucional', peso: 4, cor: '#3b82f6',
    tipo: 'pdf', status: 'ativa',
    topicos: 'Princípios Fundamentais, Direitos Fundamentais, Organização do Estado, Tributação na CF/88, Imunidades',
    questoesEdital: 8
  },
  {
    id: 6, nome: 'Direito Administrativo', peso: 4, cor: '#8b5cf6',
    tipo: 'pdf', status: 'ativa',
    topicos: 'Atos Administrativos, Licitações, Contratos, Agentes Públicos, Improbidade, Lei 14.133/21',
    questoesEdital: 8
  },
  {
    id: 7, nome: 'Direito Previdenciário', peso: 4, cor: '#06b6d4',
    tipo: 'pdf', status: 'pausada', // ativar quando quiser
    topicos: 'RGPS, RPPS, Benefícios, Custeio, Contribuições Previdenciárias, EC 103/2019',
    questoesEdital: 10
  },
  {
    id: 8, nome: 'Português', peso: 3, cor: '#a855f7',
    tipo: 'pdf', status: 'ativa',
    topicos: 'Interpretação de Texto, Gramática, Concordância, Regência, Crase, Redação Oficial',
    questoesEdital: 10
  },
  {
    id: 9, nome: 'Matemática e Raciocínio Lógico', peso: 3, cor: '#f97316',
    tipo: 'videoaula', status: 'ativa',
    topicos: 'Porcentagem, Juros, Proporcionalidade, Probabilidade, Lógica Proposicional, Sequências',
    questoesEdital: 10,
    plataforma: 'Escola de Exatas'
  },
];

// ─── FUNÇÕES UTILITÁRIAS ────────────────────────────────────────────────────

function motorFmtData(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function motorHoje() {
  return motorFmtData(new Date()); // data LOCAL (nao UTC): estudar a noite nao vira o dia seguinte
}

function motorAddDias(data, n) {
  const d = new Date(data + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return motorFmtData(d);
}

function motorDiffDias(a, b) {
  return Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 86400000);
}

function motorFmtHoras(h) {
  const hrs = Math.floor(h);
  const min = Math.round((h - hrs) * 60);
  return `${String(hrs).padStart(2,'0')}h${String(min).padStart(2,'0')}m`;
}

function motorPctAcertos(acertos, total) {
  if (!total || total === 0) return 0;
  return Math.round((acertos / total) * 100);
}

// ─── ESTADO DO MOTOR ────────────────────────────────────────────────────────

/**
 * Retorna o estado padrão de uma matéria no motor
 */
function motorEstadoMateria(mat) {
  return {
    matId: mat.id,
    fase: FASES.TEORIA,
    pdfAtual: null,        // id do PDF atual
    pdfNome: null,         // nome do PDF atual (ex: "Tributário PDF 00")
    pgAtual: 0,            // página atual no PDF
    pgTotal: 0,            // total de páginas de teoria do PDF atual
    pgMapeamento: 0,       // total de páginas de mapeamento
    pdfConcluido: false,   // se o PDF atual foi totalmente concluído
    sessoesTeo: 0,         // sessões de teoria feitas neste PDF
    sessoesMap: 0,         // sessões de mapeamento feitas
    questoesSessoes: [],   // histórico de % por sessão de questões/teste
    ultimaAtividade: null, // data da última atividade desta matéria
    // Manutenção de longo prazo
    emManutencao: false,
    cicloManutencao: 0,    // índice em INTERVALOS_MANUTENCAO
    proximaManutencao: null,
    totalPDFs: 0,          // quantos PDFs já concluiu nesta matéria
    // Videoaula (Matemática)
    aulaAtual: 0,
    sessoesVideoaula: 0,
    totalVideos: 0,
    videosAssistidos: 0,
    revisaoQueue: [],      // revisoes pendentes de PDFs ja concluidos
  };
}

/**
 * Retorna o estado padrão completo do app
 */
function motorGetDefaultState() {
  return {
    versao: MOTOR_VERSION,
    // Configurações do usuário
    nome: '',
    apiKey: '',
    horasDia: 2,
    diasSemana: 7,
    pgPorHora: 15,         // páginas de teoria por hora
    qtecMeta: 20,          // meta de questões TEC por sessão
    slotsPorDia: 0,        // atividades por dia; 0 = automático (1 atividade a cada ~1 h por dia). Fila semanal = diasSemana x slotsPorDia
    tema: 'claro',         // claro | escuro | sistema
    sessoesVideoAulaPorQuestao: 3, // a cada X videoaulas, 1 sessão de questões (Matemática)

    // Matérias
    mats: MATERIAS_AFRFB.map(m => ({
      ...m,
      status: 'ativa',      // ativa | manutencao | pausada
      ultimaRev: null,
      proxRev: null,
    })),

    // PDFs cadastrados
    pdfs: [],

    // Bizus gerados
    bizuPDFs: [],

    // Estado do motor por matéria
    estadoMat: {},          // { matId: motorEstadoMateria(mat) }

    // Metas (plano semanal)
    metaAtual: 1,
    metas: {},              // { numMeta: { ... } }

    // Sessões de estudo registradas
    sess: {},               // { 'YYYY-MM-DD': { horas, hist[] } }

    // Questões registradas
    qs: [],

    // Aprofundamentos (estudos avulsos de ~30 min escolhidos pelo aluno)
    aprof: [],

    // Caderno de erros
    cadErros: [],

    // Chat IA
    chatH: [],
  };
}

// ─── MOTOR: GERAÇÃO DO PLANO ────────────────────────────────────────────────

// ─── PLANO: utilitários ─────────────────────────────────────────────────────

function motorClone(o) { return JSON.parse(JSON.stringify(o)); }

function motorSlotsPorDia(S) {
  const n = parseInt(S.slotsPorDia);
  if (n >= 1) return Math.max(1, Math.min(4, n));
  // Automático: uma sessão a cada ~1 h de estudo por dia
  const h = parseFloat(S.horasDia) || 2;
  return Math.max(1, Math.min(4, Math.round(h)));
}

// Tempo de uma sessão (horas) = horas por dia / atividades por dia
function motorTempoSessao(S) {
  return (S.horasDia || 2) / motorSlotsPorDia(S);
}

function motorPdfsDaMateria(S, matId) {
  return (S.pdfs || [])
    .filter(p => p.matId === matId)
    .sort((a, b) => ((a.ordem || 0) - (b.ordem || 0)) || ((a.id || 0) - (b.id || 0)));
}

// Próximo PDF cadastrado depois do atual (ordem crescente). null se não houver.
function motorProximoPdf(S, matId, pdfAtualId) {
  const lista = motorPdfsDaMateria(S, matId);
  const iAtual = lista.findIndex(p => p.id === pdfAtualId);
  if (iAtual >= 0) return lista[iAtual + 1] || null;
  const est = S.estadoMat && S.estadoMat[matId];
  const feitos = new Set([...((est && est.revisaoQueue) || []).map(q => q.pdfId), ...((est && est.pdfsConcluidos) || [])]);
  return lista.find(p => !feitos.has(p.id) && p.id !== pdfAtualId) || null;
}

// Aplica um PDF a um estado de matéria (função pura sobre o objeto recebido)
function motorAplicarPdfEmEstado(est, pdf) {
  est.pdfAtual = pdf.id;
  est.pdfNome = pdf.nome;
  if (pdf.tipo === 'videoaula') {
    est.pgTotal = pdf.totalVideos || 0;
    est.pgMapeamento = 0;
    est.totalVideos = pdf.totalVideos || 0;
    est.videosAssistidos = 0;
    est.blocosTeo = null;
    est.pgOffset = 0;
  } else {
    est.pgTotal = pdf.pgTeoria || pdf.pgTot || 0;
    est.pgMapeamento = Math.max(0, (pdf.pgTot || 0) - (pdf.pgTeoria || pdf.pgTot || 0));
    est.blocosTeo = (pdf.blocosTeo && pdf.blocosTeo.length) ? pdf.blocosTeo : null;
    est.pgOffset = est.blocosTeo ? 0 : Math.max(0, (pdf.pgInicio || 1) - 1);
    est.totalVideos = 0;
    est.videosAssistidos = 0;
  }
  est.pgAtual = 0;
  est.fase = FASES.TEORIA;
  est.sessoesTeo = 0;
  est.sessoesMap = 0;
  est.questoesSessoes = [];
  est.pdfConcluido = false;
  est.emManutencao = false;
  if (!est.revisaoQueue) est.revisaoQueue = [];
  return est;
}

// Vincula um PDF ao estado real da matéria, preservando a fila de revisões
function motorVincularPdf(S, pdfId) {
  const pdf = (S.pdfs || []).find(p => p.id === pdfId);
  if (!pdf) return null;
  if (!S.estadoMat) S.estadoMat = {};
  let est = S.estadoMat[pdf.matId];
  if (!est) {
    const mat = (S.mats || []).find(m => m.id === pdf.matId) || { id: pdf.matId };
    est = S.estadoMat[pdf.matId] = motorEstadoMateria(mat);
  }
  const matObj = (S.mats || []).find(m => m.id === pdf.matId);
  if (matObj && matObj.status === 'manutencao') matObj.status = 'ativa';
  return motorAplicarPdfEmEstado(est, pdf);
}

function motorNovaEntradaRevisao(est, data) {
  return {
    pdfId: est.pdfAtual, pdfNome: est.pdfNome,
    testeConcluidoEm: data,
    revisao1ConcluidaEm: null, revisao2ConcluidaEm: null, revisao3ConcluidaEm: null,
  };
}

// Teste aprovado: guarda as revisões do PDF e ativa o próximo PDF (se existir).
// Retorna { proximoPdf, entrada }
function motorConcluirPdfAtual(S, matId, estOpcional, hojeOpcional) {
  const est = estOpcional || (S.estadoMat && S.estadoMat[matId]);
  const hoje = hojeOpcional || motorHoje();
  if (!est) return { proximoPdf: null, entrada: null };
  if (!est.revisaoQueue) est.revisaoQueue = [];
  const jaTem = est.revisaoQueue.some(q => q.pdfId === est.pdfAtual && est.pdfAtual != null);
  let entrada = null;
  if (!jaTem && est.pdfAtual != null) {
    entrada = motorNovaEntradaRevisao(est, hoje);
    est.revisaoQueue.push(entrada);
  }
  est.testeConcluidoEm = hoje;
  est.pdfConcluido = true;
  est.totalPDFs = (est.totalPDFs || 0) + 1;
  if (!est.pdfsConcluidos) est.pdfsConcluidos = [];
  if (est.pdfAtual != null && !est.pdfsConcluidos.includes(est.pdfAtual)) est.pdfsConcluidos.push(est.pdfAtual);
  const prox = motorProximoPdf(S, matId, est.pdfAtual);
  if (prox) {
    motorAplicarPdfEmEstado(est, prox);
    return { proximoPdf: prox, entrada };
  }
  est.fase = FASES.AGUARDANDO;
  return { proximoPdf: null, entrada };
}

// Reparte as vagas do plano entre as matérias, proporcional ao peso (determinístico)
function motorQuotas(mats, total) {
  const peso = m => Math.max(1, Math.min(5, parseInt(m.peso) || 3));
  const soma = mats.reduce((s, m) => s + peso(m), 0) || 1;
  const q = {};
  const resto = [];
  let usados = 0;
  mats.forEach((m, i) => {
    const bruto = total * peso(m) / soma;
    q[m.id] = Math.floor(bruto);
    usados += q[m.id];
    resto.push({ id: m.id, frac: bruto - Math.floor(bruto), peso: peso(m), i });
  });
  resto.sort((a, b) => (b.frac - a.frac) || (b.peso - a.peso) || (a.i - b.i));
  for (let k = 0; usados < total && resto.length; k++, usados++) q[resto[k % resto.length].id]++;
  return q;
}

// Simula o efeito de ter feito a atividade (usado só na geração do plano)
function motorSimAvancar(S, simEst, ativ, hoje, pgSessao) {
  switch (ativ.tipo) {
    case 'Teoria': {
      const avanco = ativ.paginasNaSessao || pgSessao;
      simEst.pgAtual = Math.min(simEst.pgTotal, simEst.pgAtual + avanco);
      if (simEst.pgAtual >= simEst.pgTotal) simEst.fase = simEst.pgMapeamento > 0 ? FASES.MAPEAMENTO : FASES.TESTE;
      break;
    }
    case 'Videoaula':
      simEst.sessoesVideoaula = (simEst.sessoesVideoaula || 0) + 1;
      if (simEst.totalVideos > 0) {
        simEst.videosAssistidos = (simEst.videosAssistidos || 0) + 1;
        simEst.pgAtual = simEst.videosAssistidos;
        if (simEst.videosAssistidos >= simEst.totalVideos) simEst.fase = FASES.MAPEAMENTO;
      }
      break;
    case 'Mapeamento':
      simEst.fase = FASES.TESTE;
      break;
    case 'Questões':
    case 'Teste':
      motorConcluirPdfAtual(S, simEst.matId, simEst, hoje);
      break;
    case 'Reforço Leve':
    case 'Reforço Médio':
    case 'Reforço Intenso':
      simEst.fase = FASES.TESTE;
      break;
    case 'Revisão 1':
    case 'Revisão 2':
    case 'Revisão 3': {
      const item = (simEst.revisaoQueue || []).find(q => q.pdfId === ativ.revisaoPdfId);
      if (item) {
        if (ativ.tipo === 'Revisão 1') item.revisao1ConcluidaEm = hoje;
        else if (ativ.tipo === 'Revisão 2') item.revisao2ConcluidaEm = hoje;
        else item.revisao3ConcluidaEm = hoje;
      }
      break;
    }
    case 'Manutenção':
      simEst.proximaManutencao = motorAddDias(hoje, INTERVALOS_MANUTENCAO[simEst.cicloManutencao || 0] || 90);
      break;
  }
}

// ─── MOTOR: GERAÇÃO DO PLANO ────────────────────────────────────────────────

// ─── FILA SEMANAL ───────────────────────────────────────────────────────────
// Tamanho da fila = dias x atividades por dia (as horas por dia definem as atividades por dia).
// 1) Cada matéria ativa entra pelo menos 1 vez (se a fila comportar); as vagas extras vão pelo peso.
// 2) Quem ficou com menos do que o peso pedia na semana anterior tem prioridade (rodízio dos extras).
// 3) A ordem é intercalada: a mesma matéria não repete no mesmo dia nem no dia seguinte, se houver alternativa.

function motorFilaPeso(m) { return Math.max(1, Math.min(5, parseInt(m.peso) || 3)); }

// Crédito por matéria: soma de (ideal - obtido) nas últimas metas. Positivo = ficou devendo.
function motorFilaCred(S, metaNum, mats) {
  const cred = {};
  mats.forEach(m => { cred[m.id] = 0; });
  const metas = S.metas || {};
  // semanas mais recentes pesam mais (metade a cada semana que passa)
  let fator = 1;
  for (let k = metaNum - 1; k >= Math.max(1, metaNum - 8); k--, fator /= 2) {
    const fi = metas[k] && metas[k].filaInfo;
    if (!fi || !fi.ideal) continue;
    mats.forEach(m => {
      if (fi.ideal[m.id] != null) cred[m.id] += fator * (fi.ideal[m.id] - ((fi.cont || {})[m.id] || 0));
    });
  }
  mats.forEach(m => { cred[m.id] = Math.max(-3, Math.min(3, cred[m.id])); });
  return cred;
}

// Quantas vezes cada matéria entra na fila
function motorFilaContagens(mats, total, cred, maxPorMat) {
  cred = cred || {};
  const teto = (maxPorMat && maxPorMat * mats.length >= total) ? maxPorMat : Infinity;
  const soma = mats.reduce((s, m) => s + motorFilaPeso(m), 0) || 1;
  const alvo = {}, cont = {};
  mats.forEach(m => { alvo[m.id] = total * motorFilaPeso(m) / soma; cont[m.id] = 0; });
  let restante = total;
  if (total >= mats.length) {
    mats.forEach(m => { cont[m.id] = 1; });
    restante = total - mats.length;
  } else {
    mats.map((m, i) => ({ m, i, s: (cred[m.id] || 0) + alvo[m.id] }))
      .sort((a, b) => (b.s - a.s) || (motorFilaPeso(b.m) - motorFilaPeso(a.m)) || (a.i - b.i))
      .slice(0, total).forEach(o => { cont[o.m.id] = 1; });
    restante = 0;
  }
  while (restante > 0) {
    let best = null;
    mats.forEach((m, i) => {
      if (cont[m.id] >= teto) return;
      const d = alvo[m.id] + (cred[m.id] || 0) - cont[m.id];
      if (!best || d > best.d + 1e-9 || (Math.abs(d - best.d) <= 1e-9 && motorFilaPeso(m) > motorFilaPeso(best.m))) best = { m, i, d };
    });
    cont[best.m.id]++;
    restante--;
  }
  return { cont, alvo };
}

// Distância (em dias) mínima entre duas entradas da mesma matéria: 2 = nem no mesmo dia nem no seguinte
function motorFilaNivel(dia, ultimo) {
  if (ultimo == null) return 2;
  const d = dia - ultimo;
  return d >= 2 ? 2 : d >= 1 ? 1 : 0;
}

// Ordem intercalada da fila (lista de ids de matéria, uma por vaga).
// Gera a ordem por "urgência" (espaçamento regular), melhora por trocas e, entre algumas variações
// de desempate, fica com a de menor custo (determinístico).
function motorFilaOrdem(mats, cont, total, diasSemana, metaNum, ultimoDiaAnterior) {
  const n = mats.length;
  const gerar = (desloc) => {
    const colocadas = {}, ultimo = {};
    mats.forEach(m => { colocadas[m.id] = 0; });
    (ultimoDiaAnterior || []).forEach(id => { ultimo[id] = -1; });
    const seq = [];
    for (let t = 0; t < total; t++) {
      const dia = Math.floor(t * diasSemana / total);
      let best = null;
      mats.forEach((m, i) => {
        if (colocadas[m.id] >= (cont[m.id] || 0)) return;
        const nivel = motorFilaNivel(dia, ultimo[m.id]);
        const urg = (cont[m.id] || 0) * (t + 1) / total - colocadas[m.id];
        const rot = (i + (metaNum || 1) + desloc) % n;
        const c = { m, nivel, urg, rot };
        if (!best) { best = c; return; }
        if (c.nivel !== best.nivel) { if (c.nivel > best.nivel) best = c; return; }
        if (Math.abs(c.urg - best.urg) > 1e-9) { if (c.urg > best.urg) best = c; return; }
        if (motorFilaPeso(c.m) !== motorFilaPeso(best.m)) { if (motorFilaPeso(c.m) > motorFilaPeso(best.m)) best = c; return; }
        if (c.rot < best.rot) best = c;
      });
      if (!best) break;
      seq.push(best.m.id);
      colocadas[best.m.id]++;
      ultimo[best.m.id] = dia;
    }
    return motorFilaRefinar(seq, total, diasSemana, ultimoDiaAnterior);
  };
  let melhor = null, custoMelhor = Infinity;
  for (let k = 0; k < Math.min(n, 8); k++) {
    const seq = gerar(k);
    const c = motorFilaCusto(seq, total, diasSemana, ultimoDiaAnterior);
    if (c < custoMelhor) { melhor = seq; custoMelhor = c; }
    if (custoMelhor === 0) break;
  }
  // Se ainda sobrou repetição próxima, tenta pontos de partida embaralhados (sequência pseudo-aleatória fixa)
  if (custoMelhor > 0 && total > 1) {
    const base = [];
    mats.forEach(m => { for (let i = 0; i < (cont[m.id] || 0); i++) base.push(m.id); });
    let seed = (((metaNum || 1) * 7919) + total * 104729 + n * 31) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let r = 0; r < 12 && custoMelhor > 0; r++) {
      const arr = base.slice();
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; }
      const seq = motorFilaRefinar(arr, total, diasSemana, ultimoDiaAnterior);
      const c = motorFilaCusto(seq, total, diasSemana, ultimoDiaAnterior);
      if (c < custoMelhor) { melhor = seq; custoMelhor = c; }
    }
  }
  return melhor || [];
}

// Custo de uma ordem: repetir a matéria no mesmo dia pesa muito, no dia seguinte pesa médio, com 1 dia de folga pesa pouco
function motorFilaCusto(seq, total, diasSemana, ultimoDiaAnterior) {
  const dias = {};
  seq.forEach((id, t) => { (dias[id] = dias[id] || []).push(Math.floor(t * diasSemana / total)); });
  let custo = 0;
  Object.keys(dias).forEach(id => {
    const l = dias[id];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const d = l[j] - l[i];
      custo += d === 0 ? 100 : d === 1 ? 10 : d === 2 ? 1 : 0;
    }
    // Último dia da meta anterior: a nova meta pode começar dias depois, então pesa bem menos
    if ((ultimoDiaAnterior || []).some(x => String(x) === id) && l.length && l[0] === 0) custo += 2;
  });
  return custo;
}

// Melhora a ordem com trocas de pares e deslocamentos de uma posição para outra, enquanto reduzir o custo (determinístico)
function motorFilaRefinar(seq, total, diasSemana, ultimoDiaAnterior) {
  seq = seq.slice();
  let atual = motorFilaCusto(seq, total, diasSemana, ultimoDiaAnterior);
  for (let passo = 0; passo < 40 && atual > 0; passo++) {
    let melhorou = false;
    for (let i = 0; i < seq.length - 1; i++) {
      for (let j = i + 1; j < seq.length; j++) {
        if (seq[i] === seq[j]) continue;
        [seq[i], seq[j]] = [seq[j], seq[i]];
        const c = motorFilaCusto(seq, total, diasSemana, ultimoDiaAnterior);
        if (c < atual) { atual = c; melhorou = true; }
        else [seq[i], seq[j]] = [seq[j], seq[i]];
      }
    }
    if (!melhorou) {
      for (let i = 0; i < seq.length && !melhorou; i++) {
        for (let j = 0; j < seq.length && !melhorou; j++) {
          if (i === j) continue;
          const t = seq.slice();
          const [x] = t.splice(i, 1);
          t.splice(j, 0, x);
          const c = motorFilaCusto(t, total, diasSemana, ultimoDiaAnterior);
          if (c < atual) { atual = c; seq = t; melhorou = true; }
        }
      }
    }
    if (!melhorou) break;
  }
  return seq;
}

/**
 * Gera o plano da semana (meta). Determinístico: o mesmo estado gera sempre o mesmo plano.
 * A meta é uma fila de diasSemana x atividades-por-dia atividades (ver FILA SEMANAL acima).
 * O campo diaIdx só distribui a fila ao longo dos dias para o calendário.
 */
function motorGerarMeta(S, metaNum) {
  const hoje = motorHoje();
  const pgSessao = motorPgPorSessao(S);
  const diasSemana = Math.max(1, Math.min(7, parseInt(S.diasSemana) || 7));
  const slotsDia = motorSlotsPorDia(S);
  const totalSlots = diasSemana * slotsDia;
  const mats = (S.mats || []).filter(m => m.status === 'ativa' || m.status === 'manutencao');
  if (!S.estadoMat) S.estadoMat = {};

  const meta = {
    num: metaNum, iniciada: hoje, concluidaEm: null, status: 'em_andamento',
    prazoExtra: 0, adiamentos: [], diasDecorridos: 0, atraso: 0, atividades: [],
    slotsPorDia: slotsDia,
  };
  if (!mats.length) return meta;

  mats.forEach(m => { if (!S.estadoMat[m.id]) S.estadoMat[m.id] = motorEstadoMateria(m); });
  motorMigrarEstados(S);

  const cred = motorFilaCred(S, metaNum, mats);
  const { cont, alvo } = motorFilaContagens(mats, totalSlots, cred, diasSemana);

  // Matérias que estudou no último dia da meta anterior (evita repetir logo no primeiro dia)
  let ultimoDiaAnt = [];
  const ant = S.metas && S.metas[metaNum - 1];
  if (ant && (ant.atividades || []).length) {
    const maxDia = Math.max(...ant.atividades.map(a => a.diaIdx || 0));
    ultimoDiaAnt = [...new Set(ant.atividades.filter(a => (a.diaIdx || 0) === maxDia).map(a => a.matId))];
  }
  const seq = motorFilaOrdem(mats, cont, totalSlots, diasSemana, metaNum, ultimoDiaAnt);

  const sim = {};
  mats.forEach(m => { sim[m.id] = motorClone(S.estadoMat[m.id]); sim[m.id].matId = m.id; });
  const esgotada = {}, colocadas = {}, ultimo = {}, slotNoDia = {};
  mats.forEach(m => { colocadas[m.id] = 0; });
  ultimoDiaAnt.forEach(id => { ultimo[id] = -1; });
  const porId = {}; mats.forEach((m, i) => { porId[m.id] = { m, i }; });
  let idx = 1;

  for (let t = 0; t < totalSlots; t++) {
    const dia = Math.floor(t * diasSemana / totalSlots);
    const planejada = seq[t] != null ? porId[seq[t]].m : null;
    // Candidatas: a planejada primeiro; se estiver esgotada, as demais pela maior dívida (alvo - colocadas)
    const cands = [];
    if (planejada && !esgotada[planejada.id]) cands.push(planejada);
    mats.map((m, i) => ({ m, i }))
      .filter(({ m }) => !esgotada[m.id] && (!planejada || m.id !== planejada.id))
      .sort((a, b) =>
        (motorFilaNivel(dia, ultimo[b.m.id]) - motorFilaNivel(dia, ultimo[a.m.id])) ||
        (((alvo[b.m.id] + (cred[b.m.id] || 0)) - colocadas[b.m.id]) - ((alvo[a.m.id] + (cred[a.m.id] || 0)) - colocadas[a.m.id])) ||
        (motorFilaPeso(b.m) - motorFilaPeso(a.m)) || (a.i - b.i))
      .forEach(({ m }) => cands.push(m));
    // Se a planejada cairia no mesmo dia de outra entrada dela (porque uma substituta ocupou a vaga antes), passa para o fim
    if (planejada && cands[0] === planejada && motorFilaNivel(dia, ultimo[planejada.id]) === 0 && cands.length > 1) {
      cands.push(cands.shift());
    }
    let escolhida = null;
    for (const m of cands) {
      const ativ = motorGerarAtividade(S, m, sim[m.id], pgSessao, metaNum, idx, dia);
      if (!ativ) { esgotada[m.id] = true; continue; }
      escolhida = { m, ativ };
      break;
    }
    if (!escolhida) continue; // nada disponível (todas as matérias aguardando)
    const { m, ativ } = escolhida;
    slotNoDia[dia] = (slotNoDia[dia] || 0) + 1;
    ativ.slot = slotNoDia[dia] - 1;
    meta.atividades.push(ativ);
    idx++;
    colocadas[m.id]++;
    ultimo[m.id] = dia;
    motorSimAvancar(S, sim[m.id], ativ, hoje, pgSessao);
  }

  // Guarda o que foi entregue para o rodízio das próximas semanas
  meta.filaInfo = { total: totalSlots, ideal: {}, cont: {} };
  mats.forEach(m => { meta.filaInfo.ideal[m.id] = Math.round(alvo[m.id] * 1000) / 1000; meta.filaInfo.cont[m.id] = colocadas[m.id]; });
  return meta;
}

function motorDiasDesde(dataStr) {
  if (!dataStr) return 999;
  return Math.max(0, motorDiffDias(motorHoje(), dataStr));
}


function motorPgRealRange(blocosTeo, pgBase, pgSessao) {
  const tolerance = 5; // pode ultrapassar até 5 págs o alvo para não cortar blocos pequenos
  let flat = 0;
  let startIdx = -1;
  let startOff = 0;

  // Encontra o bloco onde pgBase cai
  for (let i = 0; i < blocosTeo.length; i++) {
    const sz = blocosTeo[i].fim - blocosTeo[i].ini + 1;
    if (pgBase < flat + sz) { startIdx = i; startOff = pgBase - flat; break; }
    flat += sz;
  }
  if (startIdx === -1) return null;

  const partes = [];
  let total = 0;
  let firstIni = null;
  let lastFim = null;

  for (let i = startIdx; i < blocosTeo.length; i++) {
    const b = blocosTeo[i];
    const off   = (i === startIdx) ? startOff : 0;
    const avail = (b.fim - b.ini + 1) - off;
    const ini   = b.ini + off;

    if (avail > pgSessao + tolerance) {
      // Bloco enorme: partir — pegar apenas o que falta para completar a sessão
      const take = (total === 0) ? pgSessao : Math.max(0, pgSessao - total);
      if (take > 0) {
        partes.push(`Pág. ${ini} a ${ini + take - 1}`);
        if (firstIni === null) firstIni = ini;
        lastFim = ini + take - 1;
        total  += take;
      }
      break;
    }

    // Bloco normal: incluir se aproxima do alvo (minimização de distância)
    const newTotal = total + avail;
    if (total === 0) {
      // Primeiro bloco: sempre incluir
      partes.push(`Pág. ${ini} a ${b.fim}`);
      firstIni = ini; lastFim = b.fim; total = newTotal;
    } else {
      const distAtual = Math.abs(total    - pgSessao);
      const distNova  = Math.abs(newTotal - pgSessao);
      if (distNova <= distAtual && newTotal <= pgSessao + tolerance) {
        partes.push(`Pág. ${ini} a ${b.fim}`);
        lastFim = b.fim; total = newTotal;
      } else break;
    }
  }

  if (total === 0) return null;
  return { pgIni: firstIni, pgFim: lastFim, paginasNaSessao: total, label: partes.join(' + ') };
}

function motorGerarAtividade(S, mat, est, pgSessao, metaNum, idx, diaIdx) {
  const hoje = motorHoje();
  const codigo = motorGerarCodigo(mat, metaNum, idx);
  const tSessao = motorTempoSessao(S);
  const base = { diaIdx, tempoPrev: tSessao };

  // 1) Revisões vencidas de PDFs já concluídos (rodam em paralelo com a teoria do PDF atual)
  const fila = est.revisaoQueue || [];
  for (const item of fila) {
    if (!item.revisao1ConcluidaEm && motorDiasDesde(item.testeConcluidoEm) >= 7) {
      return motorAtividade(mat, 'Revisão 1', `Revisão 1 — ${item.pdfNome || mat.nome}`,
        `Bizus + Caderno de Erros (${motorDiasDesde(item.testeConcluidoEm)}d após o Teste)`,
        idx, codigo, item.pdfNome, { ...base, revisaoPdfId: item.pdfId });
    }
    if (item.revisao1ConcluidaEm && !item.revisao2ConcluidaEm && motorDiasDesde(item.revisao1ConcluidaEm) >= 30) {
      return motorAtividade(mat, 'Revisão 2', `Revisão 2 — ${item.pdfNome || mat.nome}`,
        `Bizus + questões do Caderno de Erros (${motorDiasDesde(item.revisao1ConcluidaEm)}d após a Revisão 1)`,
        idx, codigo, item.pdfNome, { ...base, revisaoPdfId: item.pdfId });
    }
    if (item.revisao2ConcluidaEm && !item.revisao3ConcluidaEm && motorDiasDesde(item.revisao2ConcluidaEm) >= 60) {
      return motorAtividade(mat, 'Revisão 3', `Revisão 3 — ${item.pdfNome || mat.nome}`,
        `Simulado dos Bizus + revisão completa de Erros (${motorDiasDesde(item.revisao2ConcluidaEm)}d após a Revisão 2)`,
        idx, codigo, item.pdfNome, { ...base, revisaoPdfId: item.pdfId });
    }
  }

  // 2) Matéria em manutenção de longo prazo
  if (est.emManutencao || est.fase === FASES.MANUTENCAO) {
    if (!est.proximaManutencao || est.proximaManutencao <= hoje) {
      return motorAtividade(mat, 'Manutenção', `Revisão de longo prazo — ${mat.nome}`,
        'Resolva questões TEC + revise Bizus desta matéria', idx, codigo, est.pdfNome, base);
    }
    return null;
  }

  // 3) Só revisões: PDF concluído e próximo ainda não cadastrado
  if (est.fase === FASES.AGUARDANDO || est.fase === FASES.CONCLUIDA) return null;

  // 4) Sem PDF cadastrado
  if (!est.pdfAtual && !est.pdfNome) {
    return {
      idx, matId: mat.id, matNome: mat.nome, matCor: mat.cor, pdfId: null,
      tipo: 'Teoria', titulo: mat.nome,
      sub: 'Cadastre um PDF para esta matéria em PDFs & Material',
      rel: mat.peso, tempo: null, desemp: null, status: 'pendente',
      codigo, diaIdx, semPDF: true, finalizacao: 'tempo', tempoPrev: tSessao,
      icone: '📘', cor: '#3b82f6',
    };
  }

  const nomeMod = est.pdfNome || mat.nome;
  const ehVideo = (est.totalVideos > 0) || mat.tipo === 'videoaula';
  let fase = est.fase;

  // Teoria já lida por inteiro (por exemplo após correção manual): segue o fluxo
  if (fase === FASES.TEORIA && !ehVideo && est.pgTotal > 0 && (est.pgAtual || 0) >= est.pgTotal) {
    fase = est.pgMapeamento > 0 ? FASES.MAPEAMENTO : FASES.TESTE;
  }
  if (fase === FASES.TEORIA && !ehVideo && !(est.pgTotal > 0)) {
    fase = est.pgMapeamento > 0 ? FASES.MAPEAMENTO : FASES.TESTE;
  }
  if (fase === FASES.REVISAO || fase === FASES.REVISAO_2 || fase === FASES.REVISAO_3) return null;

  switch (fase) {
    case FASES.TEORIA: {
      if (ehVideo) return motorGerarAtivVideoaula(S, mat, est, metaNum, idx, codigo, diaIdx);
      const pgBase = est.pgAtual || 0;
      let pgIni, pgFim, paginasNaSessao, pgLabel = null;
      if (est.blocosTeo && est.blocosTeo.length) {
        const range = motorPgRealRange(est.blocosTeo, pgBase, pgSessao);
        if (!range) return null;
        pgIni = range.pgIni; pgFim = range.pgFim; paginasNaSessao = range.paginasNaSessao; pgLabel = range.label;
      } else {
        const pgOffset = est.pgOffset || 0;
        paginasNaSessao = Math.min(pgSessao, est.pgTotal - pgBase);
        pgIni = pgBase + 1 + pgOffset;
        pgFim = pgIni + paginasNaSessao - 1;
      }
      const tPg = Math.max(0.25, Math.min(tSessao * 1.3, paginasNaSessao / (S.pgPorHora || 15)));
      return motorAtividade(mat, 'Teoria', nomeMod, pgLabel || `Pág. ${pgIni} a ${pgFim}`,
        idx, codigo, est.pdfNome, { ...base, tempoPrev: tPg, pgIni, pgFim, paginasNaSessao });
    }

    case FASES.MAPEAMENTO:
      return motorAtividade(mat, 'Mapeamento', `Mapeamento — ${nomeMod}`,
        'Leia as questões comentadas do final do PDF (sessão de ~1 hora)', idx, codigo, est.pdfNome, base);

    case FASES.QUESTOES:
    case FASES.TESTE:
      return motorAtividade(mat, 'Teste', `Teste — ${nomeMod}`,
        `Até ${S.qtecMeta || 20} questões no TEC Concursos, sem consulta`, idx, codigo, est.pdfNome, base);

    case FASES.REFORCO: {
      const ultimo = (est.questoesSessoes && est.questoesSessoes.slice(-1)[0]) || 0;
      const grau = ultimo < 50 ? 'Intenso' : ultimo < 60 ? 'Médio' : 'Leve';
      const instr = grau === 'Leve' ? 'Refaça apenas as questões que errou'
        : grau === 'Médio' ? 'Refaça as questões erradas + releia os Bizus do assunto'
        : 'Revise os Bizus + veja videoaulas dos pontos fracos + refaça as questões erradas';
      return motorAtividade(mat, `Reforço ${grau}`, `Reforço — ${nomeMod}`, instr,
        idx, codigo, est.pdfNome, { ...base, grauReforco: grau });
    }

    default:
      return null;
  }
}

/**
 * Videoaula: módulo com N vídeos -> Vídeo 1..N -> Mapeamento -> Teste -> Revisões 1/2/3 -> Manutenção
 */
function motorGerarAtivVideoaula(S, mat, est, metaNum, idx, codigo, diaIdx) {
  const tSessao = motorTempoSessao(S);
  const plataforma = mat.plataforma || 'sua plataforma de videoaulas';
  if (est.totalVideos > 0) {
    const feitos = est.videosAssistidos || 0;
    if (feitos >= est.totalVideos) return null;
    const n = feitos + 1;
    return motorAtividade(mat, 'Videoaula', `${est.pdfNome || mat.nome} — Vídeo ${n} de ${est.totalVideos}`,
      `Assista no ${plataforma} e anote os pontos principais`,
      idx, codigo, plataforma, { diaIdx, tempoPrev: tSessao, videoIdx: n });
  }
  // Sem total de vídeos cadastrado: aula a aula
  return motorAtividade(mat, 'Videoaula', `${est.pdfNome || mat.nome} — Aula ${(est.aulaAtual || 0) + 1}`,
    `Assista no ${plataforma} e anote os pontos principais. Cadastre o total de vídeos em PDFs & Material para seguir o ciclo completo.`,
    idx, codigo, plataforma, { diaIdx, tempoPrev: tSessao });
}

function motorAtividade(mat, tipo, titulo, sub, idx, codigo, pdfNome, extras) {
  const tipoDef = TIPOS_ATIVIDADE[tipo] || TIPOS_ATIVIDADE['Teoria'];
  return {
    idx,
    matId: mat.id,
    matNome: mat.nome,
    matCor: mat.cor,
    pdfNome: pdfNome || null,
    tipo,
    titulo,
    sub,
    rel: mat.peso,
    tempo: null,
    tempoPrev: (extras && extras.tempoPrev) || null,
    desemp: null,
    questoesTotais: null,
    questoesAcertos: null,
    status: 'pendente', // pendente | concluida | ignorada
    codigo,
    finalizacao: tipoDef.finalizacao,
    icone: tipoDef.icone,
    cor: tipoDef.cor,
    pgIni: (extras && extras.pgIni) || null,
    pgFim: (extras && extras.pgFim) || null,
    paginasNaSessao: (extras && extras.paginasNaSessao) || null,
    revisaoPdfId: (extras && extras.revisaoPdfId) || null,
    videoIdx: (extras && extras.videoIdx) || null,
    diaIdx: (extras && extras.diaIdx) || 0,
    grauReforco: (extras && extras.grauReforco) || null,
    semPDF: false,
  };
}

/**
 * Gera código único da atividade
 */
function motorGerarCodigo(mat, metaNum, idx) {
  const prefix = mat.nome.replace(/[^A-Za-z]/g, '').substring(0,4).toUpperCase();
  return `${prefix}.M${String(metaNum).padStart(2,'0')}.${String(idx).padStart(3,'0')}`;
}

/**
 * Páginas por sessão baseado na configuração
 */
function motorPgPorSessao(S) {
  return Math.max(1, Math.round(motorTempoSessao(S) * (S.pgPorHora || 15)));
}

// ─── MOTOR: FINALIZAÇÃO DE ATIVIDADE ───────────────────────────────────────

/**
 * Processa a finalização de uma atividade e atualiza o estado da matéria.
 * @param {Object} S - estado do app
 * @param {Object} ativ - atividade finalizada
 * @param {Object} registro - { horas, minutos, questoesTotais, questoesAcertos }
 * @returns {Object} - { S atualizado, mensagem, proximaFase }
 */
function motorFinalizarAtividade(S, ativ, registro) {
  if (!S.estadoMat) S.estadoMat = {};
  if (!S.estadoMat[ativ.matId]) {
    const mat = (S.mats || []).find(m => m.id === ativ.matId);
    if (mat) S.estadoMat[ativ.matId] = motorEstadoMateria(mat);
  }

  const est = S.estadoMat[ativ.matId];
  const hoje = motorHoje();
  const horas = (registro.horas || 0) + (registro.minutos || 0) / 60;
  const pgSessao = motorPgPorSessao(S);

  // Registrar tempo na sessão diária
  if (!S.sess) S.sess = {};
  if (!S.sess[hoje]) S.sess[hoje] = { horas: 0, hist: [] };
  S.sess[hoje].horas = Math.round((S.sess[hoje].horas + horas) * 100) / 100;
  S.sess[hoje].hist.push({
    matId: ativ.matId, tipo: ativ.tipo, horas,
    questoesTotais: registro.questoesTotais || null,
    questoesAcertos: registro.questoesAcertos || null,
  });

  est.ultimaAtividade = hoje;

  let mensagem = '✅ Atividade registrada!';
  let proximaFase = est.fase;
  let sugerirReforco = false;
  let concluiuPdf = false;
  let proximoPdf = null;

  // Calcular desempenho se houver questões
  let pct = null;
  if (registro.questoesTotais > 0) {
    pct = motorPctAcertos(registro.questoesAcertos || 0, registro.questoesTotais);
  }

  switch (ativ.tipo) {
    case 'Teoria': {
      // Usar páginas realmente lidas (informado pelo usuário) > paginasNaSessao > pgSessao
      const avanco = registro.paginasLidas || ativ.paginasNaSessao || pgSessao;
      const novasPags = est.pgAtual + avanco;
      est.pgAtual = Math.min(est.pgTotal, novasPags);
      est.sessoesTeo = (est.sessoesTeo || 0) + 1;

      if (est.pgAtual >= est.pgTotal) {
        // Teoria concluída — ir para Mapeamento
        if (est.pgMapeamento > 0) {
          est.fase = FASES.MAPEAMENTO;
          mensagem = '📗 Teoria concluída! Próximo: Mapeamento';
          proximaFase = FASES.MAPEAMENTO;
        } else {
          // Sem mapeamento — ir direto para Questões
          est.fase = FASES.TESTE;
          mensagem = '📗 Teoria concluída! Próximo: Teste (questões TEC)';
          proximaFase = FASES.TESTE;
        }
      } else {
        const pgRestante = est.pgTotal - est.pgAtual;
        const sessoesRestantes = Math.ceil(pgRestante / pgSessao);
        mensagem = `📘 Pág. ${est.pgAtual}/${est.pgTotal} — faltam ~${sessoesRestantes} sessões`;
      }
      break;
    }

    case 'Mapeamento': {
      est.sessoesMap = (est.sessoesMap || 0) + 1;
      // Após mapeamento — ir direto para Teste (até 20 questões TEC)
      est.fase = FASES.TESTE;
      mensagem = '🗺️ Mapeamento concluído! Próximo: Teste (até 20 questões no TEC)';
      proximaFase = FASES.TESTE;
      break;
    }

    case 'Questões':
    case 'Teste': {
      if (pct !== null) {
        if (!est.questoesSessoes) est.questoesSessoes = [];
        est.questoesSessoes.push(pct);

        if (pct >= THRESHOLD_APROVADO) {
          // Aprovado: guarda as revisões do PDF e ativa o próximo PDF automaticamente
          const nomeAntigo = est.pdfNome || 'o PDF';
          const r = motorConcluirPdfAtual(S, ativ.matId);
          concluiuPdf = true;
          proximoPdf = r.proximoPdf;
          proximaFase = est.fase;
          mensagem = r.proximoPdf
            ? `🎯 ${pct}% no Teste! "${r.proximoPdf.nome}" foi ativado e as revisões de "${nomeAntigo}" entraram na fila.`
            : `🎯 ${pct}% no Teste! As revisões de "${nomeAntigo}" entraram na fila. Cadastre o próximo PDF para continuar a teoria.`;
        } else {
          // Abaixo do threshold — Reforço
          est.fase = FASES.REFORCO;
          sugerirReforco = true;
          mensagem = `⚠️ ${pct}% — abaixo de 70%. Reforço sugerido!`;
          proximaFase = FASES.REFORCO;
        }
      }
      break;
    }

    case 'Reforço Leve':
    case 'Reforço Médio':
    case 'Reforço Intenso': {
      if (pct !== null && pct >= THRESHOLD_APROVADO) {
        est.fase = FASES.TESTE;
        mensagem = `💪 ${pct}% após o reforço! Próximo: novo Teste`;
        proximaFase = FASES.TESTE;
      } else if (pct !== null) {
        mensagem = `💪 ${pct}% — continue no reforço`;
      }
      break;
    }

    case 'Revisão 1': {
      if (ativ.revisaoPdfId && est.revisaoQueue) {
        const item = est.revisaoQueue.find(q => q.pdfId === ativ.revisaoPdfId);
        if (item) { item.revisao1ConcluidaEm = hoje; mensagem = `✅ Revisão 1 de "${item.pdfNome}" concluída! Próxima em ~30 dias.`; }
      } else { est.revisao1ConcluidaEm = hoje; est.fase = FASES.REVISAO_2; }
      proximaFase = est.fase;
      break;
    }
    case 'Revisão 2': {
      if (ativ.revisaoPdfId && est.revisaoQueue) {
        const item = est.revisaoQueue.find(q => q.pdfId === ativ.revisaoPdfId);
        if (item) { item.revisao2ConcluidaEm = hoje; mensagem = `✅ Revisão 2 de "${item.pdfNome}" concluída! Última em ~60 dias.`; }
      } else { est.revisao2ConcluidaEm = hoje; est.fase = FASES.REVISAO_3; }
      proximaFase = est.fase;
      break;
    }
    case 'Revisão 3': {
      if (ativ.revisaoPdfId && est.revisaoQueue) {
        const item = est.revisaoQueue.find(q => q.pdfId === ativ.revisaoPdfId);
        if (item) { item.revisao3ConcluidaEm = hoje; mensagem = `🎓 Revisão 3 de "${item.pdfNome}" concluída! Material em manutenção.`; }
        // Limpar entradas totalmente concluídas da fila
        est.revisaoQueue = est.revisaoQueue.filter(q => !q.revisao3ConcluidaEm);
        if (est.fase === FASES.AGUARDANDO && est.revisaoQueue.length === 0) {
          est.fase = FASES.MANUTENCAO;
          est.emManutencao = true;
          est.cicloManutencao = 0;
          est.proximaManutencao = motorAddDias(hoje, INTERVALOS_MANUTENCAO[0]);
          const matObj = (S.mats || []).find(x => x.id === ativ.matId);
          if (matObj) matObj.status = 'manutencao';
          mensagem += ' Matéria em manutenção de longo prazo.';
        }
      } else { est.revisao3ConcluidaEm = hoje; est.fase = FASES.MANUTENCAO; }
      proximaFase = est.fase;
      break;
    }

    case 'Videoaula': {
      est.sessoesVideoaula = (est.sessoesVideoaula || 0) + 1;
      est.aulaAtual = (est.aulaAtual || 0) + 1;
      if (est.totalVideos > 0) {
        const qtd = registro.videosNaSessao || 1;
        est.videosAssistidos = Math.min(est.totalVideos, (est.videosAssistidos || 0) + qtd);
        est.pgAtual = est.videosAssistidos;
        if (est.videosAssistidos >= est.totalVideos) {
          est.fase = FASES.MAPEAMENTO;
          mensagem = `🎬 Módulo concluído! Próximo: Mapeamento.`;
          proximaFase = FASES.MAPEAMENTO;
        } else {
          const faltam = est.totalVideos - est.videosAssistidos;
          mensagem = `📺 ${qtd} vídeo${qtd>1?'s':''} registrado${qtd>1?'s':''}! Faltam ${faltam} de ${est.totalVideos}.`;
        }
      } else {
        const sessoesParaQ = S.sessoesVideoAulaPorQuestao || 3;
        if (est.sessoesVideoaula % sessoesParaQ === 0) {
          est.fase = FASES.TESTE;
          mensagem = `🎬 Aula ${est.aulaAtual} concluída! Próximo: Teste (questões TEC)`;
          proximaFase = FASES.TESTE;
        } else {
          const faltam = sessoesParaQ - (est.sessoesVideoaula % sessoesParaQ);
          mensagem = `🎬 Aula ${est.aulaAtual} concluída! Faltam ${faltam} aula(s) para questões`;
        }
      }
      break;
    }

    case 'Manutenção': {
      if (pct !== null) {
        if (!est.questoesSessoes) est.questoesSessoes = [];
        est.questoesSessoes.push(pct);
        // Ajustar intervalo de manutenção baseado no desempenho
        motorAjustarManutencao(est, pct);
        mensagem = `🔁 ${pct}% na manutenção. Próxima revisão em ${INTERVALOS_MANUTENCAO[est.cicloManutencao]}d`;
      }
      break;
    }
  }

  return { S, mensagem, proximaFase, sugerirReforco, pct, concluiuPdf, proximoPdf };
}

/**
 * Chamado quando o teste é aprovado — prepara para próximo PDF ou manutenção
 */
function motorAvancarPDF(S, matId) {
  const est = S.estadoMat?.[matId];
  if (!est) return;

  est.totalPDFs = (est.totalPDFs || 0) + 1;
  est.pdfConcluido = true;

  // Verificar se há próximo PDF cadastrado
  const pdfsMateria = (S.pdfs || [])
    .filter(p => p.matId === matId)
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  const proxPDF = pdfsMateria.find(p => p.id !== est.pdfAtual && !p.concluido);

  if (proxPDF) {
    // Tem próximo PDF — resetar para Teoria
    est.pdfAtual = proxPDF.id;
    est.pdfNome = proxPDF.nome;
    est.pgAtual = 0;
    est.pgTotal = proxPDF.pgTeoria || proxPDF.pgTot || 0;
    est.pgMapeamento = (proxPDF.pgTot || 0) - (proxPDF.pgTeoria || proxPDF.pgTot || 0);
    est.fase = FASES.TEORIA;
    est.sessoesTeo = 0;
    est.sessoesMap = 0;
    est.questoesSessoes = [];
    return `📚 PDF concluído! Iniciando ${proxPDF.nome}`;
  } else {
    // Sem próximo PDF — entrar em manutenção de longo prazo
    const mat = (S.mats || []).find(m => m.id === matId);
    if (mat) mat.status = 'manutencao';
    est.fase = FASES.MANUTENCAO;
    est.emManutencao = true;
    est.cicloManutencao = 0;
    est.proximaManutencao = motorAddDias(motorHoje(), INTERVALOS_MANUTENCAO[0]);
    return `🏆 Todos os PDFs concluídos! ${est.pdfNome?.split(' ')[0] || 'Matéria'} entra em manutenção de longo prazo`;
  }
}

/**
 * Ajusta o intervalo de manutenção baseado no desempenho
 */
function motorAjustarManutencao(est, pct) {
  const hoje = motorHoje();
  if (pct >= THRESHOLD_MANUTENCAO) {
    // Ótimo desempenho — aumentar intervalo
    est.cicloManutencao = Math.min(
      (est.cicloManutencao || 0) + 1,
      INTERVALOS_MANUTENCAO.length - 1
    );
  } else if (pct < THRESHOLD_APROVADO) {
    // Fraco — voltar intervalo para metade
    est.cicloManutencao = Math.max(0, (est.cicloManutencao || 0) - 1);
  }
  // Calcular próxima data
  const intervalo = INTERVALOS_MANUTENCAO[est.cicloManutencao];
  est.proximaManutencao = motorAddDias(hoje, intervalo);
}

// ─── MOTOR: MÉTRICAS ────────────────────────────────────────────────────────

/**
 * Calcula métricas gerais do usuário
 */
function motorMetricas(S) {
  const sess = S.sess || {};
  const qs = S.qs || [];
  const hoje = motorHoje();

  // Horas totais
  const totHoras = Object.values(sess).reduce((s, v) => s + (v.horas || 0), 0);

  // Dias com estudo
  const diasEstudo = Object.keys(sess).filter(d => sess[d].horas > 0).length;

  // Média diária
  const mediaH = diasEstudo > 0 ? totHoras / diasEstudo : 0;

  // Sequência atual
  let seqAtual = 0;
  for (let i = 0; i < 365; i++) {
    const d = motorAddDias(hoje, -i);
    if (sess[d]?.horas > 0) seqAtual++;
    else break;
  }

  // Maior sequência
  let maiorSeq = 0, curSeq = 0;
  Object.keys(sess).filter(d => sess[d].horas > 0).sort().forEach((d, i, arr) => {
    if (i === 0 || motorDiffDias(d, arr[i-1]) > 1) curSeq = 1;
    else curSeq++;
    maiorSeq = Math.max(maiorSeq, curSeq);
  });

  // Questões
  const totQ = qs.reduce((s, q) => s + (q.tot || 0), 0);
  const totAc = qs.reduce((s, q) => s + (q.ac || 0), 0);
  const pctGeral = totQ > 0 ? Math.round(totAc / totQ * 100) : 0;

  // Por matéria
  const porMat = {};
  (S.mats || []).forEach(m => {
    const qsM = qs.filter(q => q.matId === m.id);
    const totM = qsM.reduce((s, q) => s + (q.tot || 0), 0);
    const acM = qsM.reduce((s, q) => s + (q.ac || 0), 0);
    porMat[m.id] = {
      nome: m.nome, cor: m.cor, peso: m.peso,
      questoes: totM,
      acertos: acM,
      pct: totM > 0 ? Math.round(acM / totM * 100) : null,
      fase: S.estadoMat?.[m.id]?.fase || FASES.TEORIA,
      status: m.status,
    };
  });

  return { totHoras, diasEstudo, mediaH, seqAtual, maiorSeq, totQ, totAc, pctGeral, porMat };
}

/**
 * Verifica matérias em manutenção que precisam aparecer no plano
 */
function motorVerificarManutencoes(S) {
  const hoje = motorHoje();
  const pendentes = [];

  (S.mats || []).forEach(mat => {
    if (mat.status !== 'manutencao') return;
    const est = S.estadoMat?.[mat.id];
    if (!est) return;
    if (est.proximaManutencao && est.proximaManutencao <= hoje) {
      pendentes.push({
        mat,
        diasAtraso: motorDiffDias(hoje, est.proximaManutencao),
        ciclo: est.cicloManutencao,
        proximoIntervalo: INTERVALOS_MANUTENCAO[est.cicloManutencao],
      });
    }
  });

  return pendentes;
}

// ─── SEGURANÇA ──────────────────────────────────────────────────────────────

/**
 * Valida o estado antes de salvar — previne dados corrompidos
 */
function motorValidarEstado(S) {
  if (!S || typeof S !== 'object') return false;
  if (!Array.isArray(S.mats)) return false;
  if (typeof S.metaAtual !== 'number') S.metaAtual = 1;
  if (!S.metas || typeof S.metas !== 'object') S.metas = {};
  if (!S.estadoMat || typeof S.estadoMat !== 'object') S.estadoMat = {};
  if (!Array.isArray(S.qs)) S.qs = [];
  if (!Array.isArray(S.cadErros)) S.cadErros = [];
  if (!Array.isArray(S.pdfs)) S.pdfs = [];
  if (!Array.isArray(S.bizuPDFs)) S.bizuPDFs = [];
  if (!S.sess || typeof S.sess !== 'object') S.sess = {};
  if (!Array.isArray(S.aprof)) S.aprof = [];
  // v5.7: 'atividades por dia' passa a ser automático (0) por padrão; quem já tinha o valor antigo migra uma vez
  if (!S._slotsAuto57) { S.slotsPorDia = 0; S._slotsAuto57 = true; }
  else if (!(parseInt(S.slotsPorDia) >= 0)) S.slotsPorDia = 0;
  motorMigrarEstados(S);
  return true;
}

/**
 * Mantém os estados por matéria coerentes:
 *  - fases antigas de revisão (revisao, revisao2, revisao3) viram entradas da fila de revisões;
 *  - matéria sem PDF vinculado recebe o primeiro PDF cadastrado;
 *  - matéria aguardando/em manutenção recebe automaticamente um PDF novo cadastrado depois.
 * É idempotente: pode rodar várias vezes.
 */
function motorMigrarEstados(S) {
  const hoje = motorHoje();
  (S.mats || []).forEach(mat => {
    const est = S.estadoMat && S.estadoMat[mat.id];
    if (!est) return;
    if (!Array.isArray(est.revisaoQueue)) est.revisaoQueue = [];
    if (est.fase === FASES.REVISAO || est.fase === FASES.REVISAO_2 || est.fase === FASES.REVISAO_3) {
      if (est.pdfAtual != null && !est.revisaoQueue.some(q => q.pdfId === est.pdfAtual)) {
        const e = motorNovaEntradaRevisao(est, est.testeConcluidoEm || est.ultimaAtividade || hoje);
        if (est.fase !== FASES.REVISAO) e.revisao1ConcluidaEm = est.revisao1ConcluidaEm || e.testeConcluidoEm;
        if (est.fase === FASES.REVISAO_3) e.revisao2ConcluidaEm = est.revisao2ConcluidaEm || e.revisao1ConcluidaEm;
        est.revisaoQueue.push(e);
      }
      if (!est.pdfsConcluidos) est.pdfsConcluidos = [];
      if (est.pdfAtual != null && !est.pdfsConcluidos.includes(est.pdfAtual)) est.pdfsConcluidos.push(est.pdfAtual);
      est.fase = FASES.AGUARDANDO;
    }
    if (!est.pdfAtual && !est.pdfNome) {
      const primeiro = motorPdfsDaMateria(S, mat.id)[0];
      if (primeiro) motorAplicarPdfEmEstado(est, primeiro);
      return;
    }
    if (est.fase === FASES.AGUARDANDO || est.fase === FASES.MANUTENCAO || est.fase === FASES.CONCLUIDA) {
      const prox = motorProximoPdf(S, mat.id, est.pdfAtual);
      if (prox) {
        if (est.pdfAtual != null && !est.revisaoQueue.some(q => q.pdfId === est.pdfAtual) && est.fase !== FASES.AGUARDANDO) {
          est.revisaoQueue.push(motorNovaEntradaRevisao(est, est.testeConcluidoEm || hoje));
        }
        if (!est.pdfsConcluidos) est.pdfsConcluidos = [];
        if (est.pdfAtual != null && !est.pdfsConcluidos.includes(est.pdfAtual)) est.pdfsConcluidos.push(est.pdfAtual);
        motorAplicarPdfEmEstado(est, prox);
        if (mat.status === 'manutencao') mat.status = 'ativa';
      }
    }
  });
}

/**
 * Faz backup do estado antes de operações destrutivas
 */
function motorBackup(S, uid) {
  // Backup local por usuário. Nunca inclui a chave da IA.
  try {
    if (!uid) return false;
    const copia = Object.assign({}, S);
    delete copia.apiKey;delete copia.bizuPDFs;delete copia._semNuvem;delete copia._semBizus;delete copia._bizLegado; // bizus têm documentos próprios na nuvem
    const prefixo = `fp_backup_${uid}_`;
    localStorage.setItem(prefixo + motorHoje(), JSON.stringify(copia));
    // Manter apenas os últimos 7 backups deste usuário
    const keys = Object.keys(localStorage).filter(k => k.startsWith(prefixo)).sort();
    if (keys.length > 7) keys.slice(0, keys.length - 7).forEach(k => localStorage.removeItem(k));
    return true;
  } catch(e) {
    console.warn('Backup falhou:', e);
    return false;
  }
}

/**
 * Remove backups antigos sem dono (formato fp_backup_AAAA-MM-DD), que ficariam
 * visíveis para qualquer conta que entrasse neste navegador.
 */
function motorLimparBackupsLegados() {
  try {
    Object.keys(localStorage).filter(k => /^fp_backup_\d{4}-\d{2}-\d{2}$/.test(k)).forEach(k => localStorage.removeItem(k));
  } catch(e) {}
}

/**
 * Restaura o backup mais recente do usuário informado
 */
function motorRestaurarBackup(uid) {
  if (!uid) return null;
  const prefixo = `fp_backup_${uid}_`;
  const keys = Object.keys(localStorage).filter(k => k.startsWith(prefixo)).sort();
  if (!keys.length) return null;
  try {
    return JSON.parse(localStorage.getItem(keys[keys.length - 1]));
  } catch(e) {
    return null;
  }
}

// ─── EXPORTAR ───────────────────────────────────────────────────────────────

// Disponibiliza globalmente para uso no index.html
window.Motor = {
  // Constantes
  FASES,
  TIPOS_ATIVIDADE,
  INTERVALOS_MANUTENCAO,
  MATERIAS_AFRFB,
  THRESHOLD_APROVADO,
  THRESHOLD_MANUTENCAO,
  // Funções
  getDefaultState:       motorGetDefaultState,
  estadoMateria:         motorEstadoMateria,
  versao:                '5.7',   // precisa bater com MOTOR_ESPERADO do index.html
  gerarMeta:             motorGerarMeta,
  filaContagens:         motorFilaContagens,
  filaOrdem:             motorFilaOrdem,
  filaCred:              motorFilaCred,
  finalizarAtividade:    motorFinalizarAtividade,
  pgRealRange:           motorPgRealRange,
  avancarPDF:            motorAvancarPDF,
  ajustarManutencao:     motorAjustarManutencao,
  metricas:              motorMetricas,
  verificarManutencoes:  motorVerificarManutencoes,
  pgPorSessao:           motorPgPorSessao,
  vincularPdf:           motorVincularPdf,
  proximoPdf:            motorProximoPdf,
  pdfsDaMateria:         motorPdfsDaMateria,
  tempoSessao:           motorTempoSessao,
  slotsPorDia:           motorSlotsPorDia,
  migrarEstados:         motorMigrarEstados,
  fmtData:               motorFmtData,
  gerarCodigo:           motorGerarCodigo,
  validarEstado:         motorValidarEstado,
  backup:                motorBackup,
  restaurarBackup:       motorRestaurarBackup,
  limparBackupsLegados:  motorLimparBackupsLegados,
  // Utils
  hoje:      motorHoje,
  addDias:   motorAddDias,
  diffDias:  motorDiffDias,
  fmtHoras:  motorFmtHoras,
  pctAcertos: motorPctAcertos,
};
