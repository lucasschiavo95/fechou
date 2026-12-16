// Agenda: datas dos serviços, dias da semana e arquivo de calendário (.ics).
// A data do serviço é guardada como o horário de Brasília digitado no formulário: "2026-12-18T09:00".
import { dinheiro } from './format';
import { numero, primeiroNome, totais, type Orcamento } from './orc';

export type Hora = { dia: string; hora: string };

export function lerAgenda(s: string): Hora | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(s || '');
  return m ? { dia: m[1], hora: m[2] } : null;
}

// Dia de hoje em Brasília, "AAAA-MM-DD".
export function hojeEmBrasilia(agora: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(agora)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

const meioDia = (dia: string) => new Date(dia + 'T12:00:00Z');

export function somarDias(dia: string, n: number) {
  return new Date(meioDia(dia).getTime() + n * 864e5).toISOString().slice(0, 10);
}

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const SEMANA_LONGA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const diaDaSemana = (dia: string) => SEMANA[meioDia(dia).getUTCDay()];
export const numeroDoDia = (dia: string) => Number(dia.slice(8, 10));

// "Hoje", "Amanhã" ou "sexta-feira, 18 de dezembro".
export function tituloDoDia(dia: string, hoje: string) {
  if (dia === hoje) return 'Hoje';
  if (dia === somarDias(hoje, 1)) return 'Amanhã';
  if (dia === somarDias(hoje, -1)) return 'Ontem';
  return porExtenso(dia, dia.slice(0, 4) !== hoje.slice(0, 4));
}

// "sexta-feira, 18 de dezembro" (com o ano, se pedir).
export function porExtenso(dia: string, comAno = false) {
  const d = meioDia(dia);
  return `${SEMANA_LONGA[d.getUTCDay()]}, ${d.getUTCDate()} de ${MES[d.getUTCMonth()]}${comAno ? ` de ${dia.slice(0, 4)}` : ''}`;
}

export type Dia = { dia: string; servicos: Orcamento[] };

// Separa a agenda: os próximos 7 dias em tira, os serviços por dia, os que já passaram sem pagar e os aprovados sem data.
export function montarAgenda(orcs: Orcamento[], agora: Date) {
  const hoje = hojeEmBrasilia(agora);
  const marcados = orcs
    .filter((o) => o.status !== 'recusado' && lerAgenda(o.agenda))
    .sort((a, b) => a.agenda.localeCompare(b.agenda) || a.numero - b.numero);
  const porDia = (lista: Orcamento[]) => {
    const dias: Dia[] = [];
    for (const o of lista) {
      const dia = o.agenda.slice(0, 10);
      if (dias.at(-1)?.dia !== dia) dias.push({ dia, servicos: [] });
      dias.at(-1)!.servicos.push(o);
    }
    return dias;
  };
  const proximos = marcados.filter((o) => o.agenda.slice(0, 10) >= hoje);
  const conta = new Map<string, number>();
  for (const o of proximos) conta.set(o.agenda.slice(0, 10), (conta.get(o.agenda.slice(0, 10)) || 0) + 1);
  return {
    hoje,
    semana: Array.from({ length: 7 }, (_, i) => {
      const dia = somarDias(hoje, i);
      return { dia, n: conta.get(dia) || 0 };
    }),
    proximos: porDia(proximos),
    // Já passou a data e o cliente ainda não pagou tudo (só os aprovados: um orçamento em aberto com data vencida é só um rascunho velho).
    passados: porDia(marcados.filter((o) => o.agenda.slice(0, 10) < hoje && o.status === 'aprovado')).reverse(),
    semData: orcs.filter((o) => o.status === 'aprovado' && !lerAgenda(o.agenda)).sort((a, b) => a.numero - b.numero),
  };
}

// Mensagem de confirmação para o WhatsApp.
export function mensagemConfirmar(o: Pick<Orcamento, 'cliente' | 'agenda' | 'endereco'>, nomeDoProfissional: string) {
  const h = lerAgenda(o.agenda);
  if (!h) return '';
  const nome = primeiroNome(o.cliente);
  return (
    `Olá${nome ? ' ' + nome : ''}, tudo bem? Confirmando o serviço de ${porExtenso(h.dia)}, às ${h.hora}` +
    (o.endereco ? `, em ${o.endereco}` : '') +
    `. Se surgir algum imprevisto, me avise por aqui.` +
    (nomeDoProfissional ? `\n${nomeDoProfissional}` : '')
  );
}

// ---------- Arquivo de calendário (.ics) ----------

// Brasília não tem horário de verão desde 2019: o horário local é sempre UTC-3.
function emUtc(h: Hora) {
  const [a, m, d] = h.dia.split('-').map(Number);
  const [hh, mm] = h.hora.split(':').map(Number);
  return new Date(Date.UTC(a, m - 1, d, hh + 3, mm));
}

const carimbo = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const escapar = (s: string) =>
  String(s || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\\;,]/g, (c) => '\\' + c)
    .replace(/\n/g, '\\n');

// Linhas de no máximo 75 bytes, como pede o formato; as seguintes começam com espaço.
function dobrar(linha: string) {
  const enc = new TextEncoder();
  const partes: string[] = [];
  let atual = '';
  let bytes = 0;
  for (const c of linha) {
    const n = enc.encode(c).length;
    if (bytes + n > (partes.length ? 74 : 75)) {
      partes.push(atual);
      atual = '';
      bytes = 0;
    }
    atual += c;
    bytes += n;
  }
  partes.push(atual);
  return partes.join('\r\n ');
}

export type ParaQuem = 'profissional' | 'cliente';

export function arquivoIcs(
  o: Orcamento,
  opcoes: { para: ParaQuem; nomeDoProfissional: string; telefoneDoProfissional?: string; link: string; agora: Date },
) {
  const h = lerAgenda(o.agenda);
  if (!h) return null;
  const inicio = emUtc(h);
  const fim = new Date(inicio.getTime() + 2 * 3600e3);
  const itens = o.itens.filter((i) => i.d).map((i) => (i.q !== 1 ? `${i.q} x ${i.d}` : i.d));
  const titulo =
    opcoes.para === 'profissional'
      ? `Serviço: ${o.cliente || 'cliente'}`
      : `Serviço${opcoes.nomeDoProfissional ? ' com ' + opcoes.nomeDoProfissional : ''}`;
  const descricao = [
    `Orçamento nº ${numero(o.numero)} · ${dinheiro(totais(o).total)}`,
    ...itens,
    opcoes.para === 'profissional' && o.tel ? `WhatsApp do cliente: ${o.tel}` : '',
    opcoes.para === 'cliente' && opcoes.telefoneDoProfissional ? `WhatsApp: ${opcoes.telefoneDoProfissional}` : '',
    opcoes.link,
  ].filter(Boolean).join('\n');
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fechou//Agenda//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // O mesmo id para o mesmo orçamento: importar de novo atualiza o evento em vez de duplicar.
    `UID:${o.id}-${opcoes.para}@fechou`,
    `DTSTAMP:${carimbo(opcoes.agora)}`,
    `DTSTART:${carimbo(inicio)}`,
    `DTEND:${carimbo(fim)}`,
    `SUMMARY:${escapar(titulo)}`,
    o.endereco ? `LOCATION:${escapar(o.endereco)}` : '',
    `DESCRIPTION:${escapar(descricao)}`,
    opcoes.link ? `URL:${opcoes.link}` : '',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    `DESCRIPTION:${escapar(titulo)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return linhas.map(dobrar).join('\r\n') + '\r\n';
}
