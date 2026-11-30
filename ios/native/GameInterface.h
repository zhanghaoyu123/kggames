#import <Foundation/Foundation.h>
@interface GameInterface : NSObject
+ (void)copy:(NSString *)text;
+ (NSString *)deviceCode;
+ (void)getAgentUid;
+ (void)saveFileToPhoto:(NSString *)path;
+ (NSString *)openYXD:(NSString *)key;
+ (void)stopYXD;
+ (void)openSupport:(NSString *)configuration;
@end
