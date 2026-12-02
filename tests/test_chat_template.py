import importlib.util,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class ChatTemplate(unittest.TestCase):
 def test_chat_root_patch_is_idempotent_and_preserves_game_status_mode(self):
  spec=importlib.util.spec_from_file_location('ios_tools',ROOT/'tools/ios_tools.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
  source='@implementation RootViewController\n- (BOOL)prefersStatusBarHidden { return YES; }\n@end'
  result=m.patch_chat_layout(source)
  self.assertIn('return !KGChatVisible();',result);self.assertIn('viewSafeAreaInsetsDidChange',result);self.assertIn('KGApplyChatInsets(self);',result);self.assertEqual(result,m.patch_chat_layout(result))
  with self.assertRaises(ValueError):m.patch_chat_layout('unknown template')
 def test_picker_framework_and_release_version_are_packaged(self):
  config=(ROOT/'tools/configure-project.rb').read_text(encoding='utf8');prepare=(ROOT/'tools/prepare-ios-project.py').read_text(encoding='utf8')
  self.assertIn('PhotosUI',config);self.assertIn("MARKETING_VERSION'] = '0.1.0'",config);self.assertIn("CFBundleShortVersionString='0.1.0'",prepare);self.assertIn('UIViewControllerBasedStatusBarAppearance=True',prepare)
