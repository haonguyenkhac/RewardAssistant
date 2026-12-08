import {
  AndroidProjectFile,
  GameProfile,
  ProjectTrack,
  TargetAndroidVersion,
} from '../types/reward';

function kotlinStringList(items: string[]): string {
  if (items.length === 0) return 'emptyList()';
  const escaped = items.map((s) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  return `listOf(${escaped.join(', ')})`;
}

export function generateAndroidProjectFiles(
  track: ProjectTrack,
  profiles: GameProfile[],
  targetOs: TargetAndroidVersion = 'android-13'
): AndroidProjectFile[] {
  const targetSdk = targetOs === 'android-13' ? 33 : 35;
  const targetOsLabel =
    targetOs === 'android-13' ? 'Xiaomi / Android 13 (API 33)' : 'Xiaomi / Android 14–15';
  const buildApkSh = `#!/usr/bin/env bash
set -euo pipefail

if ! command -v java >/dev/null 2>&1; then
  echo "Thieu JDK 17. Cai tren Ubuntu: sudo apt install openjdk-17-jdk"
  exit 1
fi

if [ ! -f "./gradlew" ]; then
  if command -v gradle >/dev/null 2>&1; then
    gradle wrapper --gradle-version 8.13
  else
    echo "Chua co ./gradlew hoac gradle. Hay mo thu muc nay bang Android Studio hoac dung GitHub Actions."
    exit 1
  fi
fi

chmod +x ./gradlew
./gradlew assembleDebug
echo "Da tao APK tai: app/build/outputs/apk/debug/app-debug.apk"
`;

  const githubActionYml = `name: Build Debug APK

on:
  push:
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout source
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Ensure Android SDK licenses
        run: |
          SDK_DIR="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          mkdir -p "$SDK_DIR/licenses"
          printf "\\n24333f8a63b6825ea9c5514f83c2829b004d1fee\\nd56f5187479451eabf01fb78af6dfcb131a6481e" >> "$SDK_DIR/licenses/android-sdk-license"
          printf "\\n84831b9409646a918e30573bab4c9c91346d8abd" >> "$SDK_DIR/licenses/android-sdk-preview-license"
          SDKMGR="$(command -v sdkmanager || find "$SDK_DIR" -name sdkmanager -type f 2>/dev/null | head -n1 || true)"
          if [ -n "$SDKMGR" ]; then
            yes | "$SDKMGR" --licenses >/dev/null 2>&1 || true
          fi

      - name: Setup Gradle 8.13
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.13'

      - name: Build Debug APK
        run: |
          if [ -f "android/settings.gradle.kts" ]; then
            cd android
          fi
          gradle assembleDebug --no-daemon --stacktrace

      - name: Upload app-debug.apk artifact
        uses: actions/upload-artifact@v4
        with:
          name: RewardAssistant-debug-apk
          path: "**/app/build/outputs/apk/debug/*.apk"
          if-no-files-found: error
`;
  const settingsGradle = `pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = "RewardAssistant"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.13.2" apply false
    id("org.jetbrains.kotlin.android") version "2.2.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.21" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx3g -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.rewardassistant"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.rewardassistant"
        minSdk = 26
        targetSdk = ${targetSdk}
        versionCode = ${track === 'mvp-0.1' ? 1 : 4}
        versionName = "${track === 'mvp-0.1' ? '0.1.0' : '0.4.0'}"
    }

    buildFeatures { compose = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.10.00"))
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.4")
    implementation("com.google.mlkit:text-recognition:16.0.1")
    debugImplementation("androidx.compose.ui:ui-tooling")
}
`;

  const manifestXml = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <application
        android:allowBackup="false"
        android:label="Reward Assistant"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <service
            android:name=".capture.ScreenCaptureService"
            android:exported="false"
            android:foregroundServiceType="mediaProjection" />
    </application>
</manifest>
`;

  if (track === 'mvp-0.1') {
    const mainActivityMvp1 = `package com.rewardassistant

import android.Manifest
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.rewardassistant.capture.ScreenCaptureService

class MainActivity : ComponentActivity() {
    private val isRunningState = mutableStateOf(false)

    private val captureLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            if (result.resultCode == RESULT_OK && result.data != null) {
                val serviceIntent = Intent(this, ScreenCaptureService::class.java).apply {
                    action = ScreenCaptureService.ACTION_START
                    putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                    putExtra(ScreenCaptureService.EXTRA_DATA, result.data)
                }
                ContextCompat.startForegroundService(this, serviceIntent)
                isRunningState.value = true
            }
        }

    private val notificationPermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) {
            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        setContent {
            MaterialTheme {
                val running by isRunningState
                Surface(Modifier.fillMaxSize()) {
                    Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text("Reward Assistant", style = MaterialTheme.typography.headlineMedium)
                        Text("MVP 0.1.0 • ${targetOsLabel}")
                        Text(
                            "Công cụ theo dõi phiên quảng cáo do bạn chủ động bắt đầu. " +
                            "Ứng dụng chỉ phân tích màn hình và thông báo trạng thái; không tự tạo lượt xem, " +
                            "không click quảng cáo và không tự đóng quảng cáo."
                        )
                        Button(
                            onClick = { requestCapture() },
                            enabled = !running,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (running) "Đang theo dõi màn hình..." else "Bắt đầu theo dõi màn hình")
                        }
                        OutlinedButton(
                            onClick = {
                                stopService(Intent(this@MainActivity, ScreenCaptureService::class.java))
                                isRunningState.value = false
                            },
                            enabled = running,
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("Dừng theo dõi") }
                        Text(
                            if (running) "Trạng thái: mở thông báo Reward Assistant để xem kết quả OCR."
                            else "Trạng thái: chưa bật theo dõi."
                        )
                    }
                }
            }
        }
    }

    private fun requestCapture() {
        val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        captureLauncher.launch(manager.createScreenCaptureIntent())
    }
}
`;

    const captureServiceMvp1 = `package com.rewardassistant.capture

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.DisplayMetrics
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.util.concurrent.atomic.AtomicBoolean

