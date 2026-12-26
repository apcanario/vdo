// Save and Share in the Android app, with a stand-in for the app that is as strict as OutPlugin.java.
import { expect, test } from 'vitest';
import { native, PIECE } from './native.ts';

const app = (old = false) => {
  const there = new Map<string, number[]>([['the export before.mp4', [1]]]), calls: string[] = [], whole = (o: { files: { name: string; type: string; bytes: number }[] }) => o.files.forEach(f => { if (there.get(f.name)?.length !== f.bytes) throw new Error(`${f.name} is not whole`); });
  const does: Record<string, (o: any) => unknown> = {
    begin: () => there.clear(),
    write: o => { const f = there.get(o.name) ?? []; if (f.length !== o.offset) throw new Error('not the next piece'); there.set(o.name, [...f, ...Uint8Array.from(atob(o.data), c => c.charCodeAt(0))]); },
    save: o => { whole(o); return { saved: !old }; }, share: o => whole(o),
  };
  return { there, calls, Capacitor: { PluginHeaders: [{ name: 'Out' }], nativePromise: async (plugin: string, method: string, o: object) => { expect(plugin).toBe('Out'); calls.push(method); return does[method](o); } } };
};
const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => i * 7 % 256), film = (n: number, name = 'a.mp4') => new File([bytes(n)], name, { type: 'video/mp4' });

test('a browser has no app, and an app without the plugin is none', () => { expect(native({})).toBeNull(); expect(native({ Capacitor: { nativePromise: async () => {} } })).toBeNull(); expect(native({ Capacitor: { PluginHeaders: [{ name: 'Out' }] } })).toBeNull(); });
test('a piece has whole groups of three bytes', () => expect(PIECE % 3).toBe(0));
test('each byte arrives, in pieces, and only the files of this export are in its folder', async () => {
  for (const n of [0, 1, 6, 7, 20]) { const a = app(); expect(await native(a, 6)!.save([film(n), film(5, 'b.png')])).toBe(true); expect([...a.there.keys()]).toEqual(['a.mp4', 'b.png']); expect(a.there.get('a.mp4')).toEqual([...bytes(n)]); expect(a.calls.filter(c => c === 'write').length).toBe(Math.max(1, Math.ceil(n / 6)) + 1); }
});
test('one piece can be large', async () => { const a = app(); await native(a)!.save([film(100000)]); expect(a.there.get('a.mp4')).toEqual([...bytes(100000)]); });
test('an Android that may not write into Downloads opens the share sheet', async () => { const a = app(true); expect(await native(a)!.save([film(9)])).toBe(false); expect(a.calls).toEqual(['begin', 'write', 'save', 'share']); });
test('Share opens the sheet and saves nothing', async () => { const a = app(); await native(a)!.share([film(9)]); expect(a.calls).toEqual(['begin', 'write', 'share']); });
test('what the app refuses is an error, not a film that is lost in silence', async () => { const a = app(); a.Capacitor.nativePromise = async () => { throw new Error('no room'); }; await expect(native(a)!.save([film(9)])).rejects.toThrow('no room'); });
