"""Build on macOS. No signing credentials are kept in the repository."""
from pathlib import Path
import argparse, importlib.util, json, os, platform, shutil, subprocess, sys
from ios_tools import matches_version

ROOT = Path(__file__).resolve().parents[1]

def run(command, **kwargs):
    subprocess.run([str(v) for v in command], cwd=ROOT, check=True, **kwargs)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--creator-exe', default=os.getenv('COCOS_CREATOR_PATH'))
    p.add_argument('--configuration', choices=['Debug', 'Release'], default='Release')
    p.add_argument('--unsigned', action='store_true')
    p.add_argument('--skip-export', action='store_true')
    p.add_argument('--prepare-only', action='store_true')
    p.add_argument('--full-bundle', action='store_true', help='Keep all 16 subgames inside the IPA (default strips them for hot-update)')
    p.add_argument('--native-tests', action='store_true', help='Run native policy/network XCTest on an available iPhone simulator')
    args = p.parse_args()
    if platform.system() != 'Darwin':
        p.error('Native iOS builds require macOS/Xcode. Use validate-ios.py on Windows.')
    if not shutil.which('xcodebuild') or not shutil.which('ruby'):
        p.error('Install Xcode command-line tools and Ruby first')
    run([sys.executable, ROOT / 'tools/validate-ios.py'])
    agent = (ROOT / 'ios/Agent').exists()
    os.environ['KG_REPO_ROOT'] = str(ROOT)
    expected = '2.4.7' if agent else '2.4.3'
    if not args.skip_export:
        if not args.creator_exe or not Path(args.creator_exe).is_file():
            p.error('Set COCOS_CREATOR_PATH to the installed Creator executable')
        result = subprocess.run([args.creator_exe, '--version'], capture_output=True, text=True)
        if not matches_version(result.stdout + result.stderr, expected):
            p.error('Expected Creator ' + expected + '; version probe failed')
        options = 'platform=web-mobile;debug=true;' if agent else 'platform=ios;debug=false;template=link;encryptJs=false;zipCompressJs=false;autoCompile=false;packageName=com.kg.landscape.ios;'
        options += 'buildPath=' + (ROOT / 'build').as_posix() + ';'
        run([args.creator_exe, '--force', '--path', ROOT, '--build', options])
    if agent:
        run([sys.executable, ROOT / 'tools/prepare-ios-agent.py'])
        project = ROOT / 'ios/generated/KGAgent.xcodeproj'
        project.parent.mkdir(parents=True, exist_ok=True)
        if project.exists():
            shutil.rmtree(project)
        run(['bundle', 'exec', 'ruby', ROOT / 'tools/configure-project.rb', project, 'agent'])
    else:
        prepare_cmd = ['bundle', 'exec', sys.executable, ROOT / 'tools/prepare-ios-project.py', '--export-root', ROOT / 'build/jsb-link']
        if args.full_bundle:
            prepare_cmd.append('--full-bundle')
        run(prepare_cmd)
        projects = list((ROOT / 'build/jsb-link/frameworks/runtime-src/proj.ios_mac').glob('*.xcodeproj'))
        if len(projects) != 1:
            p.error('Expected one generated iOS project')
        project = projects[0]
    listing = subprocess.check_output(['xcodebuild', '-list', '-json', '-project', str(project)], text=True)
    schemes = json.loads(listing)['project']['schemes']
    scheme = 'KGAgent' if agent else next((s for s in schemes if s.endswith('-mobile')), None)
    if not scheme and len(schemes) == 1:
        scheme = schemes[0]
    if not scheme:
        p.error('Cannot select iOS scheme: ' + ', '.join(schemes))
    if args.prepare_only:
        print('Prepared project:', project)
        return
    if args.native_tests:
        devices = json.loads(subprocess.check_output(['xcrun', 'simctl', 'list', 'devices', 'available', '-j'], text=True))['devices']
        available = [d for group in devices.values() for d in group if d.get('isAvailable') and d['name'].startswith('iPhone')]
        if not available:
            p.error('No available iPhone simulator for native XCTest')
        test_scheme = 'KGAgentNativeTests' if agent else 'KGPlayerNativeTests'
        run(['xcodebuild', '-project', project, '-scheme', test_scheme, '-destination', 'platform=iOS Simulator,id=' + available[0]['udid'],
             '-derivedDataPath', ROOT / 'DerivedDataTests', 'test', 'CODE_SIGNING_ALLOWED=NO'])
    output = ROOT / 'output'
    output.mkdir(exist_ok=True)
    if not agent and args.creator_exe:
        cc_image = Path(args.creator_exe).resolve().parents[1] / 'Resources/cocos2d-x/cocos/platform/CCImage.cpp'
        if cc_image.is_file():
            text = cc_image.read_text('utf-8', errors='ignore')
            if '#define CC_USE_WEBP             1' in text:
                cc_image.write_text(text.replace('#define CC_USE_WEBP             1', '#define CC_USE_WEBP             0'), encoding='utf-8')
            elif 'CC_USE_WEBP' in text and '#undef CC_USE_WEBP' not in text:
                cc_image.write_text('#undef CC_USE_WEBP\n#define CC_USE_WEBP 0\n' + text, encoding='utf-8')
    command = ['xcodebuild', '-quiet', '-project', project, '-scheme', scheme, '-configuration', args.configuration,
               '-destination', 'generic/platform=iOS', '-derivedDataPath', ROOT / 'DerivedData',
               'IPHONEOS_DEPLOYMENT_TARGET=15.0']
    if args.unsigned:
        run(command + ['build', 'CODE_SIGNING_ALLOWED=NO'])
        print('Unsigned build completed; it cannot be installed on an iPhone.')
    else:
        for name in ['IOS_TEAM_ID', 'IOS_PROFILE_NAME', 'IOS_SIGN_IDENTITY', 'IOS_EXPORT_OPTIONS']:
            if not os.getenv(name):
                p.error('Missing signing configuration: ' + name)
        archive = output / ('KGAgent.xcarchive' if agent else 'KGPlayer.xcarchive')
        run(command + ['archive', '-archivePath', archive])
        run(['xcodebuild', '-exportArchive', '-archivePath', archive, '-exportOptionsPlist', os.environ['IOS_EXPORT_OPTIONS'], '-exportPath', output / 'ipa'])
        if not list((output / 'ipa').glob('*.ipa')):
            raise SystemExit('Export returned without an IPA')
        print('Signed IPA:', output / 'ipa')

if __name__ == '__main__':
    main()
