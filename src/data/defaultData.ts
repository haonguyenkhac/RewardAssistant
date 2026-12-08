import { GameProfile, ScenarioPreset, SessionRecord } from '../types/reward';

export const DEFAULT_GAME_PROFILES: GameProfile[] = [
  {
    id: 'game-idle-miner',
    name: 'Idle Miner Tycoon',
    packageName: 'com.fluffyfairygames.idleminertycoon',
    adNetworkHint: 'AppLovin / Unity Ads',
    expectedAdSeconds: 30,
    rewardKeywords: ['reward granted', 'đã nhận thưởng', '2x boost', 'nhận x2', 'collect'],
    closeKeywords: ['×', 'close', 'đóng', 'skip', 'bỏ qua', 'no thanks'],
    countdownKeywords: ['reward in', 'còn lại', 'giây', 'sec'],
    enabled: true,
  },
  {
    id: 'game-archero-2',
    name: 'Archero 2',
    packageName: 'com.habby.archero2',
    adNetworkHint: 'ironSource / AdMob',
    expectedAdSeconds: 30,
    rewardKeywords: ['reward earned', 'đã cấp thưởng', 'claim', 'nhận ngay', 'revive'],
    closeKeywords: ['×', '[x]', 'close', 'done', 'đóng quảng cáo'],
    countdownKeywords: ['seconds left', 's remaining', 'giây nữa'],
    enabled: true,
  },
  {
    id: 'game-subway',
    name: 'Subway Surfers',
    packageName: 'com.kiloo.subwaysurf',
    adNetworkHint: 'AdMob / Vungle',
    expectedAdSeconds: 25,
    rewardKeywords: ['double coins', 'keys added', 'reward unlocked', 'đã nhận chìa khóa'],
    closeKeywords: ['×', 'skip video', 'close ad', 'đóng'],
    countdownKeywords: ['reward in', 'giây', 's'],
    enabled: true,
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'scene-game',
    label: '1. Trong Game',
    stageLabel: 'Màn hình game chờ xem quảng cáo',
    elapsedHintSeconds: 0,
    ocrText: 'IDLE MINER\nKhu mỏ cấp 14\nXem quảng cáo để nhận x2 trong 4 giờ\nBẮT ĐẦU',
    screenHeadline: 'Màn hình Game chính',
    screenSubline: 'Người dùng chuẩn bị bấm xem quảng cáo thưởng',
    hasCloseButton: false,
  },
  {
    id: 'scene-ad-countdown',
    label: '2. Đang đếm ngược',
    stageLabel: 'Video quảng cáo đang phát (24s)',
    elapsedHintSeconds: 6,
    ocrText: 'Sponsored • Unity Ads\nReward in 24s\nMerge Kingdoms RPG\nInstall now on Google Play',
    screenHeadline: 'Merge Kingdoms RPG',
    screenSubline: 'Quảng cáo video · Còn lại 24 giây để đủ điều kiện thưởng',
    hasCloseButton: false,
  },
  {
    id: 'scene-end-card',
    label: '3. Màn hình kết thúc',
    stageLabel: 'Playable End-Card (đã hết đếm ngược)',
    elapsedHintSeconds: 30,
    ocrText: 'Reward Granted\nPlayable Demo Ready\nInstall Merge Kingdoms\nGET IT NOW',
    screenHeadline: 'End-Card tương tác',
    screenSubline: 'Video đã kết thúc, chờ nút đóng xuất hiện rõ',
    hasCloseButton: false,
  },
  {
    id: 'scene-close-ready',
    label: '4. Nút đóng sẵn sàng',
    stageLabel: 'Phát hiện nút đóng (×) trên góc màn hình',
    elapsedHintSeconds: 32,
    ocrText: '×\nReward Granted\nMerge Kingdoms RPG\nClose Ad • Install',
    screenHeadline: 'Nút đóng (×) đã hiển thị',
    screenSubline: 'Người dùng có thể tự bấm đóng để quay lại game',
    hasCloseButton: true,
    closeLabel: '×',
  },
  {
    id: 'scene-reward-confirmed',
    label: '5. Xác nhận thưởng',
    stageLabel: 'Quay lại game & hiện thông báo cộng thưởng',
    elapsedHintSeconds: 35,
    ocrText: 'IDLE MINER\nĐã nhận thưởng 2x Boost!\nCollect +50 Gems\nTiếp tục chơi',
    screenHeadline: 'Đã quay lại Game',
    screenSubline: 'OCR thấy thông báo cộng thưởng — sẵn sàng xác nhận thủ công',
    hasCloseButton: false,
  },
];

