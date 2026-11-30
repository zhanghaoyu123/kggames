from pathlib import Path
import unittest
ROOT = Path(__file__).resolve().parents[1]

class BridgeContract(unittest.TestCase):
    def test_service_has_an_ios_entry(self):
        source = (ROOT / 'assets/_script/Service.js').read_text('utf-8')
        self.assertIn("'openSupport:'", source)
        self.assertIn('JSON.stringify', source)

    def test_engine_scheduler_matches_creator_243(self):
        source = (ROOT / 'ios/native/GameInterface.mm').read_text('utf-8')
        self.assertIn('cocos2d::Application::getInstance()->getScheduler()', source)
        self.assertNotIn('Director::', source)

    def test_photo_permission_and_sandbox_checks(self):
        source = (ROOT / 'ios/native/GameInterface.mm').read_text('utf-8')
        self.assertIn('stringByResolvingSymlinksInPath', source)
        self.assertIn('PHAccessLevelAddOnly', source)

if __name__ == '__main__': unittest.main()
