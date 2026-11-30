/**
 * Paleta Semântica Única do Projeto — Design System Mulheres em Diálogo (Editorial Claro).
 */
export const SEMANTIC_PALETTE = {
  // Cores principais exclusivas por rótulo
  female: '#D946BE',       // Rosa vibrante — exclusivo para Mulheres / Eleitas / Top 3 Eleitas
  femaleTop1: '#A21CAF',   // Rosa intenso — #1 em mulheres eleitas no mapa
  femaleText: '#A21CAF',   // Rosa alto contraste para rótulos e texto inline em papel claro
  femaleLight: '#E879F9',  // Rosa claro — subperfil feminino ≤1.000 votos no Sankey
  women: '#D946BE',
  pink: '#FC7CE5',         // Rosa luminoso — equivalente no Hero escuro (03 · Cadeira)
  pinkDeep: '#D946BE',
  highlight: '#F8DF4F',    // Amarelo solar — exclusivo para Cota mínima 30% / Faixa 30%–33% / Papel
  highlightInk: '#C98A00', // Âmbar dourado legível em linhas/bordas da cota
  highlightText: '#7A5200',
  floor: '#C98A00',
  emerald: '#007D5B',      // Verde esmeralda — Fundo Público / Proporcional / >33% / ≥1,0×
  ok: '#007D5B',
  deficit: '#DC2626',      // Vermelho alerta — exclusivo para déficit (H3) / queda (<100% em H6)
  deficitText: '#B91C1C',
  alert: '#DC2626',
  male: '#4B636E',         // Ardósia petróleo — exclusivo para Homens / Quadrante Homens
  men: '#4B636E',
  funnelStart: '#647A71',  // Sálvia — etapa inicial do funil (1. Candidatas em H5)
  votesStage: '#E5A910',   // Âmbar urna — etapa intermediária de votos nominais (H5)

  // Anos / Série Temporal (única cor por ano em toda a página)
  y2018: '#94A89F',
  y2022: '#0284C7',        // Azul — exclusivo para 2022
  y2022Text: '#0369A1',    // Azul alto contraste para texto inline
  y2026: '#FA532E',        // Laranja — exclusivo para 2026
  y2026Text: '#D93814',    // Laranja alto contraste para texto inline
  connector: '#94A3B8',    // Cinza neutro único — deslocamento/avanço da mediana no Gráfico 2

  // Fontes e Destinos de Receita/Despesa (unificados entre H2 e H4)
  fefc: '#007D5B',         // Fundo Público (FEFC/FP)
  fp: '#0E8C93',
  privFill: '#6366F1',     // Índigo — exclusivo para Recursos Privados / Próprios (H2 e H4)
  privStroke: '#4338CA',   // Contorno de Recursos Privados
  prop: '#C98A00',
  priv: '#6366F1',
  shared: '#B45309',       // Cobre/Terracota — exclusivo para Fornecedores Compartilhados (H4)
  direct: '#0E8C93',       // Petróleo teal — exclusivo para Campanha Direta (H4)
  cands: '#8B5CF6',        // Violeta — Repasses a Candidaturas (H4)
  party: '#64748B',        // Grafite — Direção Partidária (H4)

  // Superfícies & Texto sobre papel claro
  surface: '#FFFFFF',
  surfaceAlt: '#FBF8F1',
  ink: '#142620',
  muted: '#3D524A',
  subtle: '#647A71',
  grid: '#E2ECE7',
};
