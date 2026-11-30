"""Install a user-supplied, SHA256-verified Creator macOS ZIP or DMG."""
from pathlib import Path
import hashlib, os, shutil, subprocess, tempfile, urllib.request, zipfile

def main():
    url, expected = os.getenv('CREATOR_INSTALLER_URL'), os.getenv('CREATOR_INSTALLER_SHA256')
    if not url or not expected or not url.startswith('https://') or len(expected) != 64:
        raise SystemExit('Set CREATOR_INSTALLER_URL (HTTPS) and CREATOR_INSTALLER_SHA256 in kg_ios_build. No installer URL is bundled.')
    target = Path.home() / 'kg-creator'
    if target.exists():
        raise SystemExit('Creator destination already exists; use a fresh build runner')
    target.mkdir()
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        installer = work / 'creator.download'
        # Do not print signed/private download URLs.
        try:
            subprocess.run(
                ['curl', '-fL', '--silent', '--show-error', '--retry', '5', '--retry-delay', '5',
                 '--connect-timeout', '30', '-C', '-', '-o', str(installer), url],
                check=True,
            )
        except Exception:
            raise SystemExit('Creator installer download failed; check the encrypted installer URL')
        digest_state = hashlib.sha256()
        with installer.open('rb') as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                digest_state.update(chunk)
        digest = digest_state.hexdigest()
        if digest.lower() != expected.lower():
            raise SystemExit(f'Creator installer SHA256 mismatch (size={installer.stat().st_size}, got={digest})')
        if zipfile.is_zipfile(installer):
            subprocess.run(['ditto', '-x', '-k', str(installer), str(work / 'unpacked')], check=True)
            apps = list((work / 'unpacked').rglob('CocosCreator.app'))
            if len(apps) != 1: raise SystemExit('ZIP must contain exactly one CocosCreator.app')
            subprocess.run(['ditto', str(apps[0]), str(target / 'CocosCreator.app')], check=True)
        else:
            mount = work / 'mount'
            subprocess.run(['hdiutil', 'attach', str(installer), '-mountpoint', str(mount), '-nobrowse', '-readonly'], check=True)
            try:
                apps = list(mount.glob('*.app'))
                if len(apps) != 1: raise SystemExit('DMG must contain exactly one Creator app')
                subprocess.run(['ditto', str(apps[0]), str(target / 'CocosCreator.app')], check=True)
            finally:
                subprocess.run(['hdiutil', 'detach', str(mount)], check=True)
    exe = target / 'CocosCreator.app/Contents/MacOS/CocosCreator'
    if not exe.is_file(): raise SystemExit('Missing Creator executable; installer layout differs')
    print('Creator installed; build-ios.py will enforce the required version.')
if __name__ == '__main__': main()
