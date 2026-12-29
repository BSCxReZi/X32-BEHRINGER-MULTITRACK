// [kunci, label, min, max, default, satuan]
export const GATE = [['range', 'Range', 3, 80, 60, 'dB'], ['gAtt', 'Attack', 0.5, 100, 2, 'ms'], ['hold', 'Hold', 1, 1000, 50, 'ms'], ['gRel', 'Release', 10, 2000, 150, 'ms']]
export const COMP = [['ratio', 'Ratio', 1.1, 20, 4, ':1'], ['attack', 'Attack', 0.5, 120, 8, 'ms'], ['release', 'Release', 10, 2000, 150, 'ms'], ['makeup', 'Gain', 0, 24, 0, 'dB'], ['knee', 'Knee', 0, 12, 0, 'dB'], ['mix', 'Mix', 0, 100, 100, '%']]
export const val = (c, [k, , , , def]) => c[k] ?? def
