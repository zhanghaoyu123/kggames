from pathlib import Path
import hashlib, json, unittest
ROOT = Path(__file__).resolve().parents[1]

class SourceManifest(unittest.TestCase):
    def test_source_resources_are_present_and_unchanged(self):
        manifest = json.loads((ROOT / 'docs/ios-source-baseline.json').read_text('utf-8'))
        exceptions = set(manifest['intentional_changes'])
        failures = []
        for name, expected in manifest['files_sha256'].items():
            path = ROOT / name
            if not path.is_file():
                failures.append(name + ': missing')
                continue
            data = path.read_bytes()
            if data.startswith(b'version https://git-lfs.github.com/spec/v1'):
                failures.append(name + ': LFS object missing')
            elif name not in exceptions and hashlib.sha256(data).hexdigest() != expected:
                failures.append(name + ': changed')
        self.assertEqual(failures, [])

if __name__ == '__main__': unittest.main()
