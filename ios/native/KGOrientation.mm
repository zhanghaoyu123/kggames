#import "KGOrientation.h"
#import "AppController.h"
@interface AppController (KGOrientation)
+ (void)setOrientation:(NSString *)direction;
+ (void)setChatOrientation:(NSString *)direction;
@end

static UIInterfaceOrientationMask kgMask = UIInterfaceOrientationMaskLandscape;
UIInterfaceOrientationMask KGOrientationMask(void) { return kgMask; }
static BOOL kgChatVisible = NO;
BOOL KGChatVisible(void) { return kgChatVisible; }
void KGApplyChatInsets(UIViewController *controller) {
 UIWindow *window=controller.view.window;if(!window)return;
 CGRect bounds=window.bounds;
 if(kgChatVisible)bounds=UIEdgeInsetsInsetRect(bounds,window.safeAreaInsets);
 if(!CGRectEqualToRect(controller.view.frame,bounds))controller.view.frame=bounds;
}
static void KGSetMode(NSString *direction, BOOL chat) {
    dispatch_async(dispatch_get_main_queue(), ^{
        kgChatVisible=chat;
        kgMask = [direction isEqualToString:@"V"] ? UIInterfaceOrientationMaskPortrait : UIInterfaceOrientationMaskLandscape;
        UIViewController *root = UIApplication.sharedApplication.delegate.window.rootViewController;
        root.view.window.backgroundColor=[UIColor colorWithWhite:.93 alpha:1];
        [root setNeedsStatusBarAppearanceUpdate];[root.view setNeedsLayout];
        dispatch_async(dispatch_get_main_queue(), ^{KGApplyChatInsets(root);});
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
void KGSetOrientation(NSString *direction) { KGSetMode(direction,NO); }
@implementation AppController (KGOrientation)
+ (void)setOrientation:(NSString *)direction { KGSetMode(direction,NO); }
+ (void)setChatOrientation:(NSString *)direction { KGSetMode(direction,YES); }
- (UIInterfaceOrientationMask)application:(UIApplication *)application supportedInterfaceOrientationsForWindow:(UIWindow *)window { return KGOrientationMask(); }
@end
