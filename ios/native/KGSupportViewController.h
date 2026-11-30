#import <UIKit/UIKit.h>
@interface KGSupportViewController : UIViewController
+ (BOOL)validConfiguration:(NSDictionary *)configuration;
- (instancetype)initWithConfiguration:(NSDictionary *)configuration;
@end