class ScreenCaptureService : Service() {
    companion object {
        const val ACTION_START = "com.rewardassistant.START_CAPTURE"
        const val EXTRA_RESULT_CODE = "result_code"
        const val EXTRA_DATA = "result_data"
        private const val CHANNEL_ID = "capture_status"
        private const val NOTIFICATION_ID = 101
    }

    private var projection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var workerThread: HandlerThread? = null
    private var worker: Handler? = null
    private val processing = AtomicBoolean(false)
    private val recognizer by lazy {
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_START) {
            val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            } else {
                0
            }
            ServiceCompat.startForeground(
                this,
                NOTIFICATION_ID,
                notification("Đang chuẩn bị cấp quyền chụp màn hình"),
                fgType
            )
            val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
            val data = if (Build.VERSION.SDK_INT >= 33) {
                intent.getParcelableExtra(EXTRA_DATA, Intent::class.java)
            } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(EXTRA_DATA)
            }
            if (resultCode == Activity.RESULT_OK && data != null) startProjection(resultCode, data)
            else stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun startProjection(resultCode: Int, data: Intent) {
        try {
            val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = manager.getMediaProjection(resultCode, data)
            val windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
            val density = resources.displayMetrics.densityDpi
            val (width, height) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val bounds = windowManager.currentWindowMetrics.bounds
                bounds.width() to bounds.height()
            } else {
                val metrics = DisplayMetrics()
                @Suppress("DEPRECATION")
                windowManager.defaultDisplay.getRealMetrics(metrics)
                metrics.widthPixels to metrics.heightPixels
            }

            workerThread = HandlerThread("RewardAssistantOCR").also { it.start() }
            worker = Handler(workerThread!!.looper)
            imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
            imageReader!!.setOnImageAvailableListener({ reader ->
                val image = reader.acquireLatestImage() ?: return@setOnImageAvailableListener
                if (processing.compareAndSet(false, true)) {
                    worker?.post {
                        try {
                            analyze(image)
                        } finally {
                            image.close()
                            processing.set(false)
                        }
                    } ?: run {
                        image.close()
                        processing.set(false)
                    }
                } else {
                    image.close()
                }
            }, worker)

            projection?.registerCallback(object : MediaProjection.Callback() {
                override fun onStop() {
                    stopCapture()
                    stopSelf()
                }
            }, worker)

            virtualDisplay = projection?.createVirtualDisplay(
                "RewardAssistantDisplay", width, height, density,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                imageReader!!.surface, null, worker
            )
            updateNotification("Đang theo dõi màn hình • OCR hoạt động")
        } catch (e: Exception) {
            updateNotification("Không thể bắt đầu: \${e.javaClass.simpleName}")
            stopCapture()
            stopSelf()
        }
    }

    private fun analyze(image: Image) {
        val bitmap = imageToBitmap(image) ?: return
        val input = InputImage.fromBitmap(bitmap, 0)
        recognizer.process(input)
            .addOnSuccessListener { result ->
                val text = result.text.lineSequence()
                    .map { it.trim() }
                    .filter { it.isNotBlank() }
                    .take(5)
                    .joinToString(" • ")
                    .take(180)
                if (text.isNotBlank()) updateNotification("Đã đọc màn hình: $text")
            }
            .addOnFailureListener { updateNotification("OCR gặp lỗi; vẫn đang theo dõi") }
            .addOnCompleteListener { bitmap.recycle() }
    }

    private fun imageToBitmap(image: Image): Bitmap? {
        val plane = image.planes.firstOrNull() ?: return null
        val buffer = plane.buffer
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        val rowPadding = rowStride - pixelStride * image.width
        val paddedWidth = image.width + rowPadding / pixelStride
        val padded = Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        buffer.rewind()
        padded.copyPixelsFromBuffer(buffer)
        val cropped = Bitmap.createBitmap(padded, 0, 0, image.width, image.height)
        padded.recycle()
        return cropped
    }

    private fun stopCapture() {
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.close()
        imageReader = null
        projection?.stop()
        projection = null
        workerThread?.quitSafely()
        workerThread = null
        worker = null
    }

    private fun notification(message: String): Notification {
        createChannel()
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("Reward Assistant")
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setOngoing(true)
            .build()
    }

    private fun updateNotification(message: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.notify(NOTIFICATION_ID, notification(message))
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val channel = NotificationChannel(
                CHANNEL_ID, "Screen monitoring", NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        stopCapture()
        recognizer.close()
        super.onDestroy()
    }
}
`;

    const readmeMvp1 = `# Reward Assistant 0.1.0

