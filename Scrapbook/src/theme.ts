import type { CSSProperties } from 'react'
import type { Preferences } from './model'

export const gradients = {
  violet: 'radial-gradient(ellipse at 82% 22%, #d32794 0, transparent 52%), radial-gradient(ellipse at 50% 97%, #612bec 0, transparent 64%), linear-gradient(120deg,#10082c 15%,#342082 83%)',
  cobalt: 'radial-gradient(ellipse at 85% 10%, #08a0c1 0, transparent 49%), radial-gradient(ellipse at 58% 100%, #632ad4 0, transparent 67%), linear-gradient(120deg,#080e3b 10%,#203bc8 82%)',
  ember: 'radial-gradient(ellipse at 89% 8%, #f38a4e 0, transparent 48%), radial-gradient(ellipse at 65% 98%, #d7236a 0, transparent 64%), linear-gradient(115deg,#3e1231 9%,#a22666 82%)',
  grove: 'radial-gradient(ellipse at 83% 12%, #a8da47 0, transparent 45%), radial-gradient(ellipse at 70% 95%, #008775 0, transparent 63%), linear-gradient(120deg,#0a2c28 8%,#144938 80%)',
  paper: 'none',
  aurora: 'radial-gradient(ellipse at 86% 8%, #ddd4ff 0%, transparent 60%), radial-gradient(ellipse at 14% 0%, #f8ddd4 0%, transparent 58%)',
  solstice: 'radial-gradient(ellipse at 90% 5%, #efc7a3 0%, transparent 65%), radial-gradient(ellipse at 10% 30%, #f9e9b9 0%, transparent 55%)',
  tide: 'radial-gradient(ellipse at 90% 0%, #bbdfe2 0%, transparent 62%), radial-gradient(ellipse at 20% 30%, #d3e2b5 0%, transparent 56%)',
  ink: 'radial-gradient(ellipse at 90% 0%, #4c3964 0%, transparent 65%), radial-gradient(ellipse at 15% 35%, #233e49 0%, transparent 64%)',
}
export const patterns = ['plain', 'dots', 'grid', 'lined', 'linen'] as const
export const fonts = {
  serif: "'Instrument Serif', Georgia, serif",
  sans: "'DM Sans', Arial, sans-serif",
  mono: "'DM Mono', monospace",
  handwritten: "Caveat, cursive",
}

export function workspaceTheme(prefs: Preferences) {
  const mood = gradients[prefs.gradient ?? 'aurora']
  const vivid: Partial<Record<keyof typeof gradients,keyof typeof gradients>> = { aurora:'violet', solstice:'ember', tide:'grove', ink:'cobalt' }
  const feature = gradients[vivid[prefs.gradient ?? 'aurora'] ?? prefs.gradient ?? 'violet']
  const depth = mood === 'none' ? 'none' : `linear-gradient(180deg, color-mix(in srgb, ${prefs.background} 72%, transparent), ${prefs.background}), ${mood}`
  return {
    '--accent-ink': accentInk(prefs.accent), '--paper': prefs.background, '--ink': prefs.ink, '--lime': prefs.accent, '--display': fonts[prefs.font],
    '--workspace-glow': depth, '--feature-glow': feature, '--muted': 'color-mix(in srgb, var(--ink) 76%, var(--paper))',
    '--line': 'color-mix(in srgb, var(--ink) 22%, var(--paper))',
    ...(prefs.bodyStyle === 'monospace' ? { fontFamily: fonts.mono } : {}),
  } as CSSProperties
}


function accentInk(color: string) {
  const channels = /^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).match(/../g) ?? [] : []
  if (channels.length !== 3) return '#22251e'
  const linear = channels.map(channel => {
    const value = Number.parseInt(channel,16) / 255
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  })
  const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722
  return luminance < .18 ? '#fff' : '#171715'
}
