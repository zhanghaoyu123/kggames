#import "KGSupportViewController.h"
#import "KGSupportPolicy.h"
#import "KGOrientation.h"
#import <WebKit/WebKit.h>

@interface KGSupportViewController () <WKNavigationDelegate, WKUIDelegate>
@property(nonatomic, copy) NSDictionary *configuration;
@property(nonatomic, strong) WKWebView *web;
@property(nonatomic, strong) UILabel *failure;
@property(nonatomic, strong) UIButton *retry;
@property(nonatomic, strong) UIStackView *header;
@property(nonatomic, strong) UILabel *detail;
@property(nonatomic) BOOL canRetry;
@property(nonatomic) BOOL closed;
@property(nonatomic) NSInteger failurePriority;
@property(nonatomic) BOOL resumeMicrophone;
@end
@implementation KGSupportViewController
+ (BOOL)validConfiguration:(NSDictionary *)config {
    return KGSupportTrusted(config[@"url"], config[@"origin"]);
}
- (instancetype)initWithConfiguration:(NSDictionary *)config {
    if ((self = [super init])) _configuration = [config copy];
    return self;
}
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithWhite:.93 alpha:1];
    UIStackView *panel = [[UIStackView alloc] init];
    panel.axis = UILayoutConstraintAxisVertical;
    panel.spacing = 6;
    panel.backgroundColor = UIColor.whiteColor;
    panel.layer.cornerRadius = 0;
    panel.clipsToBounds = YES;
    panel.translatesAutoresizingMaskIntoConstraints = NO;
    [self.view addSubview:panel];
    UILayoutGuide *safe = self.view.safeAreaLayoutGuide;
    [NSLayoutConstraint activateConstraints:@[
        [panel.leadingAnchor constraintEqualToAnchor:safe.leadingAnchor constant:0],
        [panel.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor constant:0],
        [panel.topAnchor constraintEqualToAnchor:safe.topAnchor constant:0],
        [panel.bottomAnchor constraintEqualToAnchor:self.view.keyboardLayoutGuide.topAnchor constant:0]
    ]];
    self.header = [[UIStackView alloc] init];
    self.header.axis = UILayoutConstraintAxisHorizontal;
    self.header.layoutMarginsRelativeArrangement = YES;
    self.header.layoutMargins = UIEdgeInsetsMake(6, 12, 6, 12);
    self.header.backgroundColor = [UIColor colorWithRed:0.08 green:0.18 blue:0.34 alpha:1];
    UILabel *title = [[UILabel alloc] init];
    title.text = [self.configuration[@"name"] isKindOfClass:NSString.class] ? self.configuration[@"name"] : @"在线客服";
    title.textColor = [UIColor colorWithRed:0.91 green:0.79 blue:0.51 alpha:1];
    [self.header addArrangedSubview:title];
    UIButton *close = [UIButton buttonWithType:UIButtonTypeSystem];
    [close setTitle:@"返回游戏" forState:UIControlStateNormal];
    [close addTarget:self action:@selector(closeSupport) forControlEvents:UIControlEventTouchUpInside];
    [self.header addArrangedSubview:close];
    [close.widthAnchor constraintEqualToConstant:108].active = YES;
    [close.heightAnchor constraintGreaterThanOrEqualToConstant:52].active = YES;
    close.titleLabel.font=[UIFont boldSystemFontOfSize:18];
    [close setTitleColor:[UIColor colorWithRed:.94 green:.83 blue:.59 alpha:1] forState:UIControlStateNormal];
    [panel addArrangedSubview:self.header];
    self.detail = [[UILabel alloc] init];
    self.detail.font = [UIFont systemFontOfSize:15];
    self.detail.numberOfLines = 2;
    NSString *detail = [self.configuration[@"description"] isKindOfClass:NSString.class] ? self.configuration[@"description"] : @"";
    NSString *compact = [[detail componentsSeparatedByCharactersInSet:NSCharacterSet.punctuationCharacterSet] componentsJoinedByString:@""];
    compact = [[compact componentsSeparatedByCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet] componentsJoinedByString:@""];
    self.detail.text = [compact isEqualToString:@"客服暂未开放请稍后再试"] ? @"" : detail;
    self.detail.hidden = !self.detail.text.length;
    [panel addArrangedSubview:self.detail];
    WKWebViewConfiguration *webConfig = [[WKWebViewConfiguration alloc] init];
    webConfig.websiteDataStore = WKWebsiteDataStore.defaultDataStore;
    webConfig.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeAll;
    self.web = [[WKWebView alloc] initWithFrame:CGRectZero configuration:webConfig];
    self.web.navigationDelegate = self;
    self.web.UIDelegate = self;
    self.web.allowsLinkPreview = NO;
    self.web.scrollView.keyboardDismissMode = UIScrollViewKeyboardDismissModeInteractive;
    [panel addArrangedSubview:self.web];
    [self.web.heightAnchor constraintGreaterThanOrEqualToConstant:40].active = YES;
    self.failure = [[UILabel alloc] init];
    self.failure.numberOfLines = 0;
    self.failure.textAlignment = NSTextAlignmentCenter;
    self.failure.hidden = YES;
    [panel addArrangedSubview:self.failure];
    self.retry = [UIButton buttonWithType:UIButtonTypeSystem];
    [self.retry addTarget:self action:@selector(retrySupport) forControlEvents:UIControlEventTouchUpInside];
    self.retry.hidden = YES;
    [panel addArrangedSubview:self.retry];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(keyboard:) name:UIKeyboardWillChangeFrameNotification object:nil];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(background:) name:UIApplicationDidEnterBackgroundNotification object:nil];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(foreground:) name:UIApplicationDidBecomeActiveNotification object:nil];
    [self.web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:self.configuration[@"url"]]]];
}
- (BOOL)trusted:(NSURL *)url { return KGSupportTrusted(url.absoluteString, self.configuration[@"origin"]); }
- (void)keyboard:(NSNotification *)note {
    CGRect screen = [note.userInfo[UIKeyboardFrameEndUserInfoKey] CGRectValue];
    CGRect frame = [self.view convertRect:screen fromView:nil];
    BOOL visible = CGRectGetMinY(frame) < CGRectGetHeight(self.view.bounds);
    self.detail.hidden = visible || !self.detail.text.length;
    // Keep the close button reachable even with a landscape keyboard.
}
- (void)background:(NSNotification *)note {
    self.resumeMicrophone = self.web.microphoneCaptureState == WKMediaCaptureStateActive;
    [self.web evaluateJavaScript:@"window.dispatchEvent(new Event('blur')); if(navigator.mediaDevices){window.dispatchEvent(new Event('kg-background'));}" completionHandler:nil];
    if (@available(iOS 15.0, *)) [self.web setMicrophoneCaptureState:WKMediaCaptureStateMuted completionHandler:^{}];
}
- (void)foreground:(NSNotification *)note {
    if (!self.closed && self.resumeMicrophone && [self trusted:self.web.URL]) {
        [self.web setMicrophoneCaptureState:WKMediaCaptureStateActive completionHandler:^{}];
    }
    self.resumeMicrophone = NO;
}
- (void)closeSupport {
    self.closed = YES;
    self.resumeMicrophone = NO;
    [self.web stopLoading];
    [self.web setMicrophoneCaptureState:WKMediaCaptureStateNone completionHandler:^{}];
    self.web.navigationDelegate = nil;
    self.web.UIDelegate = nil;
    [self dismissViewControllerAnimated:YES completion:nil];
}
- (void)showFailure:(NSString *)kind code:(NSInteger)code path:(NSString *)path {
    NSInteger priority = ([kind isEqualToString:@"tls"] || [kind isEqualToString:@"blocked"]) ? 3 : [kind isEqualToString:@"http"] ? 2 : 1;
    if (self.closed || priority < self.failurePriority) return;
    self.failurePriority = priority;
    self.canRetry = KGSupportRetryAllowed(kind, code);
    self.failure.text = KGSupportFailure(kind, code, path);
    self.failure.hidden = NO;
    self.retry.hidden = NO;
    self.web.hidden = YES;
    [self.retry setTitle:self.canRetry ? @"重新连接" : @"返回游戏重新打开" forState:UIControlStateNormal];
    // Never log tickets, request URLs, cookies, or response bodies.
}
- (void)retrySupport {
    if (!self.canRetry) { [self closeSupport]; return; }
    NSURL *url = [self trusted:self.web.URL] ? self.web.URL : [NSURL URLWithString:self.configuration[@"url"]];
    self.failurePriority = 0;
    self.failure.hidden = YES;
    self.retry.hidden = YES;
    self.web.hidden = NO;
    [self.web loadRequest:[NSURLRequest requestWithURL:url]];
}
- (void)webView:(WKWebView *)web decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    BOOL trusted = [self trusted:action.request.URL];
    handler(trusted ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
    if (!trusted && (action.targetFrame.isMainFrame || !action.targetFrame)) [self showFailure:@"blocked" code:0 path:@""];
}
- (void)webView:(WKWebView *)web decidePolicyForNavigationResponse:(WKNavigationResponse *)navigation decisionHandler:(void (^)(WKNavigationResponsePolicy))handler {
    NSHTTPURLResponse *response = [navigation.response isKindOfClass:NSHTTPURLResponse.class] ? (NSHTTPURLResponse *)navigation.response : nil;
    if (navigation.isForMainFrame && response.statusCode >= 400) {
        handler(WKNavigationResponsePolicyCancel);
        [self showFailure:@"http" code:response.statusCode path:response.URL.path];
    } else handler(WKNavigationResponsePolicyAllow);
}
- (void)failed:(NSError *)error {
    if (error.code == NSURLErrorCancelled) return;
    BOOL tls = error.code <= NSURLErrorSecureConnectionFailed && error.code >= NSURLErrorClientCertificateRequired;
    [self showFailure:tls ? @"tls" : @"network" code:error.code path:self.web.URL.path];
}
- (void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)navigation {
 if(self.closed||![self trusted:web.URL])return;
 [web evaluateJavaScript:@"(function(){var s=document.getElementById('kg-native-chat-theme');if(!s){s=document.createElement('style');s.id='kg-native-chat-theme';document.head.appendChild(s);}s.textContent=\"body[data-role=visitor]{color:#24374f;background:#edf2f8}.visitor header{background:linear-gradient(135deg,#102b56,#21477b);color:#f3d795;border-bottom:2px solid #d8b566;min-height:76px;height:76px}.visitor .service-title strong{font-size:21px}.visitor #conversation-state{font-size:15px;color:#e0d1b2}.visitor .service-avatar{background:linear-gradient(145deg,#d9bd72,#947033);color:#172f53;width:48px;height:48px}.visitor main{background:linear-gradient(180deg,#f4f7fb,#e8eff7)}.visitor .bubble{font-size:18px;line-height:1.65}.visitor .mine .bubble{background:linear-gradient(135deg,#21477b,#102b56);color:#fff0cc}.visitor .message .meta{font-size:13px;color:#7e8e9e}.visitor #notice{font-size:14px;color:#796137;background:#fbf6e9}.visitor .icon-button,.visitor .file-button{min-width:44px;min-height:44px;color:#667d98}.visitor header .icon-button{color:#efdbac}.visitor .composer{background:#fff;border-top:1px solid #cbd7e4}.visitor .composer textarea{font-size:18px;min-height:48px;background:#edf2f8}.visitor #send,.visitor .primary{min-height:48px;min-width:70px;font-size:18px;background:linear-gradient(145deg,#f3dfa3,#cfaa55);color:#473515;border:1px solid #b18d47}.visitor #quick-questions{background:#fff;border:1px solid #d5dfeb}.visitor #quick-questions strong{font-size:15px;color:#6f8196}.visitor .question-chips{display:flex;flex-wrap:nowrap;gap:7px;overflow-x:auto;padding-bottom:3px}.visitor .question-chips button,.visitor #share-order{flex:0 0 auto;min-height:44px;padding:8px 12px;font-size:15px;color:#294d76;background:#edf3fa;border:1px solid #b8cbe1}.visitor .composer .privacy-note{font-size:13px}#order-picker{font-size:17px;color:#24374f;border-color:#d4b76d}#order-picker button{min-height:46px;font-size:17px}.visitor .service-title{flex:1}.visitor #record,.visitor #emoji,.visitor #visitor-history{min-height:48px;min-width:44px}.visitor .file-button{min-height:48px;min-width:44px}.visitor .question-chips{gap:4px}.visitor .question-chips button,.visitor #share-order{padding:8px 8px}.visitor .bubble.order-reference{background:#f4f7fb;border:1px solid #cbb475;color:#253e60}.visitor .bubble button{min-height:44px;font-size:15px;color:#294d76;border-color:#bdcde0}.visitor #quick-questions strong{color:#6f8196}\";})();" completionHandler:nil];
 NSArray *orders=[self.configuration[@"orders"] isKindOfClass:NSArray.class]?self.configuration[@"orders"]:@[];
 if(orders.count>40)orders=@[];
 NSData *data=[NSJSONSerialization dataWithJSONObject:orders options:0 error:nil];
 if(data.length<=8000){NSString *json=[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];[web evaluateJavaScript:[@"window.kgSupportOrderReferences=" stringByAppendingString:json?:@"[]"] completionHandler:nil];}
}
- (void)webView:(WKWebView *)web didFailNavigation:(WKNavigation *)navigation withError:(NSError *)error { [self failed:error]; }
- (void)webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error { [self failed:error]; }
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)web { [self showFailure:@"network" code:0 path:@""]; }
- (WKWebView *)webView:(WKWebView *)web createWebViewWithConfiguration:(WKWebViewConfiguration *)config forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)features {
    if ([self trusted:action.request.URL]) [web loadRequest:action.request];
    return nil;
}
- (void)webView:(WKWebView *)web requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)origin initiatedByFrame:(WKFrameInfo *)frame type:(WKMediaCaptureType)type decisionHandler:(void (^)(WKPermissionDecision))handler API_AVAILABLE(ios(15.0)) {
    NSString *source = [NSString stringWithFormat:@"%@://%@:%ld", origin.protocol, origin.host, (long)(origin.port ?: 443)];
    BOOL allowed = !self.closed && UIApplication.sharedApplication.applicationState == UIApplicationStateActive
        && type == WKMediaCaptureTypeMicrophone && [self trusted:web.URL]
        && KGSupportTrusted(source, self.configuration[@"origin"]) && [self trusted:frame.request.URL];
    handler(allowed ? WKPermissionDecisionPrompt : WKPermissionDecisionDeny);
}
// WKWebView handles input[type=file] with the system picker; no arbitrary JS/native bridge is exposed.
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return KGOrientationMask(); }
- (BOOL)prefersStatusBarHidden { return NO; }
- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleDarkContent; }
- (void)dealloc { [NSNotificationCenter.defaultCenter removeObserver:self]; }
@end
