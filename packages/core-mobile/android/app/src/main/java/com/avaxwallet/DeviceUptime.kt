package com.avaxwallet

import android.os.SystemClock
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DeviceUptime(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    // Keeps counting while the device sleeps, unlike SystemClock.uptimeMillis
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun getSeconds(): Double = SystemClock.elapsedRealtime() / 1000.0

    override fun getName(): String = "DeviceUptime"
}
