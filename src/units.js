export const db = f => f <= 0 ? -Infinity : f >= 0.5 ? 40 * f - 30 : f >= 0.25 ? 80 * f - 50 : f >= 0.0625 ? 160 * f - 70 : 480 * f - 90
export const fmtDb = f => f <= 0 ? '-∞ dB' : `${db(f).toFixed(1)} dB`
export const hz = v => 20 * 1000 ** v
export const fmtHz = v => hz(v) >= 1000 ? `${(hz(v) / 1000).toFixed(2)} kHz` : `${Math.round(hz(v))} Hz`
export const eqDb = v => v * 30 - 15
export const qVal = v => 0.3 * (10 / 0.3) ** v
export const gainDb = v => v * 72 - 12
export const lowCutHz = v => 20 * 20 ** v
export const fmtPan = v => v === 0.5 ? 'C' : `${v < 0.5 ? 'L' : 'R'}${Math.round(Math.abs(v - 0.5) * 200)}`
