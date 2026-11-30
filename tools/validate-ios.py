"""Offline source and packaging validation. Does not compile Objective-C or prove device parity."""
from pathlib import Path
import hashlib, json, plistlib, re, sys
from ios_tools import require_resource
ROOT = Path(__file__).resolve().parents[1]
def validate():
    baseline = json.loads((ROOT / 'docs/ios-source-baseline.json').read_text('utf-8'))
    errors = []
    for name, sha in baseline['files_sha256'].items():
        path = ROOT / name
        try:
            require_resource(path)
            raw = path.read_bytes()
            if name not in baseline['intentional_changes']:
                h_raw = hashlib.sha256(raw).hexdigest()
                h_crlf = hashlib.sha256(raw.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')).hexdigest()
                h_lf = hashlib.sha256(raw.replace(b'\r\n', b'\n')).hexdigest()
                if sha not in (h_raw, h_crlf, h_lf):
                    errors.append('Unexpected source drift: ' + name)
        except (OSError, ValueError) as error:
            errors.append(str(error))
    for path in (ROOT / 'ios').rglob('*.plist'):
        if 'generated' not in path.parts:
            try: plistlib.loads(path.read_bytes())
            except Exception: errors.append('Invalid plist: ' + str(path))
    icons = list((ROOT / 'ios/Assets.xcassets').glob('*.appiconset/Contents.json'))
    if not icons: errors.append('Missing iOS icons')
    for contents in icons:
        for item in json.loads(contents.read_text('utf-8'))['images']:
            try: require_resource(contents.parent / item['filename'])
            except (OSError, ValueError) as error: errors.append(str(error))
    if baseline['variant'] == 'landscape':
        native = (ROOT / 'ios/native/GameInterface.h').read_text('utf-8')
        for selector in ['copy:', 'deviceCode', 'getAgentUid', 'saveFileToPhoto:', 'openYXD:', 'stopYXD', 'openSupport:']:
            if selector not in native: errors.append('Missing bridge selector: ' + selector)
        if "'openSupport:'" not in (ROOT / 'assets/_script/Service.js').read_text('utf-8'):
            errors.append('Missing iOS support entry')
    else:
        constant = (ROOT / 'assets/_script/Constant.js').read_text('utf-8')
        if '__KG_IOS_AGENT__' not in constant or "window.location.origin + '/backend/'" not in constant:
            errors.append('Missing same-origin agent configuration')
    if errors:
        raise ValueError('\n'.join(errors))
    print('Offline source checks passed:', len(baseline['files_sha256']), 'baseline files. Xcode/device tests NOT RUN.')
if __name__ == '__main__':
    try: validate()
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
