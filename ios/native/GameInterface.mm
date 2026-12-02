#import "GameInterface.h"
#import "KGSupportViewController.h"
#import <UIKit/UIKit.h>
#import <Photos/Photos.h>
#import <CommonCrypto/CommonDigest.h>
#include "cocos2d.h"
#include "platform/CCApplication.h"
#include "base/CCScheduler.h"
#include "scripting/js-bindings/jswrapper/SeApi.h"

static void KGScript(NSString *script) {
    std::string code(script.UTF8String ?: "");
    cocos2d::Application::getInstance()->getScheduler()->performFunctionInCocosThread([code]() {
        se::ScriptEngine *engine = se::ScriptEngine::getInstance();
        if (engine && engine->isValid()) engine->evalString(code.c_str());
    });
}
static void KGTip(NSString *message) {
    NSData *json = [NSJSONSerialization dataWithJSONObject:@[message] options:0 error:nil];
    NSString *array = [[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding];
    KGScript([NSString stringWithFormat:@"if(typeof gUI!=='undefined'){gUI.showTip((%@)[0]);}", array]);
}
@implementation GameInterface
+ (void)copy:(NSString *)text {
    dispatch_async(dispatch_get_main_queue(), ^{ UIPasteboard.generalPasteboard.string = text ?: @""; });
}
+ (NSString *)deviceCode {
    @synchronized(self) {
        NSString *value = [NSUserDefaults.standardUserDefaults stringForKey:@"KGDeviceIdentifier"];
        if (!value.length) {
            value = [@"kg-ios-" stringByAppendingString:NSUUID.UUID.UUIDString];
            [NSUserDefaults.standardUserDefaults setObject:value forKey:@"KGDeviceIdentifier"];
        }
        return value;
    }
}
+ (void)getAgentUid { KGScript(@"if(window.getAgentUid){window.getAgentUid({uid:0});}"); }
+ (void)saveFileToPhoto:(NSString *)path {
    NSString *file = path.stringByStandardizingPath.stringByResolvingSymlinksInPath;
    NSString *home = NSHomeDirectory().stringByResolvingSymlinksInPath;
    if (![file hasPrefix:[home stringByAppendingString:@"/"]]) { KGTip(@"图片路径无效"); return; }
    UIImage *image = [UIImage imageWithContentsOfFile:file];
    if (!image) { KGTip(@"图片读取失败"); return; }
    [PHPhotoLibrary requestAuthorizationForAccessLevel:PHAccessLevelAddOnly handler:^(PHAuthorizationStatus status) {
        if (status != PHAuthorizationStatusAuthorized && status != PHAuthorizationStatusLimited) {
            KGTip(@"请在设置中允许保存图片到相册"); return;
        }
        [PHPhotoLibrary.sharedPhotoLibrary performChanges:^{ [PHAssetChangeRequest creationRequestForAssetFromImage:image]; }
            completionHandler:^(BOOL success, NSError *error) { KGTip(success ? @"保存成功" : @"保存失败"); }];
    }];
}
// The current Android source has no shield SDK, and Config.use_dun is false.
// Do not claim a shield connection succeeded when an unsupported configuration enables it.
+ (NSString *)openYXD:(NSString *)key { KGTip(@"此测试版本未集成线路防护SDK"); return @""; }
+ (void)stopYXD { /* No shield session exists in this baseline. */ }
+ (void)openSupport:(NSString *)configuration {
    NSData *data = [configuration dataUsingEncoding:NSUTF8StringEncoding];
    id value = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
    if (![value isKindOfClass:NSDictionary.class]) { KGTip(@"客服配置无效"); return; }
    NSDictionary *config = value;
    if (![KGSupportViewController validConfiguration:config]) { KGTip(@"客服地址无效，请重新打开"); return; }
    dispatch_async(dispatch_get_main_queue(), ^{
        UIViewController *root = UIApplication.sharedApplication.delegate.window.rootViewController;
        while (root.presentedViewController) root = root.presentedViewController;
        if ([root isKindOfClass:KGSupportViewController.class]) return;
        KGSupportViewController *support = [[KGSupportViewController alloc] initWithConfiguration:config];
        support.modalPresentationStyle = UIModalPresentationOverFullScreen;
        support.modalPresentationCapturesStatusBarAppearance = YES;
        [root presentViewController:support animated:YES completion:nil];
    });
}
+ (BOOL)verifyFile:(NSString *)path md5:(NSString *)expectedMd5 size:(NSString *)expectedSize {
    if (!path.length || !expectedMd5.length || !expectedSize.length) return NO;
    NSString *file = path.stringByStandardizingPath.stringByResolvingSymlinksInPath;
    NSString *home = NSHomeDirectory().stringByResolvingSymlinksInPath;
    if (![file hasPrefix:[home stringByAppendingString:@"/"]]) return NO;
    NSDictionary *attrs = [NSFileManager.defaultManager attributesOfItemAtPath:file error:nil];
    if (!attrs) return NO;
    unsigned long long fileSize = [attrs fileSize];
    if (![[NSString stringWithFormat:@"%llu", fileSize] isEqualToString:expectedSize]) return NO;
    NSFileHandle *handle = [NSFileHandle fileHandleForReadingAtPath:file];
    if (!handle) return NO;
    CC_MD5_CTX ctx;
    CC_MD5_Init(&ctx);
    @try {
        while (true) {
            @autoreleasepool {
                NSData *chunk = [handle readDataOfLength:65536];
                if (!chunk.length) break;
                CC_MD5_Update(&ctx, chunk.bytes, (CC_LONG)chunk.length);
            }
        }
    } @finally {
        [handle closeFile];
    }
    unsigned char digest[CC_MD5_DIGEST_LENGTH];
    CC_MD5_Final(digest, &ctx);
    NSMutableString *hex = [NSMutableString stringWithCapacity:CC_MD5_DIGEST_LENGTH * 2];
    for (int i = 0; i < CC_MD5_DIGEST_LENGTH; i++) [hex appendFormat:@"%02x", digest[i]];
    return [hex caseInsensitiveCompare:expectedMd5] == NSOrderedSame;
}
@end
