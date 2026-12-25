"""tools/fonts.py <folder>: packs the fonts of rstr for the suite, so that it draws with no network.

<folder> is what the own tool of rstr writes, in a plain clone of it at the commit of apps/lock.json:
  python3 tools/fetch_fonts.py --from npm --out <folder>          (needs: pip install fonttools brotli)

It writes  public/packs/rstr.bin       the core fonts, and each Latin face that a pairing draws with
           public/packs/rstr-more.bin  the other weights that a title can take
           public/licences/rstr-fonts.txt
A pack: 4 bytes (the length of the list, low byte first), the list [[path, size], ...] as JSON, then the files one after the other.
The Japanese faces (21 MB) are not in a pack.
"""
import json, os, struct, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROLES = ['display', 'text', 'label', 'serif', 'mono', 'pixel', 'heavy', 'labels', 'narrow', 'wide', 'plain', 'plainBold']


def pack(name, files):
    head = json.dumps([[p, len(b)] for p, b in files], separators=(',', ':')).encode()
    with open(os.path.join(ROOT, 'public', 'packs', name), 'wb') as f:
        f.write(struct.pack('<I', len(head)) + head + b''.join(b for _, b in files))
    print(name, len(files), 'files', sum(len(b) for _, b in files), 'bytes')


def main(src):
    read = lambda *p: open(os.path.join(*p), 'rb').read()
    core, pub = [], os.path.join(ROOT, 'apps', 'rstr', 'public', 'fonts')
    for f in sorted(os.listdir(pub)):
        core.append(('fonts/' + f, read(pub, f)))
    drawn = set()
    for pairs in json.loads(read(ROOT, 'apps', 'rstr', 'src', 'data', 'pairings.json'))['pairings'].values():
        for p in pairs:
            drawn |= {(p[r]['family'], p[r]['weight'], bool(p[r].get('italic'))) for r in ROLES if p.get(r)}
    first, more = [], []
    for f in json.loads(read(src, 'manifest.json'))['faces']:
        if not f.get('jp') and 'latin-ext' not in f['file']:
            (first if (f['family'], f['weight'], bool(f.get('italic'))) in drawn else more).append(f)
    listed = lambda faces: json.dumps({'faces': faces}, separators=(',', ':')).encode()
    of = lambda faces: [('fonts/gf/' + f['file'], read(src, f['file'])) for f in faces]
    # all.json: the list with the faces of the second pack; the one-file build has only the first
    pack('rstr.bin', core + [('fonts/gf/manifest.json', listed(first)), ('fonts/gf/all.json', listed(first + more))] + of(first))
    pack('rstr-more.bin', of(more))
    with open(os.path.join(ROOT, 'public', 'licences', 'rstr-fonts.txt'), 'wb') as f:
        f.write(read(src, 'LICENSES.txt'))


main(sys.argv[1])
