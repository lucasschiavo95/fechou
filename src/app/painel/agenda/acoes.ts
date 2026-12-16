'use server';
import { exigirUsuario } from '@/lib/auth';
import { marcadosNoDia } from '@/lib/dados';

// Para o editor avisar quando já existe outro serviço no mesmo dia.
export async function servicosDoDia(dia: string, exceto: string | null) {
  const u = await exigirUsuario();
  const r = await marcadosNoDia(u.id, String(dia), exceto ? String(exceto) : null);
  return r.map((s) => ({ hora: s.agenda.slice(11, 16), cliente: s.cliente || 'Cliente sem nome', numero: Number(s.numero) }));
}
