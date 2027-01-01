#!/usr/bin/env python3
"""Package only the explicit distributable tree; exclude caches and user saves."""
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
ROOT_FILES = ['index.html', 'styles.css', 'package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md', 'CREDITS.md',
              'LICENSE', 'ASSET-MANIFEST.json', 'PERIOD-AUDIT.md', 'build.sh', 'build.ps1', '.gitignore',
              'vendor/fflate.js', 'vendor/three.module.js', 'vendor/three.core.js']
ALLOWED = {'.js', '.mjs', '.py', '.json', '.md', '.txt', '.css', '.rmod', '.rpanel', '.yml', '.patch'}
ASSET_ALLOWED = ALLOWED | {'.png', '.webp', '.jpg', '.dae', '.dds', '.ogg', '.xml', '.bin', '.glb', '.mp3', '.gltf', '.woff2'}


def source_files():
    files = [ROOT / name for name in ROOT_FILES]
    for directory in ['src', 'tests', 'tools', 'docs', 'content', '.github']:
        files.extend(p for p in (ROOT / directory).rglob('*')
                     if p.is_file() and not p.is_symlink()
                     and (p.suffix in ALLOWED or directory == 'tests' and p.suffix == '.html')
                     and '__pycache__' not in p.parts)
    files.extend(p for p in (ROOT / 'rust').rglob('*')
                 if p.is_file() and 'target' not in p.relative_to(ROOT / 'rust').parts
                 and (p.suffix in {'.rs', '.toml', '.json', '.md'} or p.name == 'Cargo.lock'))
    for directory in ['assets/0ad', 'assets/audio-0ad', 'assets/field-sounds', 'assets/situations', 'assets/geography', 'assets/street', 'assets/city', 'assets/plates', 'assets/fonts', 'assets/app', 'assets/stage-music']:
        files.extend(p for p in (ROOT / directory).rglob('*')
                     if p.is_file() and not p.is_symlink() and p.suffix in ASSET_ALLOWED)
    return sorted(set(files))


def package():
    DIST.mkdir(exist_ok=True)
    # Keep hosted files with this run's archives, including isolated test builds.
    web = DIST / 'web'
    game = DIST / 'Ager Romanus.html'
    sounds = DIST / 'Ager Romanus sounds.js'
    server = DIST / 'Ager-Romanus-server.mjs'
    if not all(p.is_file() for p in (game, sounds, server)):
        raise RuntimeError('Run npm run build first')
    files = source_files()
    target = DIST / 'Ager-Romanus-source.zip'
    with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(set(files)):
            archive.write(path, 'Ager-Romanus/' + path.relative_to(ROOT).as_posix())
        archive.write(game, 'Ager-Romanus/Ager Romanus.html')
        archive.write(sounds, 'Ager-Romanus/Ager Romanus sounds.js')
        archive.write(server, 'Ager-Romanus/Ager-Romanus-server.mjs')
    with zipfile.ZipFile(target) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError('Archive integrity failure: ' + bad)
        members = archive.namelist()
        if any('node_modules/' in n or 'userdata/' in n or n.endswith(('.rsave', '.rregion')) for n in members):
            raise RuntimeError('Non-distributable private/cache material in release')
    server_archive = DIST / 'Ager-Romanus-server.zip'
    operator_files = operator_sources(game, sounds, server)
    with zipfile.ZipFile(server_archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, path in sorted(operator_files.items()):
            archive.write(path, 'Ager-Romanus-server/' + name)
    with zipfile.ZipFile(server_archive) as archive:
        if archive.testzip():
            raise RuntimeError('Operator archive integrity failure')
    # For a static host or a games portal: a small page, its script, and the media it fetches, beside credits and licence texts.
    subprocess.run(['node', 'tools/hosted.mjs', str(web)], cwd=ROOT, check=True)
    web_archive = DIST / 'Ager-Romanus-web.zip'
    with zipfile.ZipFile(web_archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(p for p in web.rglob('*') if p.is_file()):
            archive.write(path, path.relative_to(web).as_posix())
        for name in ['CREDITS.md', 'LICENSE']:
            archive.write(ROOT / name, name)
        for path in sorted((ROOT / 'docs/licenses').iterdir()):
            archive.write(path, 'licenses/' + path.name)
        archive.write(ROOT / 'assets/audio-0ad/LICENSE.txt', 'licenses/0ad-audio-original-LICENSE.txt')
    with zipfile.ZipFile(web_archive) as archive:
        if archive.testzip():
            raise RuntimeError('Web archive integrity failure')
    outputs = [game, sounds, server, target, server_archive, web_archive]
    checksums = ''.join(hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.name + '\n' for p in outputs)
    (DIST / 'SHA256SUMS.txt').write_text(checksums)
    print(json.dumps({'archive_members': len(members), 'files': [
        {'path': str(p), 'bytes': p.stat().st_size,
         'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in outputs]}, indent=2))


def operator_sources(game, sounds, server):
    files = {
        'server.mjs': server, 'client/index.html': game, 'client/Ager Romanus sounds.js': sounds,
        'serve-client.mjs': ROOT / 'tools/serve.mjs',
        'README.md': ROOT / 'docs/SERVER-PACKAGE.md',
        'NETWORK.md': ROOT / 'docs/NETWORK.md',
        'LICENSE': ROOT / 'LICENSE',
        'CREDITS.md': ROOT / 'CREDITS.md',
        'fflate-LICENSE.txt': ROOT / 'docs/licenses/fflate.txt',
        'three-LICENSE.txt': ROOT / 'docs/licenses/three.txt',
        'geography-LICENSE.txt': ROOT / 'docs/licenses/geography.txt',
        'regional-geography-LICENSE.txt': ROOT / 'docs/licenses/regional-geography.txt',
        'eb-garamond-LICENSE.txt': ROOT / 'docs/licenses/eb-garamond.txt',
        'cabin-LICENSE.txt': ROOT / 'docs/licenses/cabin.txt',
        '0ad-audio-LICENSE.txt': ROOT / 'docs/licenses/0ad-audio.txt',
        '0ad-art-LICENSE.txt': ROOT / 'docs/licenses/0ad-art.txt',
        '0ad-audio-original-LICENSE.txt': ROOT / 'assets/audio-0ad/LICENSE.txt',
        '0ad-audio-intake.json': ROOT / 'assets/audio-0ad/intake.json',
        'ASSET-MANIFEST.json': ROOT / 'ASSET-MANIFEST.json',
        'data/offline-geometry.js': ROOT / 'content/geography/offline-geometry.js',
        'data/places.js': ROOT / 'content/geography/places.js',
        'data/regional-terrain.js': ROOT / 'content/geography/regional-terrain.js',
        'data/regional-road-candidates.js': ROOT / 'content/geography/regional-road-candidates.js',
        'mods/clayworks.rmod': ROOT / 'content/examples/clayworks.rmod',
        'mods/efficient-clayworks.rmod': ROOT / 'content/examples/efficient-clayworks.rmod'
    }
    for path in source_files():
        relative = path.relative_to(ROOT).as_posix()
        if relative.startswith(('assets/0ad/', 'assets/audio-0ad/', 'assets/field-sounds/', 'assets/geography/')):
            files[relative] = path
    return files


if __name__ == '__main__':
    package()
