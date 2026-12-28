-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# ONNX Runtime llama a estas clases desde código nativo.
-keep class ai.onnxruntime.** { *; }
