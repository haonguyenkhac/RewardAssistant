package com.rewardassistant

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
                        Text("0.4.0 • Xiaomi / Android 13 (API 33) • ${snapshot.activeProfile.name}")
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
                        Text("Trạng thái hiện tại: ${snapshot.currentState.name} (${snapshot.adElapsedSeconds}s)")
                        if (snapshot.lastOcrSummary.isNotBlank()) {
                            Text("OCR gần nhất: ${snapshot.lastOcrSummary}", style = MaterialTheme.typography.bodySmall)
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

                        Text("Lịch sử xác nhận (${snapshot.history.size})", style = MaterialTheme.typography.titleSmall)
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(snapshot.history) { item ->
                                Text(
                                    "${item.timestamp} • ${item.gameName} • ${item.durationSeconds}s • " +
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
