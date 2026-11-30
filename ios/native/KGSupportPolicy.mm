#import "KGSupportPolicy.h"
static NSURLComponents *KGParse(NSString *value) {
    if (![value isKindOfClass:NSString.class] || value.length == 0 || value.length > 8192) return nil;
    NSMutableCharacterSet *invalid = NSCharacterSet.controlCharacterSet.mutableCopy;
    [invalid formUnionWithCharacterSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    [invalid addCharactersInString:@"\\"];
    if ([value rangeOfCharacterFromSet:invalid].location != NSNotFound) return nil;
    NSURLComponents *parts = [NSURLComponents componentsWithString:value];
    if (![parts.scheme.lowercaseString isEqualToString:@"https"] || !parts.host.length || parts.user || parts.password) return nil;
    if (parts.port && (parts.port.integerValue < 1 || parts.port.integerValue > 65535)) return nil;
    return parts;
}
BOOL KGSupportTrusted(NSString *value, NSString *origin) {
    NSURLComponents *left = KGParse(value), *right = KGParse(origin);
    return left && right && [left.host.lowercaseString isEqualToString:right.host.lowercaseString]
        && (left.port ?: @443).integerValue == (right.port ?: @443).integerValue;
}
BOOL KGSupportRetryAllowed(NSString *kind, NSInteger status) {
    return ![kind isEqualToString:@"blocked"] && !([kind isEqualToString:@"http"] && (status == 401 || status == 403));
}
NSString *KGSupportFailure(NSString *kind, NSInteger status, NSString *path) {
    if ([kind isEqualToString:@"blocked"]) return @"客服页面跳转地址不匹配，请返回游戏重新打开客服。";
    if ([kind isEqualToString:@"tls"]) return @"客服安全连接失败，请检查手机时间、网络及证书配置。";
    if ([kind isEqualToString:@"http"]) {
        if ((status == 401 || status == 403) && [path isEqualToString:@"/kg/entry"]) return @"客服入口签名校验失败或已过期，请返回游戏重新打开客服。";
        if (status == 401 || status == 403) return @"客服访问被拒绝，请返回游戏重新打开客服。";
        if (status == 404) return @"客服入口不存在，请检查客服地址配置。";
        if (status == 429) return @"客服访问过于频繁，请稍后再试。";
        if (status >= 500) return @"客服服务暂时异常，请稍后重试。";
    }
    if (status == NSURLErrorCannotFindHost || status == NSURLErrorDNSLookupFailed) return @"无法解析客服域名，请检查手机 DNS 或切换网络。";
    if (status == NSURLErrorTimedOut) return @"连接客服超时，请切换网络后重试。";
    return @"客服页面加载失败，请检查网络后重试。";
}
