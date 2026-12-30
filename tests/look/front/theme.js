// It asks the page for something when it is made, so it is a function: the worker has no page.
export default () => {
  const wide = matchMedia('(min-width: 900px)');
  return {
    key: 'look.v1', from: 'vdo.v1', layout: 'rows', mode: 'system', still: true, words: { stop: 'Pause', full: 'See' }, slots: { 'bar-start': '<a href="/create/" aria-label="Back">&lt;</a>' },
    face: (key, word, on) => ['main', 'pads-main', 'glitch'].includes(key) ? `<i class="sign" data-of="${key}${on ? '-on' : ''}"></i><span>${word}</span>` : null,
    groups: [{ name: 'Scene', controls: ['theme', 'scene'], lead: true }, { name: 'Film', controls: ['speed', 'evolve', 'pool', 'walk'] }, { name: 'Form', controls: ['density', 'size', 'trail', 'format'] }, { name: 'Colour', controls: ['palette', 'ground', 'inks', 'wander', 'drift'] }, { name: 'Effects', controls: ['effect', 'strength'], lead: true }, { name: 'Sound', controls: ['source', 'file', 'react', 'bass', 'middle', 'high', 'hold', 'kick'] }],
    start(shell) { shell.root.dataset.home = wide.matches ? 'wide' : 'narrow'; }, drawn(root) { root.dataset.drawn = String(+(root.dataset.drawn ?? 0) + 1); },
  };
};
