// The private folder of the page (OPFS): a long film is written there in parts as it is made, so the memory never holds the whole of it. The
// file that comes out of it is a Blob like any other, and its bytes stay on the disk. All pages of one address share the folder: each page
// holds a lock for each file that it needs, and a file without one is from a page that is gone.
const FOLDER = 'vdo-films';
/** Bytes that may wait for the disk. Above this the film waits. */ const MOST = 4e6;
/** So long a file stays at least after it is done, ms: the wrapper may still be saving it. */ export const STAY = 60000;
export const NO_ROOM = 'There is no room for this film here. No file was made', NO_DISK = 'The film could not be written here. No file was made';

export interface Disk {
  /** Bytes that wait for the disk. */ readonly held: number;
  write(at: number, data: Uint8Array): void;
  /** Resolves when little waits. Throws in words when something could not be written. */ room(): Promise<void>;
  /** All is written: the file. */ close(): Promise<File>;
  /** Nothing of it stays. */ drop(): Promise<void>;
}
const folder = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
/** Holds a lock until the answer is called, or the page is gone. */
const hold = (name: string) => new Promise<() => void>((ok, no) => { navigator.locks.request(name, () => new Promise<void>(free => ok(free))).catch(no); });
/** In words, for a person. */
const words = (e: unknown) => new Error((e as Error)?.name === 'QuotaExceededError' ? NO_ROOM : NO_DISK);

export async function open(): Promise<Disk> {
  const name = `vdo-film-${crypto.randomUUID()}`, free = await hold(name); let dir: FileSystemDirectoryHandle | undefined, file: FileSystemFileHandle, out: FileSystemWritableFileStream;
  try { dir = await folder(); file = await dir.getFileHandle(name, { create: true }); out = await file.createWritable(); } catch (e) { await dir?.removeEntry(name).catch(() => {}); free(); throw words(e); }
  let held = 0, bad: Error | null = null, last: Promise<void> = Promise.resolve(), wake = () => {}, shut = false;
  return {
    get held() { return held; },
    write(at, data) { held += data.length; last = last.then(async () => { if (!bad) await out.write({ type: 'write', position: at, data: data as Uint8Array<ArrayBuffer> }); }).catch(e => { bad ??= words(e); }).then(() => { held -= data.length; wake(); }); },
    async room() { while (held > MOST && !bad) await new Promise<void>(r => { wake = r; }); if (bad) throw bad; },
    async close() { await last; if (bad) throw bad; try { shut = true; await out.close(); return await file.getFile(); } catch (e) { throw words(e); } },
    async drop() { await last; try { if (!shut) await out.abort(); } catch { /* it is closed */ } try { await dir!.removeEntry(name); } catch { /* the next start takes it away */ } free(); },
  };
}

/** The last film, which a person may still be saving. */ let done: { disk: Disk; size: number; at: number }[] = [];
/** This one is finished: it stays until the next one begins. */ export const keep = (disk: Disk, size: number) => { done.push({ disk, size, at: Date.now() }); };
/** Takes away the older films of this page: only when the next one begins. */
async function clear(): Promise<void> { const old = done.filter(d => Date.now() - d.at > STAY); done = done.filter(d => !old.includes(d)); for (const d of old) await d.disk.drop(); }
/** Takes away what pages that are gone have left. */
async function sweep(): Promise<void> {
  const dir = await folder(), names: string[] = []; for await (const n of dir.keys()) names.push(n); // Chrome writes into a second file beside it, with an end behind the name
  const live = ((await navigator.locks.query()).held ?? []).map(l => l.name!); for (const n of names) if (!live.some(l => n.startsWith(l))) await dir.removeEntry(n).catch(() => {});
}
/** Bytes that a film can have here: 0 where the page has no such folder, or may not write in it. It is tried, not guessed: some browsers have the folder and refuse the file. `begins`: the next film begins now, so older ones go; else they stay, and their room counts as free. */
export async function free(begins = false): Promise<number> {
  try {
    if (begins) await clear(); await sweep(); const d = await open(); try { d.write(0, new Uint8Array([1])); if ((await d.close()).size !== 1) return 0; } finally { await d.drop(); }
    const e = await navigator.storage.estimate(); return Math.max(0, (e.quota ?? 0) - (e.usage ?? 0) + (begins ? 0 : done.reduce((n, d) => n + d.size, 0)));
  } catch { return 0; }
}
