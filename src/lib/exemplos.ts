// Listas de exemplo para começar o catálogo, escolhidas pela profissão. Os preços são só um ponto de partida.

type Lista = [string, number][];

const LISTAS: [RegExp, Lista][] = [
  [/eletric/, [['Visita técnica', 80], ['Troca de tomada ou interruptor', 35], ['Instalação de chuveiro', 120], ['Instalação de ventilador de teto', 150], ['Troca de disjuntor', 60], ['Instalação de luminária', 45]]],
  [/encan|hidraul/, [['Visita técnica', 80], ['Desentupimento de pia', 120], ['Troca de torneira', 60], ['Troca de sifão', 50], ['Conserto de vazamento', 150], ['Instalação de vaso sanitário', 180]]],
  [/pint/, [['Pintura de parede (m²)', 25], ['Pintura de teto (m²)', 30], ['Massa corrida (m²)', 20], ['Pintura de porta', 120], ['Textura (m²)', 35]]],
  [/diarist|faxin|limpez/, [['Faxina completa', 180], ['Faxina pesada', 250], ['Passar roupa (hora)', 40], ['Limpeza pós-obra', 400]]],
  [/manicur|cabel|beleza|estetic|sobrancelh|unha/, [['Mão', 35], ['Pé', 40], ['Pé e mão', 70], ['Esmaltação em gel', 90], ['Escova', 60], ['Corte', 50]]],
  [/montad|marcen|movei/, [['Montagem de guarda-roupa', 250], ['Montagem de cama', 120], ['Montagem de rack', 100], ['Instalação de prateleira', 60], ['Desmontagem', 80]]],
  [/ar.condicionad|refrigera|climatiz/, [['Visita técnica', 80], ['Instalação de split 9.000 BTU', 450], ['Limpeza de ar-condicionado', 180], ['Recarga de gás', 250]]],
  [/informat|computador|celular|tecnico|técnico/, [['Visita técnica', 80], ['Formatação com backup', 150], ['Limpeza interna', 100], ['Troca de tela (mão de obra)', 120], ['Instalação de programas', 60]]],
  [/pedreir|obra|reform|azulej|gesso/, [['Visita técnica', 80], ['Diária de pedreiro', 250], ['Assentamento de piso (m²)', 45], ['Reboco (m²)', 35], ['Instalação de forro de gesso (m²)', 60]]],
  [/jardin|paisag|poda/, [['Corte de grama (m²)', 2], ['Poda de árvore', 150], ['Limpeza de jardim', 120], ['Plantio de muda', 25]]],
];

const GERAL: Lista = [['Visita técnica', 80], ['Mão de obra (hora)', 60], ['Deslocamento', 30]];

const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function exemplosPara(profissao: string): Lista {
  const p = sem(profissao || '');
  return LISTAS.find(([re]) => re.test(p))?.[1] ?? GERAL;
}
