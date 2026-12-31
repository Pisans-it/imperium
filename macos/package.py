"""Build the Mac companion from a reviewed Windows release ZIP."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import sys

here = Path(__file__).parent
out = Path(sys.argv[2])
with ZipFile(sys.argv[1]) as source, ZipFile(out, 'w') as archive:
    def add(name, text):
        info = ZipInfo('Alatin-macOS/' + name)
        info.create_system = 3
        info.external_attr = (0o100755 if name.endswith(('.command', '.sh')) else 0o100644) << 16
        archive.writestr(info, text.replace('\r\n', '\n').encode(), ZIP_DEFLATED)

    for manifest in ('package.json', 'package-lock.json'):
        source.getinfo('Alatin-Windows/dipendenze/' + manifest)
    for entry in source.namelist():
        name = entry.removeprefix('Alatin-Windows/')
        if not name.endswith(('.mjs','.js','.css','.html','.svg','.md','.json')):
            continue
        if '..' in name or '\\' in name or name.startswith('/') or name == entry:
            raise ValueError(name)
        add(name, source.read(entry).decode('utf-8-sig'))
    for name in ['README.txt', 'imperium.sh']:
        add(name, (here / name).read_text(encoding='utf-8'))
    commands = {'00-Verifica':'check','01-Installa':'install','Apri-Alatin':'panel',
                'Avvia-Remoto':'remote','Avvia-Tre-Profili':'three'}
    for n in range(1,4):
        commands[f'imperium/Profilo-{n}'] = f'slot {n}'
    for name, args in commands.items():
        prefix = '..' if '/' in name else '.'
        add(name+'.command', '#!/bin/bash\ncd "$(dirname "$0")" || exit 1\n'
            + f'exec /bin/bash {prefix}/imperium.sh {args}\n')
with ZipFile(out) as archive:
    assert archive.testzip() is None
    print(out, len(archive.namelist()))
