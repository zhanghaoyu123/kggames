import importlib.util
from pathlib import Path
import tempfile, unittest, subprocess, sys, platform

ROOT = Path(__file__).resolve().parents[1]

class BuildInputs(unittest.TestCase):
    def module(self):
        spec = importlib.util.spec_from_file_location('ios_tools', ROOT / 'tools/ios_tools.py')
        self.assertTrue(Path(spec.origin).exists(), 'iOS preparation tools have not been implemented')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    def test_output_cannot_escape_build(self):
        module = self.module()
        with self.assertRaises(ValueError):
            module.output_path(ROOT, ROOT.parent / 'outside')

    def test_creator_version_is_exact(self):
        module = self.module()
        self.assertTrue(module.matches_version('Cocos Creator 2.4.3', '2.4.3'))
        self.assertFalse(module.matches_version('2.4.30', '2.4.3'))

    def test_lfs_pointer_is_not_real_resource(self):
        module = self.module()
        with tempfile.TemporaryDirectory() as temp:
            file = Path(temp) / 'icon.png'
            file.write_bytes(b'version https://git-lfs.github.com/spec/v1\n')
            with self.assertRaises(ValueError):
                module.require_resource(file)

    def test_patch_orientation_is_idempotent_and_rejects_unknown_template(self):
        module = self.module()
        source = '- (NSUInteger) supportedInterfaceOrientations{\n return UIInterfaceOrientationMaskAll;\n}\n'
        patched = module.patch_orientation(source)
        self.assertIn('KGOrientationMask()', patched)
        self.assertEqual(module.patch_orientation(patched), patched)
        with self.assertRaises(ValueError):
            module.patch_orientation('unknown template')

    def test_agent_paths_reject_traversal(self):
        module = self.module()
        for path in ['/../x', '/%2e%2e/x', '/%252e%252e/x', '/a%2fb', '/a\\b', '/a%00b']:
            with self.subTest(path=path), self.assertRaises(ValueError):
                module.static_relative(path)
        self.assertEqual(module.static_relative('/index.html'), 'index.html')

    @unittest.skipIf(platform.system() == 'Darwin', 'This guard specifically verifies non-Mac rejection')
    def test_non_mac_build_fails_explicitly(self):
        result = subprocess.run([sys.executable, str(ROOT / 'tools/build-ios.py'), '--unsigned'], capture_output=True, text=True)
        self.assertEqual(result.returncode, 2)
        self.assertIn('require macOS/Xcode', result.stderr)

if __name__ == '__main__':
    unittest.main()
