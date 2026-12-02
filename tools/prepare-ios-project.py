"""Patch a generated Creator 2.4.3 iOS project, stopping on unknown templates."""
from pathlib import Path
import argparse, json, plistlib, re, shutil, subprocess
from ios_tools import output_path, patch_orientation, patch_chat_layout

ROOT = Path(__file__).resolve().parents[1]


def native_subgames():
    source = (ROOT / 'assets/_script/Config.js').read_text(encoding='utf-8-sig')
    games = [name for name, body in re.findall(r'^      (\w+): \{(.*?)^      \}', source, re.M | re.S) if 'inType: i.down' in body]
    return [name for name in games if (ROOT / 'assets' / f'{name}.meta').is_file() and json.loads((ROOT / 'assets' / f'{name}.meta').read_text(encoding='utf-8-sig')).get('isBundle')]


def strip_subgame_bundles(export):
    assets_dir = export / 'assets'
    if not assets_dir.is_dir():
        return []
    games = set(native_subgames())
    if not games:
        return []
    bundles = {}
    for folder in assets_dir.iterdir():
        if not folder.is_dir():
            continue
        configs = [p for p in folder.glob('config.*.json') if '.light.' not in p.name]
        if not configs and (folder / 'config.json').is_file():
            configs = [folder / 'config.json']
        bundles[folder.name] = json.loads(configs[0].read_text(encoding='utf-8-sig')) if configs else {}
    roots = {'internal', 'main', 'resources'}
    for g in games:
        for dep in bundles.get(g, {}).get('deps', []):
            if dep not in games:
                roots.add(dep)
    kept = set(roots)
    pending = list(roots)
    while pending:
        cur = pending.pop()
        for dep in bundles.get(cur, {}).get('deps', []):
            if dep not in kept:
                kept.add(dep)
                pending.append(dep)
    if kept & games:
        raise ValueError('Hall/shared dependency closure unexpectedly requires a subgame bundle: ' + ', '.join(sorted(kept & games)))
    stripped = []
    saved_bytes = 0
    for name in sorted(games):
        target = assets_dir / name
        if target.is_dir():
            saved_bytes += sum(f.stat().st_size for f in target.rglob('*') if f.is_file())
            shutil.rmtree(target)
            stripped.append(name)
    if stripped:
        print(f'Slim iOS bundle: stripped {len(stripped)} subgames ({saved_bytes / 1048576:.1f} MB) for on-demand hot-update; retained: {", ".join(sorted(p.name for p in assets_dir.iterdir() if p.is_dir()))}')
    return stripped


def prepare(export, full_bundle=False):
    export = output_path(ROOT, export)
    native = export / 'frameworks/runtime-src/proj.ios_mac'
    projects = list(native.glob('*.xcodeproj'))
    if len(projects) != 1 or not (export / 'main.js').is_file():
        raise ValueError('Expected one Creator 2.4.3 iOS Xcode project and native main.js')
    if not full_bundle:
        strip_subgame_bundles(export)
    controller = native / 'ios/RootViewController.mm'
    controller.write_text(patch_chat_layout(patch_orientation(controller.read_text('utf-8'))), encoding='utf-8')
    shutil.copytree(ROOT / 'ios/native', native / 'ios/KG', dirs_exist_ok=True)
    # RootViewController imports a header from the sibling KG directory through target search paths.
    info = native / 'ios/Info.plist'
    data = plistlib.loads(info.read_bytes())
    data.update(CFBundleIdentifier='$(PRODUCT_BUNDLE_IDENTIFIER)', CFBundleDisplayName='KG横版',
                CFBundleShortVersionString='0.1.0', CFBundleVersion='173',
                UIViewControllerBasedStatusBarAppearance=True,
                NSPhotoLibraryAddUsageDescription='保存游戏分享图片到相册',
                NSMicrophoneUsageDescription='在客服中发送语音消息',
                NSPhotoLibraryUsageDescription='在客服中选择要发送的图片',
                NSCameraUsageDescription='在客服中拍摄并发送图片',
                UISupportedInterfaceOrientations=['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight', 'UIInterfaceOrientationPortrait'])
    # Existing games use multiple HTTP/WS hosts. Keep test-baseline transport compatibility.
    # This broad exception is documented and must be revisited before public release.
    data['NSAppTransportSecurity'] = {'NSAllowsArbitraryLoads': True}
    info.write_bytes(plistlib.dumps(data, sort_keys=False))
    shutil.copytree(ROOT / 'ios/Assets.xcassets', native / 'ios/KGAssets.xcassets', dirs_exist_ok=True)
    subprocess.run(['ruby', str(ROOT / 'tools/configure-project.rb'), str(projects[0]), 'player'], check=True)
    return projects[0]

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--export-root', required=True)
    p.add_argument('--full-bundle', action='store_true', help='Keep all 16 subgame bundles inside the IPA instead of stripping for hot-update')
    args = p.parse_args()
    print(prepare(args.export_root, full_bundle=args.full_bundle))
