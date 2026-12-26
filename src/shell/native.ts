// Save and Share in the Android app. Its web view has no download and no share sheet, so the files go to the app, piece by piece
// (android/app/src/main/java/com/apcanario/vdo/OutPlugin.java). In a browser there is no app, and nothing here is used.

interface App { PluginHeaders?: { name: string }[]; nativePromise?(plugin: string, method: string, options: object): Promise<unknown> }
const NAME = 'Out';
/** Bytes of one piece: a multiple of 3, so the base64 of a piece has no end inside the file. */
export const PIECE = 384 * 1024;

export interface Native {
  /** Into Downloads. False: this Android does not allow it (before 10), and the share sheet is open in its place. */ save(files: File[]): Promise<boolean>;
  /** The share sheet is open. */ share(files: File[]): Promise<void>;
}

const base64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

/** The app round this page, or null in a browser. */
export function native(scope: object = globalThis, piece = PIECE): Native | null {
  const app = (scope as { Capacitor?: App }).Capacitor; if (!app?.nativePromise || !app.PluginHeaders?.some(p => p.name === NAME)) return null;
  const call = (method: string, options: object = {}) => app.nativePromise!(NAME, method, options);
  /** The files, in the folder of the app. What is there from the export before goes away. */
  const bring = async (files: File[]) => {
    await call('clear'); for (const f of files) for (let at = 0; at < f.size || at === 0; at += piece) await call('write', { name: f.name, offset: at, data: base64(new Uint8Array(await f.slice(at, at + piece).arrayBuffer())) });
    return { files: files.map(f => ({ name: f.name, type: f.type, bytes: f.size })) };
  };
  return {
    async save(files) { const l = await bring(files), r = await call('save', l) as { saved?: boolean } | null; if (r?.saved === true) return true; await call('share', l); return false; },
    async share(files) { await call('share', await bring(files)); },
  };
}
