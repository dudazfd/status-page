import { useEffect, useState } from 'react'

/** Relógio que atualiza a cada `intervaloMs` (usado para tempos "há X min" e para a simulação). */
export function useAgora(intervaloMs = 1000): Date {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return agora
}
