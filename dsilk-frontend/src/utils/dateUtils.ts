/**
 * Utilitários de data no fuso horário local (evita deslocamento UTC de toISOString()).
 */

export function formatarDataLocalISO(date: Date): string {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function obterHojeLocalISO(): string {
  return formatarDataLocalISO(new Date());
}

export function adicionarDiasISO(dataISO: string, diasOffset: number): string {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const d = new Date(ano, mes - 1, dia);
  d.setDate(d.getDate() + diasOffset);
  return formatarDataLocalISO(d);
}