Android native MVP for user-supervised rewarded-ad session observation.

## What this MVP does
- Requests Android MediaProjection permission explicitly.
- Runs a foreground \`mediaProjection\` service.
- Captures screen frames locally.
- Runs ML Kit text recognition on frames.
- Shows a short OCR summary in the persistent notification.

## What it deliberately does not do
- Does not automatically initiate ad views.
- Does not click ads, close buttons, or reward buttons.
- Does not bypass ad SDK controls or generate artificial impressions.
- Does not claim a reward was granted based only on elapsed time.

## Build
1. Open this folder in Android Studio.
2. Install Android SDK Platform 36 and use JDK 17.
3. Sync Gradle.
4. Build > Build Bundle(s) / APK(s) > Build APK(s).
5. Install \`app/build/outputs/apk/debug/app-debug.apk\`.
`;

    return [
      {
        path: 'settings.gradle.kts',
        language: 'kotlin',
        description: 'Cấu hình repositories Google/MavenCentral và module :app',
        content: settingsGradle,
      },
      {
        path: 'build.gradle.kts',
        language: 'kotlin',
        description: 'Khai báo AGP 8.13.2 và Kotlin 2.2.21 + Compose plugin',
        content: rootBuildGradle,
      },
      {
        path: 'gradle.properties',
        language: 'properties',
        description: 'Cấu hình JVM heap 3GB và AndroidX',
        content: gradleProperties,
      },
      {
        path: 'app/build.gradle.kts',
        language: 'kotlin',
        description: 'Cấu hình SDK 36, minSdk 26, Compose BOM và ML Kit Text Recognition',
        content: appBuildGradle,
      },
      {
        path: 'app/src/main/AndroidManifest.xml',
        language: 'xml',
        description: 'Khai báo quyền Android 15 FOREGROUND_SERVICE_MEDIA_PROJECTION và POST_NOTIFICATIONS',
        content: manifestXml,
      },
      {
        path: 'app/src/main/java/com/rewardassistant/MainActivity.kt',
        language: 'kotlin',
        description: 'Compose UI xin quyền MediaProjection và điều khiển Service',
        fixNote: 'Đã sửa lỗi biến running không cập nhật khi cấp quyền thành công trong bản scaffold gốc.',
        content: mainActivityMvp1,
      },
      {
        path: 'app/src/main/java/com/rewardassistant/capture/ScreenCaptureService.kt',
        language: 'kotlin',
        description: 'Foreground Service chụp VirtualDisplay và chạy ML Kit OCR',
        fixNote: 'Đã xóa import com.rewardassistant.R dư thừa gây lỗi biên dịch khi chưa có resource.',
        content: captureServiceMvp1,
      },
      {
        path: 'build-apk.sh',
        language: 'bash',
        description: 'Script Ubuntu tự kiểm tra JDK 17, tạo Gradle Wrapper 8.13 và build APK',
        content: buildApkSh,
      },
      {
        path: '.github/workflows/build-apk.yml',
        language: 'yaml',
        description: 'GitHub Actions tự biên dịch và xuất artifact app-debug.apk trên cloud',
        content: githubActionYml,
      },
      {
        path: 'README.md',
        language: 'markdown',
        description: 'Hướng dẫn build APK trên Ubuntu và ghi chú Xiaomi HyperOS',
        content: readmeMvp1,
      },
    ];
  }

  // Suite 0.4: Includes AdStateDetector.kt, SessionManager.kt, GameProfiles.kt, and integrated Service + Compose UI
  const activeProfiles = profiles.filter((p) => p.enabled);
  const profilesKotlinList = activeProfiles
    .map(
      (p) => `        GameProfile(
            id = "${p.id}",
            name = "${p.name.replace(/"/g, '\\"')}",
            packageName = "${p.packageName}",
            expectedAdSeconds = ${p.expectedAdSeconds},
            rewardKeywords = ${kotlinStringList(p.rewardKeywords)},
            closeKeywords = ${kotlinStringList(p.closeKeywords)},
            countdownKeywords = ${kotlinStringList(p.countdownKeywords)}
        )`
    )
    .join(',\n');

  const gameProfilesKt = `package com.rewardassistant.model

data class GameProfile(
    val id: String,
    val name: String,
    val packageName: String,
    val expectedAdSeconds: Int,
    val rewardKeywords: List<String>,
    val closeKeywords: List<String>,
    val countdownKeywords: List<String>
)

object GameProfileRegistry {
    val profiles: List<GameProfile> = listOf(
${profilesKotlinList || `        GameProfile(
            id = "default",
            name = "Generic Rewarded Game",
            packageName = "com.example.game",
            expectedAdSeconds = 30,
            rewardKeywords = listOf("reward granted", "đã nhận thưởng", "claim"),
            closeKeywords = listOf("×", "close", "đóng", "skip"),
            countdownKeywords = listOf("reward in", "còn lại", "giây")
        )`}
    )

    fun defaultProfile(): GameProfile = profiles.first()
}
`;

  const adStateDetectorKt = `package com.rewardassistant.detector

import com.rewardassistant.model.GameProfile

enum class AdState {
    IDLE,
    GAME_ACTIVE,
    AD_PLAYING,
    AD_COUNTDOWN,
    AD_END_CARD,
    CLOSE_READY,
    REWARD_CONFIRMED
}

data class AdDetectionResult(
    val state: AdState,
    val remainingSeconds: Int?,
    val summary: String,
    val notificationText: String,
    val matchedRules: List<String>
)

class AdStateDetector {
    private val adMarkers = listOf(
        "sponsored", "quảng cáo", "unity ads", "applovin",
        "admob", "ironsource", "vungle", "google play",
        "install", "tải ngay", "get it now", "playable"
    )

    private val countdownRegexes = listOf(
        Regex("reward\\\\s*(?:in|after)\\\\s*(\\\\d{1,2})\\\\s*(?:s|sec|giây)?", RegexOption.IGNORE_CASE),
        Regex("còn\\\\s*(?:lại)?\\\\s*(\\\\d{1,2})\\\\s*(?:s|giây)", RegexOption.IGNORE_CASE),
        Regex("(\\\\d{1,2})\\\\s*(?:s|sec|giây)\\\\s*(?:left|remaining|nữa)", RegexOption.IGNORE_CASE),
        Regex("\\\\b(\\\\d{1,2})\\\\s*s\\\\b", RegexOption.IGNORE_CASE)
    )

    fun analyze(rawText: String, profile: GameProfile): AdDetectionResult {
        val lines = rawText.lineSequence()
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .toList()

        if (lines.isEmpty()) {
            return AdDetectionResult(
                state = AdState.IDLE,
                remainingSeconds = null,
                summary = "",
                notificationText = "Đang theo dõi màn hình • Chờ văn bản OCR",
                matchedRules = emptyList()
            )
        }

        val normalized = lines.joinToString("\\n").lowercase()
        val matched = mutableListOf<String>()

        var remainingSeconds: Int? = null
        for (regex in countdownRegexes) {
            val found = regex.find(normalized)?.groupValues?.getOrNull(1)?.toIntOrNull()
            if (found != null && found in 1..90) {
                remainingSeconds = found
                matched += "Countdown(\${found}s)"
                break
            }
        }

        val closeDetected = profile.closeKeywords.any { kw ->
            val clean = kw.trim().lowercase()
            clean.isNotEmpty() && (lines.any { it.lowercase() == clean } || (clean.length > 1 && normalized.contains(clean)))
        }
        if (closeDetected) matched += "CloseCue"

        val rewardDetected = profile.rewardKeywords.any { kw ->
            val clean = kw.trim().lowercase()
            clean.isNotEmpty() && normalized.contains(clean)
        }
        if (rewardDetected) matched += "RewardCue"

        val hasAdMarker = adMarkers.any { normalized.contains(it) }
        if (hasAdMarker) matched += "AdMarker"

        val hasGameMarker = normalized.contains(profile.name.lowercase()) ||
            normalized.contains("tiếp tục chơi") ||
            normalized.contains("bắt đầu")

        val state = when {
            rewardDetected && hasGameMarker && !hasAdMarker && !closeDetected -> AdState.REWARD_CONFIRMED
            closeDetected && (remainingSeconds == null || remainingSeconds == 0) -> AdState.CLOSE_READY
            remainingSeconds != null && remainingSeconds > 0 -> AdState.AD_COUNTDOWN
            (rewardDetected || normalized.contains("playable")) && hasAdMarker -> AdState.AD_END_CARD
            hasAdMarker -> AdState.AD_PLAYING
            hasGameMarker -> AdState.GAME_ACTIVE
            else -> AdState.AD_PLAYING
        }

        val summary = lines.take(4).joinToString(" • ").take(140)
        val notification = when (state) {
            AdState.IDLE -> "Đang chờ khung hình từ MediaProjection"
            AdState.GAME_ACTIVE -> "[\${profile.name}] Trong game • $summary"
            AdState.AD_PLAYING -> "Phát hiện quảng cáo • $summary"
            AdState.AD_COUNTDOWN -> "Quảng cáo còn \${remainingSeconds ?: "?"}s • Chờ đủ điều kiện"
            AdState.AD_END_CARD -> "Quảng cáo tới màn hình kết thúc • Chờ nút đóng"
            AdState.CLOSE_READY -> "Nút đóng sẵn sàng (×) • Bạn có thể tự đóng quảng cáo"
            AdState.REWARD_CONFIRMED -> "Thấy dấu hiệu nhận thưởng • Xác nhận thủ công trong app"
        }

        return AdDetectionResult(
            state = state,
            remainingSeconds = remainingSeconds,
            summary = summary,
            notificationText = notification,
            matchedRules = matched
        )
    }
}
`;

  const sessionManagerKt = `package com.rewardassistant.session

import com.rewardassistant.detector.AdDetectionResult
import com.rewardassistant.detector.AdState
import com.rewardassistant.model.GameProfile
import com.rewardassistant.model.GameProfileRegistry
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class SessionLogEntry(
    val timestamp: String,
    val gameName: String,
    val durationSeconds: Long,
    val finalState: AdState,
    val rewardConfirmed: Boolean,
    val ocrSummary: String
)

data class SessionSnapshot(
    val isCapturing: Boolean = false,
    val activeProfile: GameProfile = GameProfileRegistry.defaultProfile(),
    val currentState: AdState = AdState.IDLE,
    val remainingSeconds: Int? = null,
    val adElapsedSeconds: Long = 0L,
    val lastOcrSummary: String = "",
    val history: List<SessionLogEntry> = emptyList()
)

object SessionManager {
    private val _state = MutableStateFlow(SessionSnapshot())
    val state: StateFlow<SessionSnapshot> = _state.asStateFlow()

    private var adStartedAtMs: Long? = null
    private val timeFormat = SimpleDateFormat("HH:mm:ss", Locale.getDefault())

    fun setCaptureRunning(running: Boolean) {
        if (!running) adStartedAtMs = null
        _state.value = _state.value.copy(
            isCapturing = running,
            currentState = if (running) _state.value.currentState else AdState.IDLE,
            adElapsedSeconds = if (running) _state.value.adElapsedSeconds else 0L
        )
    }

    fun selectProfile(profile: GameProfile) {
        _state.value = _state.value.copy(activeProfile = profile)
    }

    fun onDetection(result: AdDetectionResult) {
        val isAdState = result.state in setOf(
            AdState.AD_PLAYING,
            AdState.AD_COUNTDOWN,
            AdState.AD_END_CARD,
            AdState.CLOSE_READY
        )
        if (isAdState && adStartedAtMs == null) {
            adStartedAtMs = System.currentTimeMillis()
        }
        val elapsed = adStartedAtMs?.let { (System.currentTimeMillis() - it) / 1000L } ?: 0L
        _state.value = _state.value.copy(
            currentState = result.state,
            remainingSeconds = result.remainingSeconds,
            adElapsedSeconds = elapsed,
            lastOcrSummary = result.summary
        )
    }

    fun confirmManualOutcome(rewardConfirmed: Boolean) {
        val current = _state.value
        val entry = SessionLogEntry(
            timestamp = timeFormat.format(Date()),
            gameName = current.activeProfile.name,
            durationSeconds = current.adElapsedSeconds,
            finalState = current.currentState,
            rewardConfirmed = rewardConfirmed,
            ocrSummary = current.lastOcrSummary.ifBlank { "Thủ công" }
        )
        adStartedAtMs = null
        _state.value = current.copy(
            adElapsedSeconds = 0L,
            history = listOf(entry) + current.history.take(49)
        )
    }
}
`;

  const captureServiceSuite = `package com.rewardassistant.capture

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.DisplayMetrics
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.rewardassistant.detector.AdStateDetector
import com.rewardassistant.session.SessionManager
import java.util.concurrent.atomic.AtomicBoolean

class ScreenCaptureService : Service() {
    companion object {
        const val ACTION_START = "com.rewardassistant.START_CAPTURE"
        const val EXTRA_RESULT_CODE = "result_code"
        const val EXTRA_DATA = "result_data"
        private const val CHANNEL_ID = "capture_status"
        private const val NOTIFICATION_ID = 101
    }

    private var projection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var workerThread: HandlerThread? = null
    private var worker: Handler? = null
    private val processing = AtomicBoolean(false)
    private val detector = AdStateDetector()
    private val recognizer by lazy {
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_START) {
            val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            } else {
                0
            }
            ServiceCompat.startForeground(
                this,
                NOTIFICATION_ID,
                notification("Đang chuẩn bị cấp quyền chụp màn hình"),
                fgType
            )
            val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
            val data = if (Build.VERSION.SDK_INT >= 33) {
                intent.getParcelableExtra(EXTRA_DATA, Intent::class.java)
            } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(EXTRA_DATA)
            }
            if (resultCode == Activity.RESULT_OK && data != null) {
                startProjection(resultCode, data)
            } else {
                stopSelf()
            }
        }
        return START_NOT_STICKY
    }

    private fun startProjection(resultCode: Int, data: Intent) {
        try {
            val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = manager.getMediaProjection(resultCode, data)
            val windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
            val density = resources.displayMetrics.densityDpi
            val (width, height) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val bounds = windowManager.currentWindowMetrics.bounds
                bounds.width() to bounds.height()
            } else {
                val metrics = DisplayMetrics()
                @Suppress("DEPRECATION")
                windowManager.defaultDisplay.getRealMetrics(metrics)
                metrics.widthPixels to metrics.heightPixels
            }

            workerThread = HandlerThread("RewardAssistantOCR").also { it.start() }
            worker = Handler(workerThread!!.looper)
            imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
            imageReader!!.setOnImageAvailableListener({ reader ->
                val image = reader.acquireLatestImage() ?: return@setOnImageAvailableListener
                if (processing.compareAndSet(false, true)) {
                    worker?.post {
                        try {
                            analyze(image)
                        } finally {
                            image.close()
                            processing.set(false)
                        }
                    } ?: run {
                        image.close()
                        processing.set(false)
                    }
                } else {
                    image.close()
                }
            }, worker)

            projection?.registerCallback(object : MediaProjection.Callback() {
                override fun onStop() {
                    stopCapture()
                    stopSelf()
                }
            }, worker)

            virtualDisplay = projection?.createVirtualDisplay(
                "RewardAssistantDisplay", width, height, density,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                imageReader!!.surface, null, worker
            )
            SessionManager.setCaptureRunning(true)
            updateNotification("Đang theo dõi màn hình • AdStateDetector sẵn sàng")
        } catch (e: Exception) {
            updateNotification("Không thể bắt đầu: \${e.javaClass.simpleName}")
            stopCapture()
            stopSelf()
        }
    }

    private fun analyze(image: Image) {
        val bitmap = imageToBitmap(image) ?: return
        val input = InputImage.fromBitmap(bitmap, 0)
        recognizer.process(input)
            .addOnSuccessListener { result ->
                val profile = SessionManager.state.value.activeProfile
                val detection = detector.analyze(result.text, profile)
                SessionManager.onDetection(detection)
                updateNotification(detection.notificationText)
            }
            .addOnFailureListener {
                updateNotification("OCR gặp lỗi; vẫn đang theo dõi")
            }
            .addOnCompleteListener {
                bitmap.recycle()
            }
    }

    private fun imageToBitmap(image: Image): Bitmap? {
        val plane = image.planes.firstOrNull() ?: return null
        val buffer = plane.buffer
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        val rowPadding = rowStride - pixelStride * image.width
        val paddedWidth = image.width + rowPadding / pixelStride
        val padded = Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        buffer.rewind()
        padded.copyPixelsFromBuffer(buffer)
        val cropped = Bitmap.createBitmap(padded, 0, 0, image.width, image.height)
        padded.recycle()
        return cropped
    }

    private fun stopCapture() {
        SessionManager.setCaptureRunning(false)
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.close()
        imageReader = null
        projection?.stop()
        projection = null
        workerThread?.quitSafely()
        workerThread = null
        worker = null
    }

    private fun notification(message: String): Notification {
        createChannel()
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("Reward Assistant")
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setOngoing(true)
            .build()
    }

    private fun updateNotification(message: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.notify(NOTIFICATION_ID, notification(message))
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val channel = NotificationChannel(
                CHANNEL_ID, "Screen monitoring", NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        stopCapture()
        recognizer.close()
        super.onDestroy()
    }
}
`;

  const mainActivitySuite = `package com.rewardassistant

import android.Manifest
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.rewardassistant.capture.ScreenCaptureService
import com.rewardassistant.model.GameProfileRegistry
import com.rewardassistant.session.SessionManager

class MainActivity : ComponentActivity() {
    private val captureLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            if (result.resultCode == RESULT_OK && result.data != null) {
                val serviceIntent = Intent(this, ScreenCaptureService::class.java).apply {
                    action = ScreenCaptureService.ACTION_START
                    putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                    putExtra(ScreenCaptureService.EXTRA_DATA, result.data)
                }
                ContextCompat.startForegroundService(this, serviceIntent)
            }
        }

    private val notificationPermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) {
            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        setContent {
            MaterialTheme {
                val snapshot by SessionManager.state.collectAsState()
                Surface(Modifier.fillMaxSize()) {
                    Column(
                        Modifier.padding(20.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text("Reward Assistant", style = MaterialTheme.typography.headlineMedium)
                        Text("0.4.0 • ${targetOsLabel} • \${snapshot.activeProfile.name}")
                        Text(
                            "Theo dõi phiên quảng cáo do bạn chủ động bắt đầu. Không tự tạo lượt xem, " +
                            "không click quảng cáo và không tự đóng quảng cáo."
                        )

                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            GameProfileRegistry.profiles.forEach { profile ->
                                FilterChip(
                                    selected = snapshot.activeProfile.id == profile.id,
                                    onClick = { SessionManager.selectProfile(profile) },
                                    label = { Text(profile.name) }
                                )
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { requestCapture() },
                                enabled = !snapshot.isCapturing,
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(if (snapshot.isCapturing) "Đang theo dõi" else "Bắt đầu theo dõi")
                            }
                            OutlinedButton(
                                onClick = {
                                    stopService(Intent(this@MainActivity, ScreenCaptureService::class.java))
                                },
                                enabled = snapshot.isCapturing,
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("Dừng")
                            }
                        }

                        HorizontalDivider()
                        Text("Trạng thái hiện tại: \${snapshot.currentState.name} (\${snapshot.adElapsedSeconds}s)")
                        if (snapshot.lastOcrSummary.isNotBlank()) {
                            Text("OCR gần nhất: \${snapshot.lastOcrSummary}", style = MaterialTheme.typography.bodySmall)
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { SessionManager.confirmManualOutcome(true) },
                                modifier = Modifier.weight(1f)
                            ) { Text("Xác nhận đã nhận thưởng") }
                            OutlinedButton(
                                onClick = { SessionManager.confirmManualOutcome(false) },
                                modifier = Modifier.weight(1f)
                            ) { Text("Chưa nhận / Bỏ qua") }
                        }

                        Text("Lịch sử xác nhận (\${snapshot.history.size})", style = MaterialTheme.typography.titleSmall)
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(snapshot.history) { item ->
                                Text(
                                    "\${item.timestamp} • \${item.gameName} • \${item.durationSeconds}s • " +
                                    if (item.rewardConfirmed) "Đã nhận" else "Chưa nhận",
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    private fun requestCapture() {
        val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        captureLauncher.launch(manager.createScreenCaptureIntent())
    }
}
`;

  const readmeSuite = `# Reward Assistant 0.4.0

Full Android native suite (MVP 0.1 → 0.4) exported from Reward Assistant Studio.

## Included Modules
- **ScreenCaptureService.kt**: Android 15 \`mediaProjection\` foreground service + ML Kit OCR worker.
- **AdStateDetector.kt**: Deterministic classifier for \`GAME_ACTIVE\`, \`AD_PLAYING\`, \`AD_COUNTDOWN\`, \`AD_END_CARD\`, \`CLOSE_READY\`, and \`REWARD_CONFIRMED\`.
- **SessionManager.kt**: Live \`StateFlow\` session tracking, ad timer, and manual reward confirmation log.
- **GameProfiles.kt**: Custom game keyword profiles exported directly from your Studio configuration.
- **MainActivity.kt**: Jetpack Compose control panel with multi-game selector and manual confirmation buttons.

## Build on Ubuntu
1. Unzip and run \`gradle wrapper --gradle-version 8.13\` if \`gradlew\` is not present.
2. Open in Android Studio with JDK 17 and Android SDK Platform 36.
3. Run \`./gradlew assembleDebug\` and install \`app/build/outputs/apk/debug/app-debug.apk\`.
`;

  return [
    {
      path: 'settings.gradle.kts',
      language: 'kotlin',
      description: 'Cấu hình repositories Google/MavenCentral và module :app',
      content: settingsGradle,
    },
    {
      path: 'build.gradle.kts',
      language: 'kotlin',
      description: 'AGP 8.13.2 + Kotlin 2.2.21 + Compose Compiler plugin',
      content: rootBuildGradle,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      description: 'JVM heap 3GB và AndroidX flags',
      content: gradleProperties,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'kotlin',
      description: 'Cấu hình SDK 36, minSdk 26, Compose BOM 2025.10.00 và ML Kit',
      content: appBuildGradle,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      description: 'Quyền Android 15 mediaProjection foreground service & thông báo',
      content: manifestXml,
    },
    {
      path: 'app/src/main/java/com/rewardassistant/model/GameProfiles.kt',
      language: 'kotlin',
      description: `Danh sách ${activeProfiles.length} cấu hình Game được sinh tự động từ Studio`,
      content: gameProfilesKt,
    },
    {
      path: 'app/src/main/java/com/rewardassistant/detector/AdStateDetector.kt',
      language: 'kotlin',
      description: 'Bộ phân loại trạng thái quảng cáo & trích xuất bộ đếm ngược từ OCR',
      content: adStateDetectorKt,
    },
    {
      path: 'app/src/main/java/com/rewardassistant/session/SessionManager.kt',
      language: 'kotlin',
      description: 'Theo dõi thời gian phiên, StateFlow và xác nhận nhận thưởng thủ công',
      content: sessionManagerKt,
    },
    {
      path: 'app/src/main/java/com/rewardassistant/capture/ScreenCaptureService.kt',
      language: 'kotlin',
      description: 'Foreground Service nối ML Kit OCR → AdStateDetector → SessionManager → Notification',
      content: captureServiceSuite,
    },
    {
      path: 'app/src/main/java/com/rewardassistant/MainActivity.kt',
      language: 'kotlin',
      description: 'Compose Dashboard chọn game, theo dõi trạng thái trực tiếp và xác nhận thủ công',
      content: mainActivitySuite,
    },
    {
      path: 'build-apk.sh',
      language: 'bash',
      description: 'Script Ubuntu tự kiểm tra JDK 17, tạo Gradle Wrapper 8.13 và build APK',
      content: buildApkSh,
    },
    {
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      description: 'GitHub Actions tự biên dịch và xuất artifact app-debug.apk trên cloud',
      content: githubActionYml,
    },
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Tài liệu kiến trúc & hướng dẫn build trên Ubuntu / Xiaomi Android 15',
      content: readmeSuite,
    },
  ];
}
