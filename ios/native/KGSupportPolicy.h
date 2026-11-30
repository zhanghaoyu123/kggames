#import <Foundation/Foundation.h>
BOOL KGSupportTrusted(NSString *value, NSString *origin);
BOOL KGSupportRetryAllowed(NSString *kind, NSInteger status);
NSString *KGSupportFailure(NSString *kind, NSInteger status, NSString *path);
