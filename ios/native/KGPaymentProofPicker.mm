#import "KGPaymentProofPicker.h"
#import <UIKit/UIKit.h>
#import <PhotosUI/PhotosUI.h>
#import <AVFoundation/AVFoundation.h>
@interface KGPaymentProofPicker () <PHPickerViewControllerDelegate, UIImagePickerControllerDelegate, UINavigationControllerDelegate>
@property(nonatomic,copy) NSString *token;
@property(nonatomic,strong) UIViewController *picker;
@end
static KGPaymentProofPicker *kgPicker;
static NSDictionary *kgResult;
@implementation KGPaymentProofPicker
+ (BOOL)valid:(NSString *)token {return [token isKindOfClass:NSString.class] && token.length==32 && [token rangeOfCharacterFromSet:[[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdef"] invertedSet]].location==NSNotFound;}
+ (BOOL)active:(KGPaymentProofPicker *)owner {@synchronized(self){return owner && kgPicker==owner;}}
+ (void)finish:(KGPaymentProofPicker *)owner value:(NSDictionary *)value {@synchronized(self){if(kgPicker==owner)kgResult=value;}}
+ (BOOL)begin:(NSString *)token camera:(BOOL)camera {
 if(![self valid:token])return NO;
 @synchronized(self){if(kgPicker)return NO;kgPicker=[self new];kgPicker.token=token;kgResult=@{@"status":@"waiting"};}
 KGPaymentProofPicker *owner=kgPicker;
 dispatch_async(dispatch_get_main_queue(), ^{
  if(![self active:owner])return;
  if(camera){
   if(![UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypeCamera]){[self finish:owner value:@{@"status":@"error"}];return;}
   [AVCaptureDevice requestAccessForMediaType:AVMediaTypeVideo completionHandler:^(BOOL granted){dispatch_async(dispatch_get_main_queue(), ^{if(![self active:owner])return;if(!granted){[self finish:owner value:@{@"status":@"error"}];return;}UIImagePickerController *picker=[UIImagePickerController new];picker.sourceType=UIImagePickerControllerSourceTypeCamera;picker.delegate=owner;owner.picker=picker;[owner present];});}];
  }else{
   PHPickerConfiguration *config=[[PHPickerConfiguration alloc] init];config.filter=PHPickerFilter.imagesFilter;config.selectionLimit=1;PHPickerViewController *picker=[[PHPickerViewController alloc] initWithConfiguration:config];picker.delegate=owner;owner.picker=picker;[owner present];
  }
 });return YES;
}
+ (BOOL)choose:(NSString *)token{return [self begin:token camera:NO];}
+ (BOOL)capture:(NSString *)token{return [self begin:token camera:YES];}
- (void)present {UIViewController *root=UIApplication.sharedApplication.delegate.window.rootViewController;while(root.presentedViewController)root=root.presentedViewController;if(!root||root.isBeingDismissed){[KGPaymentProofPicker finish:self value:@{@"status":@"error"}];return;}self.picker.modalPresentationStyle=UIModalPresentationFullScreen;[root presentViewController:self.picker animated:YES completion:nil];}
+ (NSString *)takeResult:(NSString *)token {@synchronized(self){NSDictionary *value=kgPicker&&[kgPicker.token isEqualToString:token]?kgResult:@{@"status":@"cancelled"};NSData *data=[NSJSONSerialization dataWithJSONObject:value?:@{@"status":@"waiting"} options:0 error:nil];return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];}}
+ (void)cancel:(NSString *)token {KGPaymentProofPicker *owner;@synchronized(self){if(![kgPicker.token isEqualToString:token])return;owner=kgPicker;kgPicker=nil;kgResult=nil;}dispatch_async(dispatch_get_main_queue(), ^{if(owner.picker.presentingViewController)[owner.picker dismissViewControllerAnimated:YES completion:nil];owner.picker=nil;});}
- (void)encode:(UIImage *)image {
 if(!image||image.size.width<=0||image.size.height<=0||image.size.width>16384||image.size.height>16384){[KGPaymentProofPicker finish:self value:@{@"status":@"error"}];return;}
 [KGPaymentProofPicker finish:self value:@{@"status":@"processing"}];
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0), ^{@autoreleasepool{
  CGFloat scale=MIN(1,1280/MAX(image.size.width,image.size.height));NSData *data=nil;
  for(int attempt=0;attempt<5;attempt++){
   CGSize size=CGSizeMake(MAX(1,image.size.width*scale),MAX(1,image.size.height*scale));UIGraphicsImageRendererFormat *format=[UIGraphicsImageRendererFormat defaultFormat];format.scale=1;format.opaque=YES;UIGraphicsImageRenderer *renderer=[[UIGraphicsImageRenderer alloc] initWithSize:size format:format];UIImage *clean=[renderer imageWithActions:^(UIGraphicsImageRendererContext *context){[UIColor.whiteColor setFill];UIRectFill((CGRect){CGPointZero,size});[image drawInRect:(CGRect){CGPointZero,size}];}];
   for(CGFloat quality=.85;quality>=.25;quality-=.15){data=UIImageJPEGRepresentation(clean,quality);if(data.length&&data.length<=196608)break;}
   if(data.length&&data.length<=196608)break;scale*=.7;
  }
  if(!data.length||data.length>196608){[KGPaymentProofPicker finish:self value:@{@"status":@"error"}];return;}
  NSString *encoded=[@"data:image/jpeg;base64," stringByAppendingString:[data base64EncodedStringWithOptions:0]];[KGPaymentProofPicker finish:self value:@{@"status":@"picked",@"image":encoded}];
 }});
}
- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results {
 [picker dismissViewControllerAnimated:YES completion:nil];self.picker=nil;
 if(!results.count){[KGPaymentProofPicker finish:self value:@{@"status":@"cancelled"}];return;}
 NSItemProvider *provider=results.firstObject.itemProvider;if(![provider canLoadObjectOfClass:UIImage.class]){[KGPaymentProofPicker finish:self value:@{@"status":@"error"}];return;}
 [provider loadObjectOfClass:UIImage.class completionHandler:^(id<NSItemProviderReading> object,NSError *error){if(![KGPaymentProofPicker active:self])return;[self encode:[object isKindOfClass:UIImage.class]?(UIImage *)object:nil];}];
}
- (void)imagePickerControllerDidCancel:(UIImagePickerController *)picker {[picker dismissViewControllerAnimated:YES completion:nil];self.picker=nil;[KGPaymentProofPicker finish:self value:@{@"status":@"cancelled"}];}
- (void)imagePickerController:(UIImagePickerController *)picker didFinishPickingMediaWithInfo:(NSDictionary<UIImagePickerControllerInfoKey,id> *)info {[picker dismissViewControllerAnimated:YES completion:nil];self.picker=nil;[self encode:info[UIImagePickerControllerOriginalImage]];}
@end
