import { useState } from 'react'

export function useDeviceTier() {
  const [tier] = useState<'low' | 'mid' | 'high'>(() => {
    const cores = navigator.hardwareConcurrency ?? 4
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
    const mobile = window.matchMedia('(max-width: 760px)').matches
    if (mobile || cores <= 4 || memory <= 4) return 'low'
    if (cores >= 8 && memory >= 8) return 'high'
    return 'mid'
  })

  return tier
}
