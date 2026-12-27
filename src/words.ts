// The words of the wrapper. Each is a draft: docs/words.md lists them, made by `node tools/words.mjs`. The words of an app stand in its mirror.
/** The name on the page. It stands here, and in index.html by `node tools/words.mjs name`. */
export const NAME = 'vdo';
/** The name under the icon after installing, in small letters; ks is Kuro Suite. It stands on no screen of the app. In public/manifest.webmanifest by the same command, and by hand in capacitor.config.json and strings.xml of `android/`: installed.test.ts. */
export const INSTALLED = 'ks vdo';
/** The privacy page, public/privacy.html as it is published. The whole address: the app for Android and dist/vdo.html have no such page of their own to go to. */
export const PRIVACY = 'https://apcanario.github.io/vdo/privacy.html';
export const W = {
  simple: 'Simple', advanced: 'Advanced', mode: 'Simple or Advanced', sections: 'Sections', tabs: 'Groups', words: 'What the strip sets', views: 'View',
  export: 'Export', undo: 'Undo', keep: 'Keep', lock: 'Lock', locked: 'Locked', play: 'Play', stop: 'Stop', stopped: (n: string) => `${n} has stopped`, back: 'Back', close: 'Close', done: 'Done', auto: 'Auto', full: 'Full', whole: 'The whole screen', controls: 'Show the controls',
  app: 'App', open: (n: string) => `Open ${n}`, here: 'Stay here', later: 'Later', sendTo: 'Send to', file: 'File', share: 'Share', save: 'Save', saveAll: (n: number) => `Save ${n} files`, openIn: (n: string) => `Use in ${n}`, making: 'Making', cancel: 'Cancel', toGo: (n: number, s: number) => `Making ${n} %, ${s} s to go`, toGoLong: (n: number, m: number) => `Making ${n} %, ${m} min to go`, on: 'On', off: 'Off',
  kept: 'Kept', already: 'It is kept already', opened: 'Kept one opened. Undo goes back', gone: 'Deleted. Undo brings it back', remove: 'Delete this one', nothingKept: 'Nothing is kept yet', keptFull: 'Kept is full: delete one first',
  noUndo: 'Nothing to undo', copied: 'Copied', noCopy: 'The phone did not copy it', wrong: 'That did not work', noPicture: 'The picture did not come', saved: (n: string) => `Saved: ${n}`, ready: 'Ready. Tap Share again', noShare: 'This browser does not share files. Use Save', hold: 'No file came? Hold the picture to save it',
  menu: 'Settings', apps: 'Apps', look: 'Mode', every: 'The page', dark: 'Dark', light: 'Light', hand: 'Strip on a tablet', right: 'Right', left: 'Left', only: (n: string) => `Only for ${n}`, fresh: 'Start again', freshDone: 'A new start. Undo goes back', privacy: 'Privacy policy',
  sets: (n: string) => `Lock: Shuffle keeps ${n}`, nothing: 'Nothing here for this one', notNow: (n: number) => `${n} more that this one does not use`, zoom: 'Pinch or tap twice to come nearer', alone: 'Tap the picture to come back', from: (what: string, app: string) => `${what} from ${app} is in use`,
};
