package com.rewardassistant.session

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
