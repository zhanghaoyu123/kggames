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


def patch_chat_layout(text):
    """Patch only recognized RootViewController hooks; idempotent across repeated prepares."""
    if 'KGApplyChatInsets(self);' in text:
        return text
    if '@implementation RootViewController' not in text:
        raise ValueError('Unknown RootViewController chat layout template')
    status = r'(-\s*\(BOOL\)\s*prefersStatusBarHidden\s*\{)\s*return (?:YES|NO);'
    text, count = re.subn(status, r'\1\n    return !KGChatVisible();', text)
    if 'prefersStatusBarHidden' in text and count != 1:
        raise ValueError('Unknown existing status-bar hook')
    methods = '' if count else '\n- (BOOL)prefersStatusBarHidden { return !KGChatVisible(); }\n'
    if 'preferredStatusBarStyle' not in text:
        methods += '- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleDarkContent; }\n'
    for name in ['viewDidLayoutSubviews', 'viewSafeAreaInsetsDidChange']:
        if name in text:
            hook = '[super ' + name + '];'
            if hook not in text:
                raise ValueError('Unknown existing lifecycle hook: ' + name)
            text = text.replace(hook, hook + '\n    KGApplyChatInsets(self);', 1)
        else:
            methods += '- (void)' + name + ' { [super ' + name + ']; KGApplyChatInsets(self); }\n'
    return text.replace('@implementation RootViewController', '@implementation RootViewController\n' + methods, 1)
