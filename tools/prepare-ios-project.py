"""Patch a generated Creator 2.4.3 iOS project, stopping on unknown templates."""
from pathlib import Path
import argparse, json, plistlib, shutil, subprocess
from ios_tools import output_path, patch_orientation

ROOT = Path(__file__).resolve().parents[1]

def prepare(export):
    export = output_path(ROOT, export)
    native = export / 'frameworks/runtime-src/proj.ios_mac'
    projects = list(native.glob('*.xcodeproj'))
    if len(projects) != 1 or not (export / 'main.js').is_file():
        raise ValueError('Expected one Creator 2.4.3 iOS Xcode project and native main.js')
    controller = native / 'ios/RootViewController.mm'
    controller.write_text(patch_orientation(controller.read_text('utf-8')), encoding='utf-8')
    shutil.copytree(ROOT / 'ios/native', native / 'ios/KG', dirs_exist_ok=True)
    # RootViewController imports a header from the sibling KG directory through target search paths.
    info = native / 'ios/Info.plist'
    data = plistlib.loads(info.read_bytes())
    data.update(CFBundleIdentifier='$(PRODUCT_BUNDLE_IDENTIFIER)', CFBundleDisplayName='KG横版',
                CFBundleShortVersionString='0.0.3', CFBundleVersion='300',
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
    args = p.parse_args()
    print(prepare(args.export_root))
