const DATA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
const DATA_LONGA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "16 de dez." a partir de AAAA-MM-DD (sem problemas de fuso). */
export function dataCurta(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return DATA.format(new Date(a, m - 1, d))
}

export const dataLonga = (d: Date) => DATA_LONGA.format(d)
export const hora = (d: Date) => HORA.format(d)

/** 99.98 → "99,98%". Mostra 100% só quando não houve nenhuma queda. */
export function percentualUptime(valor: number): string {
  if (valor >= 100) return '100%'
  const truncado = Math.floor(valor * 100) / 100 // nunca arredonda 99,996 para 100%
  return `${truncado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
}

/** 75 → "1 h 15 min"; 0 → "nenhum". */
export function duracao(minutos: number): string {
  if (minutos <= 0) return 'nenhum'
  const h = Math.floor(minutos / 60)
  const m = Math.round(minutos % 60)
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** "há 5 min", "há 3 dias". */
export function tempoRelativo(d: Date, agora: Date): string {
  const seg = Math.round((agora.getTime() - d.getTime()) / 1000)
  if (seg < 45) return 'agora'
  const min = Math.round(seg / 60)
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  const dias = Math.round(h / 24)
  return dias === 1 ? 'ontem' : `há ${dias} dias`
}
