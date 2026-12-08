package com.rewardassistant.detector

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
        Regex("""reward\s*(?:in|after)\s*(\d{1,2})\s*(?:s|sec|giây)?""", RegexOption.IGNORE_CASE),
        Regex("""còn\s*(?:lại)?\s*(\d{1,2})\s*(?:s|giây)""", RegexOption.IGNORE_CASE),
        Regex("""(\d{1,2})\s*(?:s|sec|giây)\s*(?:left|remaining|nữa)""", RegexOption.IGNORE_CASE),
        Regex("""\b(\d{1,2})\s*s\b""", RegexOption.IGNORE_CASE)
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

        val normalized = lines.joinToString("\n").lowercase()
        val matched = mutableListOf<String>()

        var remainingSeconds: Int? = null
        for (regex in countdownRegexes) {
            val found = regex.find(normalized)?.groupValues?.getOrNull(1)?.toIntOrNull()
            if (found != null && found in 1..90) {
                remainingSeconds = found
                matched += "Countdown(${found}s)"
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
            AdState.GAME_ACTIVE -> "[${profile.name}] Trong game • $summary"
            AdState.AD_PLAYING -> "Phát hiện quảng cáo • $summary"
            AdState.AD_COUNTDOWN -> "Quảng cáo còn ${remainingSeconds ?: "?"}s • Chờ đủ điều kiện"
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
