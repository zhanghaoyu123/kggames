#import <Foundation/Foundation.h>
@interface KGPaymentProofPicker : NSObject
+ (BOOL)choose:(NSString *)token;
+ (BOOL)capture:(NSString *)token;
+ (NSString *)takeResult:(NSString *)token;
+ (void)cancel:(NSString *)token;
@end
