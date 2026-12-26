// The words of Play. Each is a draft.
export const P = {
  play: 'Play', watch: 'Watch', output: 'Output', outputOff: 'Close output', sound: 'Sound', beat: 'Beat', mic: 'Mic', file: 'File', tap: 'Tap', full: 'Full', tempo: (n: number) => `Tempo ${n}. Tap in time`, bank: 'Themes, eight scenes each', themes: (n: string) => `${n}. Other themes`, keys: 'Show the keys', more: 'Tempo, sound, output, Watch', scenes: 'Scenes', effects: 'Effects, while you hold them',
  glitch: 'Glitch', zoom: 'Zoom', invert: 'Invert', freeze: 'Freeze', hold: 'Hold', on: (n: string) => `${n}, on`, waits: (n: string) => `${n}, waits for the bar`,
  picture: 'The picture. Put a finger on it and move. Two fingers turn it and bring it nearer', noWindow: 'This page may not open a second window', outputOn: 'The picture is in the other window. Put it on the big screen and tap it', none: 'This browser cannot draw the film: it has no WebGL 2',
} as const;
