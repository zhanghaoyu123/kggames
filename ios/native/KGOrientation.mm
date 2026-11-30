#import "KGOrientation.h"
#import "AppController.h"
@interface AppController (KGOrientation)
+ (void)setOrientation:(NSString *)direction;
@end

static UIInterfaceOrientationMask kgMask = UIInterfaceOrientationMaskLandscape;
UIInterfaceOrientationMask KGOrientationMask(void) { return kgMask; }
void KGSetOrientation(NSString *direction) {
    dispatch_async(dispatch_get_main_queue(), ^{
        kgMask = [direction isEqualToString:@"V"] ? UIInterfaceOrientationMaskPortrait : UIInterfaceOrientationMaskLandscape;
        UIViewController *root = UIApplication.sharedApplication.delegate.window.rootViewController;
        if (@available(iOS 16.0, *)) {
            [root setNeedsUpdateOfSupportedInterfaceOrientations];
            UIWindowScene *scene = root.view.window.windowScene;
            if (scene) {
                UIWindowSceneGeometryPreferencesIOS *prefs = [[UIWindowSceneGeometryPreferencesIOS alloc] initWithInterfaceOrientations:kgMask];
                [scene requestGeometryUpdateWithPreferences:prefs errorHandler:^(NSError *error) {
                    NSLog(@"KG rotation request failed: %ld", (long)error.code);
                }];
            }
        } else {
            [UIViewController attemptRotationToDeviceOrientation];
        }
    });
}
@implementation AppController (KGOrientation)
+ (void)setOrientation:(NSString *)direction { KGSetOrientation(direction); }
- (UIInterfaceOrientationMask)application:(UIApplication *)application supportedInterfaceOrientationsForWindow:(UIWindow *)window { return KGOrientationMask(); }
@end
