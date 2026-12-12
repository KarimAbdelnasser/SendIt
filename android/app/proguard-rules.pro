# SendIt release rules. The app is plain Java with org.json; only the
# networking libraries need keeping.
-keep class io.socket.** { *; }
-keep class okhttp3.** { *; }
-keep class okio.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn io.socket.**
