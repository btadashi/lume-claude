// Content fixtures — ported from data.jsx

export interface NavChild { id: string; label: string; active?: boolean; }
export interface NavItem {
  id: string;
  label: string;
  icon?: string;
  badge?: string;
  children?: NavChild[];
}
export interface NavSection { section: string; items: NavItem[]; }

export const NAV: NavSection[] = [
  {
    section: 'Início',
    items: [
      { id: 'home', label: 'Visão geral', icon: 'home' },
      { id: 'novidades', label: 'Novidades', icon: 'spark', badge: 'v6.4' },
      { id: 'guia-rapido', label: 'Guia rápido', icon: 'compass' },
    ],
  },
  {
    section: 'Módulos',
    items: [
      {
        id: 'diagnostico',
        label: 'Diagnóstico Empresarial',
        icon: 'leaf',
        children: [
          { id: 'diag-overview', label: 'Visão geral' },
          { id: 'diag-questionario', label: 'Questionário inteligente', active: true },
          { id: 'diag-scoring', label: 'Modelo de scoring' },
          { id: 'diag-relatorio', label: 'Relatório gerado' },
          { id: 'diag-acoes', label: 'Plano de ação' },
        ],
      },
      {
        id: 'playbooks',
        label: 'Playbooks de Consultoria',
        icon: 'leaf',
        children: [
          { id: 'pb-criar', label: 'Criar playbook' },
          { id: 'pb-versoes', label: 'Versões e branches' },
          { id: 'pb-aprovacao', label: 'Fluxo de aprovação' },
        ],
      },
      {
        id: 'indicadores',
        label: 'Painel de Indicadores',
        icon: 'leaf',
        children: [
          { id: 'ind-kpi', label: 'Definir KPIs' },
          { id: 'ind-meta', label: 'Metas e metas SMART' },
          { id: 'ind-export', label: 'Exportar para diretoria' },
        ],
      },
      { id: 'clientes', label: 'CRM de Clientes', icon: 'leaf' },
      { id: 'horas', label: 'Apontamento de Horas', icon: 'leaf' },
    ],
  },
  {
    section: 'Integrações',
    items: [
      { id: 'api', label: 'API REST', icon: 'plug' },
      { id: 'webhooks', label: 'Webhooks', icon: 'plug' },
      { id: 'sso', label: 'SSO / SCIM', icon: 'shield' },
    ],
  },
  {
    section: 'Operações',
    items: [
      { id: 'permissoes', label: 'Perfis e permissões', icon: 'key' },
      { id: 'auditoria', label: 'Trilha de auditoria', icon: 'eye' },
      { id: 'lgpd', label: 'LGPD & retenção', icon: 'shield' },
    ],
  },
];

export const SUGGESTIONS = [
  'Como configurar um diagnóstico empresarial?',
  'Permissões para consultor júnior',
  'Webhook quando relatório é assinado',
  'Importar clientes via planilha',
  'Calcular score do questionário',
];

export interface Featured { num: string; title: string; tag: string; date: string; }
export const FEATURED: Featured[] = [
  { num: '01', title: 'Migração para o motor de scoring v6', tag: 'Release', date: '12 abr' },
  { num: '02', title: 'Como mapear equipes em multi-cliente', tag: 'Tutorial', date: '08 abr' },
  { num: '03', title: 'Integrando o Lume com Microsoft 365', tag: 'Integração', date: '02 abr' },
  { num: '04', title: 'Padrões de relatório executivo PDF', tag: 'Guia', date: '27 mar' },
];

export interface ModuleFeatured { id: string; title: string; desc: string; icon: string; meta: string[]; }
export const MODULES_FEATURED: ModuleFeatured[] = [
  { id: 'diagnostico', title: 'Diagnóstico', desc: 'Avalie maturidade do cliente em 6 dimensões com questionário adaptativo e scoring automático.', icon: 'leaf', meta: ['28 artigos', 'atualizado há 3d'] },
  { id: 'playbooks', title: 'Playbooks', desc: 'Modele metodologias de consultoria reutilizáveis com versionamento, aprovação e variantes por setor.', icon: 'book', meta: ['19 artigos', 'atualizado há 1sem'] },
  { id: 'indicadores', title: 'Indicadores', desc: 'Painéis de KPI conectados aos engajamentos. Metas SMART, alertas e exportação executiva.', icon: 'chart', meta: ['22 artigos', 'atualizado há 2d'] },
  { id: 'integracoes', title: 'Integrações', desc: 'API REST, webhooks, SSO/SCIM e conectores nativos para CRM, ERP e suites de produtividade.', icon: 'plug', meta: ['41 artigos', 'atualizado hoje'] },
];

export interface CmdkItem { title: string; path: string; screen?: string; ai?: boolean; action?: boolean; }
export interface CmdkGroup { group: string; items: CmdkItem[]; }
export const CMDK_DATA: CmdkGroup[] = [
  {
    group: 'Páginas',
    items: [
      { title: 'Configurar questionário inteligente', path: 'Diagnóstico › Questionário', screen: 'article' },
      { title: 'Modelo de scoring', path: 'Diagnóstico › Scoring', screen: 'article' },
      { title: 'Plano de ação automatizado', path: 'Diagnóstico › Plano de ação', screen: 'article' },
      { title: 'Webhooks: eventos de assinatura', path: 'Integrações › Webhooks', screen: 'article' },
      { title: 'Perfis e permissões granulares', path: 'Operações › Permissões', screen: 'article' },
    ],
  },
  {
    group: 'Perguntar ao Lume',
    items: [
      { title: 'Como funciona o cálculo do score adaptativo?', path: 'Resposta gerada com 4 fontes', screen: 'ragfull', ai: true },
      { title: 'Posso versionar playbooks por cliente?', path: 'Resposta gerada com 2 fontes', screen: 'ragfull', ai: true },
    ],
  },
  {
    group: 'Ações',
    items: [
      { title: 'Abrir changelog', path: 'Atalho · v6.4', action: true },
      { title: 'Alternar tema', path: 'Atalho · ⌘ + .', action: true },
    ],
  },
];

