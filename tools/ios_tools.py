"""Deterministic iOS preparation helpers; no Apple credentials are stored here."""
from pathlib import Path
import re
from urllib.parse import unquote

def output_path(root, value):
    root, path = Path(root).resolve(), Path(value).resolve()
    if not path.is_relative_to(root / 'build'):
        raise ValueError('Generated exports must stay under this project build/ directory')
    return path

def matches_version(text, version):
    return re.search(r'(?<![\d.])' + re.escape(version) + r'(?![\d.])', text) is not None

def require_resource(path):
    path = Path(path)
    with path.open('rb') as stream:
        if stream.read(64).startswith(b'version https://git-lfs.github.com/spec/v1'):
            raise ValueError('Git LFS resource missing: ' + str(path))

def patch_orientation(text):
    if 'return KGOrientationMask();' in text:
        return text
    pattern = r'(-\s*\(NSUInteger\)\s*supportedInterfaceOrientations\s*\{)\s*return UIInterfaceOrientationMaskAll;'
    text, count = re.subn(pattern, r'\1\n    return KGOrientationMask();', text)
    if count != 1:
        raise ValueError('Unknown Creator RootViewController orientation template')
    return '#import "KGOrientation.h"\n' + text

def static_relative(path):
    decoded = unquote(path, errors='strict')
    if '%' in decoded or '\\' in decoded or any(ord(c) < 32 for c in decoded):
        raise ValueError('Invalid static path')
    if any(part in ('.', '..') for part in decoded.split('/')) or re.search('%2f', path, re.I):
        raise ValueError('Invalid static path')
    return decoded.lstrip('/') or 'index.html'