export const INITIAL_SESSION_HISTORY: SessionRecord[] = [
  {
    id: 'sess-104',
    timestamp: '2026-12-08 01:18:42',
    gameId: 'game-idle-miner',
    gameName: 'Idle Miner Tycoon',
    packageName: 'com.fluffyfairygames.idleminertycoon',
    durationSeconds: 33,
    finalState: 'REWARD_CONFIRMED',
    confirmationStatus: 'CONFIRMED',
    ocrSnapshot: 'Đã nhận thưởng 2x Boost! • Collect +50 Gems',
    notes: 'Đóng quảng cáo thủ công sau khi thấy dấu × ở giây 31.',
  },
  {
    id: 'sess-103',
    timestamp: '2026-12-08 01:04:15',
    gameId: 'game-archero-2',
    gameName: 'Archero 2',
    packageName: 'com.habby.archero2',
    durationSeconds: 31,
    finalState: 'CLOSE_READY',
    confirmationStatus: 'CONFIRMED',
    ocrSnapshot: '× • Reward Earned • Close Ad',
    notes: 'Xác nhận thủ công sau khi quay lại sảnh game.',
  },
  {
    id: 'sess-102',
    timestamp: '2026-12-08 00:49:08',
    gameId: 'game-subway',
    gameName: 'Subway Surfers',
    packageName: 'com.kiloo.subwaysurf',
    durationSeconds: 12,
    finalState: 'AD_COUNTDOWN',
    confirmationStatus: 'SKIPPED',
    ocrSnapshot: 'Reward in 18s • Sponsored',
    notes: 'Người dùng chủ động thoát sớm trước khi hết bộ đếm.',
  },
];

export interface ChecklistItem {
  id: string;
  phase: 'Ubuntu & Gradle' | 'Xiaomi Android 13 (MIUI 14 / HyperOS)';
  title: string;
  detail: string;
  command?: string;
}

export const XIAOMI_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'chk-1',
    phase: 'Ubuntu & Gradle',
    title: 'Giải nén project và kiểm tra JDK 17',
    detail: 'Android Gradle Plugin 8.13.2 và Kotlin 2.2.21 yêu cầu Java 17 khi sync và build.',
    command: 'unzip RewardAssistant-Suite-0.4.0.zip && cd RewardAssistant && java -version',
  },
  {
    id: 'chk-2',
    phase: 'Ubuntu & Gradle',
    title: 'Tạo Gradle Wrapper 8.13 (nếu chưa có gradlew)',
    detail: 'Mở bằng Android Studio để tự cấu hình Gradle, hoặc chạy script build-apk.sh trên Ubuntu.',
    command: 'gradle wrapper --gradle-version 8.13',
  },
  {
    id: 'chk-3',
    phase: 'Ubuntu & Gradle',
    title: 'Build APK Debug và cài qua ADB lên Xiaomi Android 13',
    detail: 'Bật Gỡ lỗi USB (USB Debugging) và Cài đặt qua USB (Install via USB) trong Tùy chọn nhà phát triển.',
    command: './gradlew assembleDebug && adb install -r app/build/outputs/apk/debug/app-debug.apk',
  },
  {
    id: 'chk-4',
    phase: 'Xiaomi Android 13 (MIUI 14 / HyperOS)',
    title: 'Cấp quyền Thông báo (POST_NOTIFICATIONS - mới trên Android 13)',
    detail: 'Android 13 (API 33) mặc định chặn thông báo nếu chưa cấp quyền. Hãy bấm Cho phép khi mở app lần đầu.',
  },
  {
    id: 'chk-5',
    phase: 'Xiaomi Android 13 (MIUI 14 / HyperOS)',
    title: 'Đặt Tiết kiệm pin = Không hạn chế & Khóa trong Đa nhiệm',
    detail: 'Vào Thông tin ứng dụng > Tiết kiệm pin > Không hạn chế và bật Tự khởi chạy (Autostart) để MIUI không kill dịch vụ OCR.',
  },
  {
    id: 'chk-6',
    phase: 'Xiaomi Android 13 (MIUI 14 / HyperOS)',
    title: 'Xác nhận hộp thoại Ghi/Truyền màn hình MediaProjection',
    detail: 'Trên Android 13, hệ thống hiển thị hộp thoại "Bắt đầu ghi hoặc truyền?" — bấm Bắt đầu ngay để khởi động VirtualDisplay.',
  },
];
