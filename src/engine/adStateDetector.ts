import { AdState, GameProfile, OcrAnalysisResult } from '../types/reward';

const AD_NETWORK_HINTS = [
  'sponsored',
  'quảng cáo',
  'unity ads',
  'applovin',
  'admob',
  'ironsource',
  'vungle',
  'google play',
  'install',
  'tải ngay',
  'get it now',
  'playable',
];

const GENERIC_COUNTDOWN_REGEXES = [
  /reward\s*(?:in|after)\s*(\d{1,2})\s*(?:s|sec|giây)?/i,
  /còn\s*(?:lại)?\s*(\d{1,2})\s*(?:s|giây)/i,
  /(\d{1,2})\s*(?:s|sec|giây)\s*(?:left|remaining|nữa)/i,
  /\b(\d{1,2})\s*s\b/i,
];

export function analyzeOcrFrame(
  rawText: string,
  profile: GameProfile | null
): OcrAnalysisResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length === 0) {
    return {
      state: 'IDLE',
      remainingSeconds: null,
      matchedRules: [],
      closeCueDetected: false,
      rewardCueDetected: false,
      notificationText: 'Đang theo dõi màn hình • Chưa có văn bản OCR',
      rawLines: [],
    };
  }

  const normalized = rawLines.join('\n').toLowerCase();
  const matchedRules: string[] = [];

  // 1. Parse countdown seconds
  let remainingSeconds: number | null = null;
  for (const regex of GENERIC_COUNTDOWN_REGEXES) {
    const match = normalized.match(regex);
    if (match && match[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 90) {
        remainingSeconds = parsed;
        matchedRules.push(`Countdown regex (${parsed}s)`);
        break;
      }
    }
  }

  if (profile) {
    for (const kw of profile.countdownKeywords) {
      if (kw && normalized.includes(kw.toLowerCase())) {
        matchedRules.push(`Profile countdown cue: "${kw}"`);
        break;
      }
    }
  }

  // 2. Check close-button cues
  const closeKeywords = profile?.closeKeywords?.length
    ? profile.closeKeywords
    : ['×', '[x]', 'close', 'đóng', 'skip', 'bỏ qua'];
  let closeCueDetected = false;
  for (const kw of closeKeywords) {
    const clean = kw.trim().toLowerCase();
    if (!clean) continue;
    // Match standalone × or word token
    if (
      rawLines.some((l) => l.toLowerCase() === clean) ||
      (clean.length > 1 && normalized.includes(clean))
    ) {
      closeCueDetected = true;
      matchedRules.push(`Close cue: "${kw}"`);
      break;
    }
  }

  // 3. Check reward granted / confirmation cues
  const rewardKeywords = profile?.rewardKeywords?.length
    ? profile.rewardKeywords
    : ['reward granted', 'đã nhận thưởng', 'reward earned', 'claim'];
  let rewardCueDetected = false;
  for (const kw of rewardKeywords) {
    const clean = kw.trim().toLowerCase();
    if (clean && normalized.includes(clean)) {
      rewardCueDetected = true;
      matchedRules.push(`Reward cue: "${kw}"`);
      break;
    }
  }

  // 4. Check generic ad markers
  const hasAdMarker = AD_NETWORK_HINTS.some((hint) => normalized.includes(hint));
  if (hasAdMarker) {
    matchedRules.push('Ad network / store CTA detected');
  }

  // 5. Check game title / return to game
  const hasGameMarker =
    (profile &&
      (normalized.includes(profile.name.toLowerCase()) ||
        normalized.includes(profile.name.split(' ')[0].toLowerCase()))) ||
    normalized.includes('tiếp tục chơi') ||
    normalized.includes('bắt đầu');

  if (hasGameMarker) {
    matchedRules.push('Game context keyword detected');
  }

  // 6. State classification hierarchy (mirrors AdStateDetector.kt)
  let state: AdState = 'GAME_ACTIVE';
  if (rewardCueDetected && hasGameMarker && !hasAdMarker && !closeCueDetected) {
    state = 'REWARD_CONFIRMED';
  } else if (closeCueDetected && (remainingSeconds === null || remainingSeconds === 0)) {
    state = 'CLOSE_READY';
  } else if (remainingSeconds !== null && remainingSeconds > 0) {
    state = 'AD_COUNTDOWN';
  } else if (
    (rewardCueDetected || normalized.includes('playable') || normalized.includes('get it now')) &&
    hasAdMarker
  ) {
    state = 'AD_END_CARD';
  } else if (hasAdMarker) {
    state = 'AD_PLAYING';
  } else if (hasGameMarker) {
    state = 'GAME_ACTIVE';
  } else {
    state = 'AD_PLAYING';
  }

  const summary = rawLines.slice(0, 4).join(' • ').slice(0, 140);
  const notificationText = formatNotificationStatus(state, remainingSeconds, summary);

  return {
    state,
    remainingSeconds,
    matchedRules,
    closeCueDetected,
    rewardCueDetected,
    notificationText,
    rawLines,
  };
}

export function formatNotificationStatus(
  state: AdState,
  remainingSeconds: number | null,
  ocrSummary: string
): string {
  switch (state) {
    case 'IDLE':
      return 'Đang chờ khung hình đầu tiên từ MediaProjection';
    case 'GAME_ACTIVE':
      return `Đang trong game • ${ocrSummary}`;
    case 'AD_PLAYING':
      return `Phát hiện quảng cáo • ${ocrSummary}`;
    case 'AD_COUNTDOWN':
      return `Quảng cáo còn ${remainingSeconds ?? '?'}s • Chờ đủ điều kiện`;
    case 'AD_END_CARD':
      return 'Quảng cáo đã tới màn hình kết thúc • Chờ nút đóng';
    case 'CLOSE_READY':
      return 'Nút đóng đã sẵn sàng (×) • Bạn có thể tự đóng quảng cáo';
    case 'REWARD_CONFIRMED':
      return 'Thấy dấu hiệu nhận thưởng • Mở app để xác nhận thủ công';
  }
}

export function getAdStateLabel(state: AdState): string {
  switch (state) {
    case 'IDLE':
      return 'Chờ khung hình';
    case 'GAME_ACTIVE':
      return 'Trong Game';
    case 'AD_PLAYING':
      return 'Đang phát quảng cáo';
    case 'AD_COUNTDOWN':
      return 'Đang đếm ngược';
    case 'AD_END_CARD':
      return 'Màn hình kết thúc';
    case 'CLOSE_READY':
      return 'Nút đóng sẵn sàng';
    case 'REWARD_CONFIRMED':
      return 'Chờ xác nhận thưởng';
  }
}
