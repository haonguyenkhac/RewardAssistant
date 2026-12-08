export type AdState =
  | 'IDLE'
  | 'GAME_ACTIVE'
  | 'AD_PLAYING'
  | 'AD_COUNTDOWN'
  | 'AD_END_CARD'
  | 'CLOSE_READY'
  | 'REWARD_CONFIRMED';

export interface GameProfile {
  id: string;
  name: string;
  packageName: string;
  adNetworkHint: string;
  expectedAdSeconds: number;
  rewardKeywords: string[];
  closeKeywords: string[];
  countdownKeywords: string[];
  enabled: boolean;
}

export interface OcrAnalysisResult {
  state: AdState;
  remainingSeconds: number | null;
  matchedRules: string[];
  closeCueDetected: boolean;
  rewardCueDetected: boolean;
  notificationText: string;
  rawLines: string[];
}

export type ConfirmationStatus = 'CONFIRMED' | 'SKIPPED' | 'NO_REWARD';

export interface SessionRecord {
  id: string;
  timestamp: string;
  gameId: string;
  gameName: string;
  packageName: string;
  durationSeconds: number;
  finalState: AdState;
  confirmationStatus: ConfirmationStatus;
  ocrSnapshot: string;
  notes: string;
}

export type ProjectTrack = 'mvp-0.1' | 'suite-0.4';

export type TargetAndroidVersion = 'android-13' | 'android-15';

export interface AndroidProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'markdown' | 'properties' | 'yaml' | 'bash';
  description: string;
  fixNote?: string;
  content: string;
}

export interface ScenarioPreset {
  id: string;
  label: string;
  stageLabel: string;
  elapsedHintSeconds: number;
  ocrText: string;
  screenHeadline: string;
  screenSubline: string;
  hasCloseButton: boolean;
  closeLabel?: string;
}
