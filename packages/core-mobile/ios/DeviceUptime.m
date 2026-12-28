#import <React/RCTBridgeModule.h>
#import <time.h>

@interface DeviceUptime : NSObject <RCTBridgeModule>
@end

@implementation DeviceUptime

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// Keeps counting while the device sleeps, unlike NSProcessInfo.systemUptime
RCT_EXPORT_BLOCKING_SYNCHRONOUS_METHOD(getSeconds)
{
  return @((double)clock_gettime_nsec_np(CLOCK_MONOTONIC_RAW) / NSEC_PER_SEC);
}

@end
