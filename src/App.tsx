import { useEffect, useState } from 'react';
import { Download, Menu } from 'lucide-react';
import { GameProfilesView } from './components/GameProfilesView';
import { ProjectExplorerView } from './components/ProjectExplorerView';
import { SessionHistoryView } from './components/SessionHistoryView';
import { NavSection, SidebarNav } from './components/SidebarNav';
import { SimulatorView } from './components/SimulatorView';
import { XiaomiGuideView } from './components/XiaomiGuideView';
import {
  DEFAULT_GAME_PROFILES,
  INITIAL_SESSION_HISTORY,
} from './data/defaultData';
import { generateAndroidProjectFiles } from './engine/androidProjectGenerator';
import { buildZipBlob } from './engine/zipBuilder';
import { GameProfile, SessionRecord, TargetAndroidVersion } from './types/reward';

const STORAGE_PROFILES_KEY = 'reward_assistant_profiles_v1';
const STORAGE_HISTORY_KEY = 'reward_assistant_history_v1';
const STORAGE_CHECKLIST_KEY = 'reward_assistant_checklist_v1';
const STORAGE_TARGET_OS_KEY = 'reward_assistant_target_os_v1';

const SECTION_LABELS: Record<NavSection, string> = {
  simulator: 'Mô phỏng OCR & Detector',
  explorer: 'Mã nguồn Android & ZIP',
  profiles: 'Cấu hình nhiều Game',
  history: 'Lịch sử phiên nhận thưởng',
  xiaomi: 'Triển khai Xiaomi & ADB',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [targetOs, setTargetOs] = useState<TargetAndroidVersion>(() =>
    loadFromStorage<TargetAndroidVersion>(STORAGE_TARGET_OS_KEY, 'android-13')
  );

  const [profiles, setProfiles] = useState<GameProfile[]>(() =>
    loadFromStorage(STORAGE_PROFILES_KEY, DEFAULT_GAME_PROFILES)
  );
  const [history, setHistory] = useState<SessionRecord[]>(() =>
    loadFromStorage(STORAGE_HISTORY_KEY, INITIAL_SESSION_HISTORY)
  );
  const [completedChecklist, setCompletedChecklist] = useState<string[]>(() =>
    loadFromStorage(STORAGE_CHECKLIST_KEY, [])
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_PROFILES_KEY,
        JSON.stringify(profiles)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_CHECKLIST_KEY,
        JSON.stringify(completedChecklist)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [completedChecklist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_TARGET_OS_KEY,
        JSON.stringify(targetOs)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [targetOs]);

  const handleSaveProfile = (profile: GameProfile) => {
    setProfiles((prev) => [profile, ...prev]);
  };

  const handleToggleProfile = (id: string) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleLogSession = (record: SessionRecord) => {
    setHistory((prev) => [record, ...prev]);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleToggleChecklist = (id: string) => {
    setCompletedChecklist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickExportSuiteZip = () => {
    const files = generateAndroidProjectFiles('suite-0.4', profiles, targetOs);
    const blob = buildZipBlob(
      files.map((f) => ({
        path: `RewardAssistant/${f.path}`,
        content: f.content,
      }))
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      targetOs === 'android-13'
        ? 'RewardAssistant-Android13-Suite-0.4.0.zip'
        : 'RewardAssistant-Android15-Suite-0.4.0.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        sessionCount={history.length}
        profileCount={profiles.filter((p) => p.enabled).length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-slate-500 whitespace-nowrap">
                Reward Assistant Studio
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_LABELS[activeSection]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickExportSuiteZip}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải Suite ZIP</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {activeSection === 'simulator' && (
            <SimulatorView
              profiles={profiles}
              targetOs={targetOs}
              onLogSession={handleLogSession}
            />
          )}

          {activeSection === 'explorer' && (
            <ProjectExplorerView
              profiles={profiles}
              targetOs={targetOs}
              onChangeTargetOs={setTargetOs}
            />
          )}

          {activeSection === 'profiles' && (
            <GameProfilesView
              profiles={profiles}
              onSaveProfile={handleSaveProfile}
              onToggleProfile={handleToggleProfile}
              onDeleteProfile={handleDeleteProfile}
            />
          )}

          {activeSection === 'history' && (
            <SessionHistoryView
              records={history}
              onClearHistory={handleClearHistory}
              onGoToSimulator={() => setActiveSection('simulator')}
            />
          )}

          {activeSection === 'xiaomi' && (
            <XiaomiGuideView
              completedIds={completedChecklist}
              onToggleStep={handleToggleChecklist}
            />
          )}
        </main>
      </div>
    </div>
  );
}
