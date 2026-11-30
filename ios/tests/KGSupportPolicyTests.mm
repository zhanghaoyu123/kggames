#import <XCTest/XCTest.h>
#import "KGSupportPolicy.h"
@interface KGSupportPolicyTests : XCTestCase @end
@implementation KGSupportPolicyTests
- (void)testOrigins {
    XCTAssertTrue(KGSupportTrusted(@"https://example.com/kg/entry?ticket=x", @"https://EXAMPLE.com:443"));
    for (NSString *url in @[@"http://example.com", @"https://user@example.com", @"https://example.com.evil/", @"https://example.com:444", @"https://example.com/\n", @"https://example.com\\@evil/"]) {
        XCTAssertFalse(KGSupportTrusted(url, @"https://example.com"));
    }
}
- (void)testExpiredTicketsDoNotReload {
    XCTAssertFalse(KGSupportRetryAllowed(@"http", 401));
    XCTAssertFalse(KGSupportRetryAllowed(@"http", 403));
    XCTAssertFalse(KGSupportRetryAllowed(@"blocked", 0));
    XCTAssertTrue(KGSupportRetryAllowed(@"http", 503));
}
@end