export interface RagPrompt { title: string; desc: string; icon: string; }
export const RAG_EMPTY_PROMPTS: RagPrompt[] = [
  { title: 'Como criar um questionário', desc: 'Passo a passo do módulo de diagnóstico', icon: 'leaf' },
  { title: 'Diferença entre score e nota', desc: 'Conceitos do motor v6', icon: 'spark' },
  { title: 'Webhook de assinatura', desc: 'Configurar evento report.signed', icon: 'plug' },
];

export type RagToken =
  | { t: string; k: 'txt' | 'b' | 'code' }
  | { t: string; k: 'cite'; n: number }
  | { t: 'CODE'; k: 'block'; lang: string; code: string };

export interface RagCitation { n: number; title: string; path: string; target: string; }

export interface RagSampleQA {
  question: string;
  tokens: RagToken[];
  citations: RagCitation[];
  followups: string[];
}

export const RAG_SAMPLE_QA: RagSampleQA = {
  question: 'Como funciona o cálculo do score adaptativo no Diagnóstico?',
  tokens: [
    { t: 'O ', k: 'txt' },
    { t: 'score adaptativo ', k: 'b' },
    { t: 'do Lume combina ', k: 'txt' },
    { t: 'três sinais', k: 'b' },
    { t: ': peso da pergunta no setor do cliente, consistência interna das respostas e benchmark do segmento ', k: 'txt' },
    { t: '[1]', k: 'cite', n: 1 },
    { t: '. O cálculo acontece em três passos:\n\n', k: 'txt' },
    { t: 'Cada resposta gera um ', k: 'txt' },
    { t: 'vetor de evidência', k: 'b' },
    { t: ' (0–1) ponderado pela ', k: 'txt' },
    { t: 'matriz de relevância', k: 'code' },
    { t: ' do setor selecionado no cadastro do cliente ', k: 'txt' },
    { t: '[2]', k: 'cite', n: 2 },
    { t: '. Esse passo é determinístico — você pode reproduzí-lo via API:\n\n', k: 'txt' },
    {
      t: 'CODE', k: 'block', lang: 'ts', code:
`// Reproduz o scoring do questionário 6.4
import { lume } from "@lume/sdk";

const score = await lume.diagnostics.score({
  clientId: "cli_2N7…",
  answers: payload.answers,
  sector: "saude-suplementar",
  benchmark: "auto",      // usa media do segmento
});

console.log(score.value);  // 0.71
console.log(score.gaps);   // ["governanca", "dados"]`
    },
    { t: 'Em seguida, ', k: 'txt' },
    { t: 'o agregador ', k: 'txt' },
    { t: 'ScoreEngine.aggregate()', k: 'code' },
    { t: ' consolida os vetores em 6 dimensões e aplica suavização bayesiana para evitar oscilação em amostras pequenas ', k: 'txt' },
    { t: '[3]', k: 'cite', n: 3 },
    { t: '. Por fim, o painel exibe o ', k: 'txt' },
    { t: 'score relativo', k: 'b' },
    { t: ' comparado ao benchmark do setor.', k: 'txt' },
  ],
  citations: [
    { n: 1, title: 'Modelo de scoring', path: 'Diagnóstico › Scoring › Visão geral', target: 'diag-scoring' },
    { n: 2, title: 'Matriz de relevância por setor', path: 'Diagnóstico › Scoring › Matriz', target: 'diag-scoring' },
    { n: 3, title: 'Suavização bayesiana', path: 'API › Diagnostics › aggregate', target: 'api' },
  ],
  followups: [
    'Posso customizar a matriz de relevância?',
    'Como exportar o score para o relatório executivo?',
    'Diferença entre score absoluto e relativo',
  ],
};

export interface RagFullExample { lbl: string; q: string; }
export const RAGFULL_EXAMPLES: RagFullExample[] = [
  { lbl: 'Configuração', q: 'Como configurar pesos por setor no diagnóstico?' },
  { lbl: 'Integração', q: 'Posso disparar um webhook quando o score muda mais de 10%?' },
  { lbl: 'Permissões', q: 'Quem pode editar um playbook depois da aprovação?' },
  { lbl: 'Operação', q: 'Como exportar todos os engajamentos de um consultor para CSV?' },
];

export const TOC_ITEMS = [
  { id: 'overview', label: 'Visão geral', level: 2 },
  { id: 'configurar', label: 'Configurar um questionário', level: 2 },
  { id: 'passos', label: 'Passo a passo', level: 3 },
  { id: 'pesos', label: 'Pesos por setor', level: 3 },
  { id: 'scoring', label: 'Como o scoring é calculado', level: 2 },
  { id: 'api', label: 'Reproduzindo via API', level: 3 },
  { id: 'integracoes', label: 'Disparar webhooks', level: 2 },
  { id: 'casos', label: 'Casos comuns', level: 2 },
];
