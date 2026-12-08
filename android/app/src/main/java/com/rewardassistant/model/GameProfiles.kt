package com.rewardassistant.model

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
        GameProfile(
            id = "game-idle-miner",
            name = "Idle Miner Tycoon",
            packageName = "com.fluffyfairygames.idleminertycoon",
            expectedAdSeconds = 30,
            rewardKeywords = listOf("reward granted", "đã nhận thưởng", "2x boost", "nhận x2", "collect"),
            closeKeywords = listOf("×", "close", "đóng", "skip", "bỏ qua", "no thanks"),
            countdownKeywords = listOf("reward in", "còn lại", "giây", "sec")
        ),
        GameProfile(
            id = "game-archero-2",
            name = "Archero 2",
            packageName = "com.habby.archero2",
            expectedAdSeconds = 30,
            rewardKeywords = listOf("reward earned", "đã cấp thưởng", "claim", "nhận ngay", "revive"),
            closeKeywords = listOf("×", "[x]", "close", "done", "đóng quảng cáo"),
            countdownKeywords = listOf("seconds left", "s remaining", "giây nữa")
        ),
        GameProfile(
            id = "game-subway",
            name = "Subway Surfers",
            packageName = "com.kiloo.subwaysurf",
            expectedAdSeconds = 25,
            rewardKeywords = listOf("double coins", "keys added", "reward unlocked", "đã nhận chìa khóa"),
            closeKeywords = listOf("×", "skip video", "close ad", "đóng"),
            countdownKeywords = listOf("reward in", "giây", "s")
        )
    )

    fun defaultProfile(): GameProfile = profiles.first()
}
