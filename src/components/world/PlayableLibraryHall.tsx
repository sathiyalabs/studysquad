'use client';

import { recordBookOpened, recordSeatTaken } from '@/lib/progress';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookMarked,
  BookOpen,
  Calculator,
  Check,
  Copy,
  LayoutDashboard,
  Map as MapIcon,
  MessageSquare,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnimatedAudioBarsIcon,
  AnimatedHangerIcon,
} from '@/components/ui/MotionIcons';
import { BrandStudioButton } from '@/components/BrandStudioPopover';
import { CAMPUS_LANDMARKS } from '@/lib/three/campus-world';
import { DisqualifiedScreen } from '@/components/DisqualifiedScreen';
import { useThemeStudio } from '@/components/ThemeProvider';
import { VoiceEngine } from '@/components/room/VoiceEngine';
import {
  LibraryWorld,
  type GraphicsTier,
  type TableOccupancyInfo,
} from '@/components/world/LibraryWorld';

// Strict on-demand lazy loading of heavy drawers, modals, calculators, YouTube & 3D inspectors
const AcademicVaultPanel = dynamic(
  () => import('@/components/dashboard/AcademicVaultPanel').then((m) => m.AcademicVaultPanel),
  { ssr: false }
);
const SgpaPredictor = dynamic(
  () => import('@/components/dashboard/SgpaPredictor').then((m) => m.SgpaPredictor),
  { ssr: false }
);
const SyllabusTracker = dynamic(
  () => import('@/components/dashboard/SyllabusTracker').then((m) => m.SyllabusTracker),
  { ssr: false }
);
const StudyDock = dynamic(
  () => import('@/components/room/StudyDock').then((m) => m.StudyDock),
  { ssr: false }
);
const SubjectPropViewer3D = dynamic(
  () => import('@/components/world/SubjectPropViewer3D').then((m) => m.SubjectPropViewer3D),
  { ssr: false }
);
const WardrobeDrawer = dynamic(
  () => import('@/components/world/WardrobeDrawer').then((m) => m.WardrobeDrawer),
  { ssr: false }
);
const BookReaderModal = dynamic(
  () => import('@/components/world/BookReaderModal').then((m) => m.BookReaderModal),
  { ssr: false }
);
const ShelfBookPickerModal = dynamic(
  () => import('@/components/world/BookReaderModal').then((m) => m.ShelfBookPickerModal),
  { ssr: false }
);
import {
  getBookById,
  getBooksByShelf,
  type EngineeringBookSpec,
} from '@/config/engineering-books';
import { getOutfitById } from '@/config/wardrobe.config';
import { moderateContent } from '@/lib/ai-moderation';
import {
  DEFAULT_AVATAR_CONFIG,
  flagAndDisqualifyLocalUser,
  getTabScholarIdentity,
  loadDemoDatabase,
  loadScholarEntry,
  reinstateLocalUser,
  saveDemoDatabase,
  saveScholarEntry,
  subscribeDatabaseSync,
} from '@/lib/demo-store';
import {
  collectExpiredInactivityLoans,
  getBookTimeoutMs,
  interactBookPage,
  pickupBook,
  placeBookOnDesk,
  returnBookToShelf,
  type BookLoanRecord,
} from '@/lib/library-books';
import { loadInitialGraphicsTier, saveGraphicsTier } from '@/lib/three/graphics-tier';
import { sfx } from '@/lib/sfx-engine';
import {
  applyTableMediaVote,
  createTableMediaRequest,
  isTableMediaExpired,
  type TableMediaConsentRequest,
  type TableMediaVote,
} from '@/lib/table-media-consent';
import { createWorldSyncBridge, type TableScreenShareStatus } from '@/lib/world-sync';
import type { FloorIndex } from '@/lib/three/library-architecture';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}
import type { SeatAnchor } from '@/lib/three/library-architecture';
import { tableSubjectName } from '@/lib/three/library-architecture';
import { LibraryLoading } from '@/components/world/LibraryLoading';
import { LIBRARY_VIEW_EVENT } from '@/lib/library-view';
import { ALL_LIBRARY_TABLES, FLOOR_SPECS, zoneLabel } from '@/lib/three/library-architecture';
import type {
  AvatarConfig,
  Chapter,
  ChapterStatus,
  ChatMessage,
  ModerationIncident,
  Profile,
  RoomMember,
  Subject,
  VoiceState,
  WorldPlayerState,
} from '@/lib/types';

interface PlayableLibraryHallProps {
  roomCode: string;
  roomTitle: string;
  isCommonHall?: boolean;
}

type ActiveDrawer = null | 'table' | 'syllabus' | 'sgpa' | 'mod' | 'wardrobe';
type TableDrawerTab = 'chat' | 'notes' | 'dock';

export function PlayableLibraryHall({
  roomCode,
  roomTitle,
  isCommonHall = false,
}: PlayableLibraryHallProps) {
  const { themeId } = useThemeStudio();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [incidents, setIncidents] = useState<ModerationIncident[]>([]);
  const [scholarName, setScholarName] = useState('Aarav Sharma');
  const [scholarGmail, setScholarGmail] = useState('scholar@gmail.com');
  const [scholarId, setScholarId] = useState('scholar-primary');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR_CONFIG);

  // 3D World & Table State
  const [seatedSeat, setSeatedSeat] = useState<SeatAnchor | null>(null);
  const [tableMembers, setTableMembers] = useState<WorldPlayerState[]>([]);
  const [tablesSummary, setTablesSummary] = useState<TableOccupancyInfo[]>([]);
  const [onlineCount, setOnlineCount] = useState(1);
  const [standTrigger, setStandTrigger] = useState(0);
  const [autoAcceptConsent, setAutoAcceptConsent] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const [gpsTarget, setGpsTarget] = useState<{
    x: number;
    z: number;
    floor: FloorIndex;
    label: string;
  } | null>(null);
  const [teleportFloor, setTeleportFloor] = useState<FloorIndex | null>(null);

  // HUD & Drawers
  const [hudHidden, setHudHidden] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [tableTab, setTableTab] = useState<TableDrawerTab>('chat');
  const [sfxMuted, setSfxMuted] = useState(false);
  const [graphicsTier, setGraphicsTier] = useState<GraphicsTier>('smooth');
  useEffect(() => {
    queueMicrotask(() => setGraphicsTier(loadInitialGraphicsTier()));
  }, []);

  // Table Chat, Notes & Strict Unanimous YouTube + Screen Share
  const [chatDraft, setChatDraft] = useState('');
  const [tableMessages, setTableMessages] = useState<ChatMessage[]>([]);
  const [scratchpad, setScratchpad] = useState('');
  const [approvedYoutubeUrl, setApprovedYoutubeUrl] = useState<string | null>(null);
  const [pendingMediaReq, setPendingMediaReq] = useState<TableMediaConsentRequest | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [remoteScreenStream, setRemoteScreenStream] = useState<MediaStream | null>(null);
  const [remoteScreenShare, setRemoteScreenShare] = useState<TableScreenShareStatus | null>(null);

  // Global Engineering 64 Textbooks & 10-Min Auto-Return
  const [bookLoans, setBookLoans] = useState<Record<string, BookLoanRecord>>({});
  const bookLoansRef = useRef<Record<string, BookLoanRecord>>({});
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [inspectedShelf, setInspectedShelf] = useState<{
    shelfId: string;
    floor: FloorIndex;
    label: string;
  } | null>(null);
  const [lastAutoReturnedBookId, setLastAutoReturnedBookId] = useState<string | null>(null);
  const [autoReturnToast, setAutoReturnToast] = useState<string | null>(null);

  const worldBridgeRef = useRef<ReturnType<typeof createWorldSyncBridge> | null>(null);
  const pendingMediaReqRef = useRef<TableMediaConsentRequest | null>(null);
  useEffect(() => {
    bookLoansRef.current = bookLoans;
  }, [bookLoans]);
  useEffect(() => {
    pendingMediaReqRef.current = pendingMediaReq;
  }, [pendingMediaReq]);

  // Table Pomodoro Timer
  const [preset, setPreset] = useState<'25/5' | '50/10' | '90/15'>('25/5');
  const [remainingSec, setRemainingSec] = useState(1500);
  const [timerRunning, setTimerRunning] = useState(false);

  // Voice State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isMuted: true,
    isDeafened: false,
    pushToTalkEnabled: false,
    isPttKeyHeld: false,
    pttHotkey: 'Space',
    permissionStatus: 'prompt',
    peerVolumes: {},
    selectedInputId: '',
    selectedOutputId: '',
  });

  // Hydrate identity & 2026 academic state
  useEffect(() => {
    queueMicrotask(() => {
      const db = loadDemoDatabase();
      const entry = loadScholarEntry();
      const tab = getTabScholarIdentity();
      setProfile(db.profile);
      setSubjects(db.subjects);
      setChapters(db.chapters);
      setIncidents(db.moderationIncidents);
      setScholarName(entry.name || tab.name);
      setScholarGmail(entry.gmail || db.profile.email);
      let uniqueTabId = tab.id;
      try {
        const storedTabId = window.sessionStorage.getItem('studysquad_world_tab_id');
        if (storedTabId) {
          uniqueTabId = storedTabId;
        } else {
          uniqueTabId = `${tab.id}-${Math.random().toString(36).slice(2, 7)}`;
          window.sessionStorage.setItem('studysquad_world_tab_id', uniqueTabId);
        }
      } catch {
        // ignore
      }
      setScholarId(uniqueTabId);
      setAvatarConfig(entry.avatar);

      const existingRoom = db.rooms[roomCode];
      if (existingRoom) {
        setTableMessages(existingRoom.chat);
        setScratchpad(existingRoom.room.scratchpad_text);
      }
      setLoading(false);
    });

    const unsub = subscribeDatabaseSync((changedRoom) => {
      const fresh = loadDemoDatabase();
      setProfile(fresh.profile);
      setIncidents(fresh.moderationIncidents);
      if (!changedRoom || changedRoom === roomCode) {
        const rm = fresh.rooms[roomCode];
        if (rm) {
          setTableMessages(rm.chat);
          setScratchpad(rm.room.scratchpad_text);
        }
      }
    });
    return () => unsub();
  }, [roomCode]);

  // 10-Minute Book Inactivity Auto-Return Monitor (supports __STUDYSQUAD_BOOK_TIMEOUT_MS test hook)
  useEffect(() => {
    const id = window.setInterval(() => {
      const currentLoans = bookLoansRef.current;
      if (Object.keys(currentLoans).length === 0) return;

      const { nextLoans, returned } = collectExpiredInactivityLoans(
        currentLoans,
        Date.now(),
        getBookTimeoutMs()
      );
      if (returned.length === 0) return;

      setBookLoans(nextLoans);
      bookLoansRef.current = nextLoans;
      worldBridgeRef.current?.syncBookLoans(nextLoans);

      const firstEvt = returned[0];
      if (firstEvt) {
        setLastAutoReturnedBookId(firstEvt.book.id);
        setAutoReturnToast(firstEvt.message);
        if (activeBookId && returned.some((ev) => ev.book.id === activeBookId)) {
          setActiveBookId(null);
          setReaderOpen(false);
        }
        window.setTimeout(() => {
          setAutoReturnToast((curr) => (curr === firstEvt.message ? null : curr));
        }, 5500);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [activeBookId]);

  // Auto-expire pending YouTube table consent request after 25s
  useEffect(() => {
    if (!pendingMediaReq || pendingMediaReq.status !== 'pending') return;
    const id = window.setInterval(() => {
      const curr = pendingMediaReqRef.current;
      if (!curr || curr.status !== 'pending') return;
      if (isTableMediaExpired(curr, Date.now())) {
        setPendingMediaReq(null);
        setApprovedYoutubeUrl(null);
        setMediaNotice('YouTube consent request timed out — unanimous approval required.');
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [pendingMediaReq]);

  // Pomodoro tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          sfx.playPomodoroBell();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Keyboard shortcuts: M Mic, D Deafen, Space PTT, Tab HUD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'm') {
        setBlueprintOpen((prev) => !prev);
      } else if (k === 'v') {
        setVoiceState((prev) => ({ ...prev, isMuted: !prev.isMuted }));
      } else if (k === 'h') {
        setHudHidden((prev) => !prev);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        setBlueprintOpen((prev) => !prev);
      } else if (e.code === 'Space') {
        setVoiceState((prev) =>
          prev.pushToTalkEnabled ? { ...prev, isPttKeyHeld: true } : prev
        );
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setVoiceState((prev) =>
          prev.pushToTalkEnabled ? { ...prev, isPttKeyHeld: false } : prev
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (readerOpen && activeBookId) recordBookOpened(activeBookId);
  }, [readerOpen, activeBookId]);

  const handleSeatChange = useCallback(
    (seat: SeatAnchor | null, members: WorldPlayerState[]) => {
      setSeatedSeat(seat);
      setTableMembers(members);
      if (seat) recordSeatTaken();
      if (!seat) {
        setApprovedYoutubeUrl(null);
        setPendingMediaReq(null);
        setMediaNotice(null);
        setRemoteScreenStream(null);
        setRemoteScreenShare(null);
        setLocalScreenStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return null;
        });
      }
    },
    []
  );

  // If seated and holding a physical book, auto-register it on the desk
  useEffect(() => {
    if (!seatedSeat || !activeBookId) return;
    setBookLoans((prev) => {
      const next = placeBookOnDesk(prev, activeBookId, seatedSeat.tableId, Date.now());
      bookLoansRef.current = next;
      worldBridgeRef.current?.syncBookLoans(next);
      return next;
    });
  }, [seatedSeat, activeBookId]);

  // Convert seated WorldPlayerState[] to RoomMember[] for VoiceEngine
  const voiceMembers: RoomMember[] = useMemo(() => {
    return tableMembers.map((p, idx) => ({
      id: `vm-${p.id}`,
      room_id: `${roomCode}-${seatedSeat?.tableId ?? 'hall'}`,
      user_id: p.id,
      seat_number: ((idx % 4) + 1) as 1 | 2 | 3 | 4,
      full_name: p.name,
      avatar_url: null,
      current_subject: seatedSeat?.subjectCode ?? '26CSE1002J',
      current_chapter: 'Library Table',
      status: 'Studying',
      is_muted: false,
      is_speaking: p.isSpeaking,
      joined_at: new Date().toISOString(),
    }));
  }, [tableMembers, roomCode, seatedSeat]);

  if (loading || !profile) {
    return <LibraryLoading />;
  }

  if (profile.account_status === 'disqualified') {
    return (
      <DisqualifiedScreen
        reason={profile.disqualification_reason}
        onReinstateDemo={() => {
          const next = reinstateLocalUser();
          setProfile(next.profile);
          setIncidents(next.moderationIncidents);
        }}
      />
    );
  }

  const isModerator = profile.role === 'moderator' || profile.role === 'admin';
  const totalSeatedCount = tablesSummary.reduce((acc, t) => acc + t.members.length, 0);

  async function handleSendTableChat(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const text = chatDraft.trim();
    if (!text) return;

    const mod = await moderateContent(text);
    if (mod.flagged) {
      const updated = flagAndDisqualifyLocalUser({
        userId: profile.id,
        userName: scholarName,
        flaggedText: text,
        reason: mod.reason,
        confidence: mod.confidence,
        source: 'squad-chat',
      });
      setProfile(updated.profile);
      setIncidents(updated.moderationIncidents);
      setChatDraft('');
      return;
    }

    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      user_id: scholarId,
      sender_name: scholarName,
      content: text,
      created_at: new Date().toISOString(),
    };

    const db = loadDemoDatabase();
    if (!db.rooms[roomCode]) {
      db.rooms[roomCode] = {
        room: {
          id: `room-${roomCode}`,
          room_code: roomCode,
          host_id: scholarId,
          name: roomTitle,
          is_locked: false,
          max_members: 4,
          active_timer_state: {
            mode: 'focus',
            durationSec: 1500,
            remainingSec: 1500,
            isRunning: false,
            startedAt: null,
            preset: '25/5',
          },
          shared_youtube_url: approvedYoutubeUrl,
          scratchpad_text: scratchpad,
          created_at: new Date().toISOString(),
        },
        members: [],
        chat: [],
      };
    }
    db.rooms[roomCode].chat.push(msg);
    saveDemoDatabase(db, roomCode);
    setTableMessages([...db.rooms[roomCode].chat]);
    setChatDraft('');
    sfx.playUiClick();
  }

  function handleSaveScratchpad(text: string) {
    setScratchpad(text);
    const db = loadDemoDatabase();
    if (db.rooms[roomCode]) {
      db.rooms[roomCode].room.scratchpad_text = text;
      saveDemoDatabase(db, roomCode);
    }
  }

  function handlePickupBook(book: EngineeringBookSpec) {
    sfx.playPageTurn();
    setBookLoans((prev) => {
      const next = pickupBook(prev, book.id, scholarId, scholarName, Date.now());
      const withDesk = seatedSeat
        ? placeBookOnDesk(next, book.id, seatedSeat.tableId, Date.now())
        : next;
      bookLoansRef.current = withDesk;
      worldBridgeRef.current?.syncBookLoans(withDesk);
      return withDesk;
    });
    setActiveBookId(book.id);
    setInspectedShelf(null);
    setReaderOpen(true);
  }

  function handlePageInteract(
    bookId: string,
    nextPage: number,
    options?: { toggleBookmark?: boolean; addHighlight?: string }
  ) {
    setBookLoans((prev) => {
      const next = interactBookPage(prev, bookId, nextPage, Date.now(), options);
      bookLoansRef.current = next;
      worldBridgeRef.current?.syncBookLoans(next);
      return next;
    });
  }

  function handlePlaceBookOnDesk(bookId: string) {
    setBookLoans((prev) => {
      const next = placeBookOnDesk(
        prev,
        bookId,
        seatedSeat?.tableId ?? null,
        Date.now()
      );
      bookLoansRef.current = next;
      worldBridgeRef.current?.syncBookLoans(next);
      return next;
    });
    sfx.playUiClick();
  }

  function handleReturnBook(bookId: string) {
    setBookLoans((prev) => {
      const next = returnBookToShelf(prev, bookId);
      bookLoansRef.current = next;
      worldBridgeRef.current?.syncBookLoans(next);
      return next;
    });
    if (activeBookId === bookId) {
      setActiveBookId(null);
    }
    setReaderOpen(false);
    sfx.playPageTurn();
  }

  function handleRequestYoutubeStream(url: string, title: string) {
    if (!seatedSeat) return;
    const otherSeatedIds = tableMembers
      .filter((m) => m.id !== scholarId)
      .map((m) => m.id);
    const req = createTableMediaRequest({
      tableId: seatedSeat.tableId,
      requesterId: scholarId,
      requesterName: scholarName,
      youtubeUrl: url,
      videoTitle: title,
      otherSeatedIds,
    });

    if (req.status === 'approved') {
      setPendingMediaReq(null);
      setApprovedYoutubeUrl(url);
      setMediaNotice(null);
      worldBridgeRef.current?.sendMediaState({ tableId: seatedSeat.tableId, youtubeUrl: url });
    } else {
      setPendingMediaReq(req);
      setMediaNotice(null);
      worldBridgeRef.current?.sendMediaRequest(req);
    }
  }

  function handleVoteYoutubeConsent(requestId: string, decision: 'allow' | 'reject') {
    if (!seatedSeat || !pendingMediaReq || pendingMediaReq.id !== requestId) return;
    const vote: TableMediaVote = {
      requestId,
      tableId: seatedSeat.tableId,
      voterId: scholarId,
      voterName: scholarName,
      decision,
    };
    worldBridgeRef.current?.sendMediaVote(vote);
    const updated = applyTableMediaVote(pendingMediaReq, vote, Date.now());
    if (updated.status === 'rejected') {
      setPendingMediaReq(null);
      setApprovedYoutubeUrl(null);
      setMediaNotice(
        `YouTube stream declined by ${updated.rejectedBy?.userName ?? 'a tablemate'} — all table members must agree.`
      );
      worldBridgeRef.current?.sendMediaState({
        tableId: seatedSeat.tableId,
        youtubeUrl: null,
      });
    } else if (updated.status === 'approved') {
      setPendingMediaReq(null);
      setApprovedYoutubeUrl(updated.youtubeUrl);
      setMediaNotice(null);
      worldBridgeRef.current?.sendMediaState({
        tableId: seatedSeat.tableId,
        youtubeUrl: updated.youtubeUrl,
      });
    } else {
      setPendingMediaReq(updated);
    }
  }

  function handleStopYoutubeStream() {
    if (!seatedSeat) return;
    setApprovedYoutubeUrl(null);
    setPendingMediaReq(null);
    worldBridgeRef.current?.sendMediaState({
      tableId: seatedSeat.tableId,
      youtubeUrl: null,
    });
  }

  async function handleToggleScreenShare() {
    if (!seatedSeat) return;
    if (localScreenStream) {
      localScreenStream.getTracks().forEach((t) => t.stop());
      setLocalScreenStream(null);
      worldBridgeRef.current?.sendScreenShareState({
        tableId: seatedSeat.tableId,
        sharerId: scholarId,
        sharerName: scholarName,
        active: false,
      });
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      setMediaNotice('Screen sharing requires browser getDisplayMedia support.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });
      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          setLocalScreenStream(null);
          worldBridgeRef.current?.sendScreenShareState({
            tableId: seatedSeat.tableId,
            sharerId: scholarId,
            sharerName: scholarName,
            active: false,
          });
        };
      }
      setLocalScreenStream(stream);
      worldBridgeRef.current?.sendScreenShareState({
        tableId: seatedSeat.tableId,
        sharerId: scholarId,
        sharerName: scholarName,
        active: true,
      });
    } catch {
      setMediaNotice('Screen share cancelled or blocked by browser permissions.');
    }
  }

  function handleUpdateChapterStatus(chapterId: string, status: ChapterStatus) {
    const completedAt =
      status === 'Completed' || status === 'Revised' ? new Date().toISOString() : null;
    const db = loadDemoDatabase();
    db.chapters = db.chapters.map((c) =>
      c.id === chapterId ? { ...c, status, completed_at: completedAt } : c
    );
    saveDemoDatabase(db);
    setChapters([...db.chapters]);
  }

  function handleAddSubject(name: string, colorAccent: string) {
    const db = loadDemoDatabase();
    const subj: Subject = {
      id: `subj-${Date.now()}`,
      user_id: db.profile.id,
      name,
      color_accent: colorAccent,
      target_exam_date: null,
      created_at: new Date().toISOString(),
    };
    db.subjects.push(subj);
    saveDemoDatabase(db);
    setSubjects([...db.subjects]);
  }

  function handleAddChapter(subjectId: string, title: string, unitNumber: number) {
    const db = loadDemoDatabase();
    const ch: Chapter = {
      id: `ch-${Date.now()}`,
      subject_id: subjectId,
      user_id: db.profile.id,
      unit_number: unitNumber,
      title,
      status: 'Not Started',
      completed_at: null,
    };
    db.chapters.push(ch);
    saveDemoDatabase(db);
    setChapters([...db.chapters]);
  }

  function handleToggleModerator() {
    if (!profile) return;
    const db = loadDemoDatabase();
    const nextRole = isModerator ? 'student' : 'moderator';
    db.profile = { ...db.profile, role: nextRole };
    saveDemoDatabase(db);
    setProfile(db.profile);
    sfx.playUiClick();
  }

  function handleSelectPreset(p: '25/5' | '50/10' | '90/15') {
    setPreset(p);
    setTimerRunning(false);
    setRemainingSec(p === '90/15' ? 5400 : p === '50/10' ? 3000 : 1500);
    sfx.playUiClick();
  }

  function handleSelectOutfit(outfitId: string) {
    const spec = getOutfitById(outfitId);
    const nextAvatar: AvatarConfig = {
      ...avatarConfig,
      outfitId: spec.id,
      shirtStyleId: spec.shirtStyleId,
      shirtColorHex: spec.shirtHex,
      blazerStyleId: spec.blazerStyleId,
      blazerColorHex: spec.topHex,
      pantsStyleId: spec.pantsStyleId,
      pantsColorHex: spec.bottomHex,
      shoesStyleId: spec.shoesStyleId,
      shoesColorHex: spec.footwearHex,
      fabricWeave: spec.fabric,
    };
    setAvatarConfig(nextAvatar);
    saveScholarEntry({ name: scholarName, gmail: scholarGmail, avatar: nextAvatar });
  }

  function handleUpdateAvatar(patch: Partial<AvatarConfig>) {
    const nextAvatar: AvatarConfig = { ...avatarConfig, ...patch };
    setAvatarConfig(nextAvatar);
    saveScholarEntry({ name: scholarName, gmail: scholarGmail, avatar: nextAvatar });
  }

  function handleSelectPerfume(perfumeId: string) {
    const nextAvatar: AvatarConfig = { ...avatarConfig, perfumeId };
    setAvatarConfig(nextAvatar);
    saveScholarEntry({ name: scholarName, gmail: scholarGmail, avatar: nextAvatar });
  }

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[var(--panel-deep)] text-white"
    >
      {/* Full-Viewport 3D Library World */}
      <LibraryWorld
        roomCode={roomCode}
        themeId={themeId}
        graphicsTier={graphicsTier}
        autoAcceptConsent={autoAcceptConsent}
        lookbookOpen={activeDrawer === 'wardrobe'}
        bookLoans={bookLoans}
        activeBookId={activeBookId}
        lastAutoReturnedBookId={lastAutoReturnedBookId}
        worldBridgeRef={worldBridgeRef}
        localPlayer={{
          id: scholarId,
          name: scholarName,
          gmail: scholarGmail,
          avatar: avatarConfig,
          isSpeaking,
          subjectFocus: seatedSeat?.subjectCode,
        }}
        onSeatChange={handleSeatChange}
        onTablesUpdate={setTablesSummary}
        onPresenceCountChange={setOnlineCount}
        onInspectShelf={(shelf) => setInspectedShelf(shelf)}
        onBookLoansSync={(synced) => {
          setBookLoans(synced);
          bookLoansRef.current = synced;
        }}
        onMediaRequest={(req) => {
          if (seatedSeat && req.tableId === seatedSeat.tableId) {
            setPendingMediaReq(req);
            setMediaNotice(null);
          }
        }}
        onMediaVote={(vote) => {
          if (!seatedSeat || vote.tableId !== seatedSeat.tableId) return;
          const curr = pendingMediaReqRef.current;
          if (!curr || curr.id !== vote.requestId) return;
          const updated = applyTableMediaVote(curr, vote, Date.now());
          if (updated.status === 'rejected') {
            setPendingMediaReq(null);
            setApprovedYoutubeUrl(null);
            setMediaNotice(
              `YouTube stream declined by ${updated.rejectedBy?.userName ?? vote.voterName} — all table members must agree.`
            );
            if (curr.requesterId === scholarId) {
              worldBridgeRef.current?.sendMediaState({
                tableId: seatedSeat.tableId,
                youtubeUrl: null,
              });
            }
          } else if (updated.status === 'approved') {
            setPendingMediaReq(null);
            setApprovedYoutubeUrl(updated.youtubeUrl);
            setMediaNotice(null);
            if (curr.requesterId === scholarId) {
              worldBridgeRef.current?.sendMediaState({
                tableId: seatedSeat.tableId,
                youtubeUrl: updated.youtubeUrl,
              });
            }
          } else {
            setPendingMediaReq(updated);
          }
        }}
        onMediaState={(st) => {
          if (!seatedSeat || st.tableId !== seatedSeat.tableId) return;
          setApprovedYoutubeUrl(st.youtubeUrl);
          if (st.youtubeUrl) {
            setPendingMediaReq(null);
            setMediaNotice(null);
          }
        }}
        onScreenShareState={(st) => {
          if (!seatedSeat || st.tableId !== seatedSeat.tableId) return;
          setRemoteScreenShare(st.active ? st : null);
        }}
        externalStandTrigger={standTrigger}
        externalGpsTarget={gpsTarget}
        externalTeleportFloor={teleportFloor}
        onExpandBlueprint={() => setBlueprintOpen(true)}
      />

      {/* 100% Isolated Table-Scoped WebRTC + VAD Engine (only active while seated) */}
      {seatedSeat && (
        <VoiceEngine
          roomCode={`${roomCode}:table:${seatedSeat.floor}:${seatedSeat.tableId}`}
          currentUserId={scholarId}
          members={voiceMembers}
          voiceState={voiceState}
          screenShareStream={localScreenStream}
          onRemoteScreenStream={(_peerId, stream) => {
            setRemoteScreenStream(stream);
          }}
          onPermissionChange={(status) =>
            setVoiceState((prev) => ({ ...prev, permissionStatus: status }))
          }
          onSpeakingChange={(uid, speaking) => {
            if (uid === scholarId) setIsSpeaking(speaking);
          }}
          onDevicesDetected={() => undefined}
        />
      )}

      {/* Minimal Floating Game HUD */}
      {!hudHidden && (
        <>
          <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3">
            {/* Top-Left: Brand & Theme Studio */}
            <div className="pointer-events-auto">
              <BrandStudioButton />
            </div>

            {/* Top-Center: Room Name & Invite Code Pill */}
            <div className="pointer-events-auto hidden items-center gap-2.5 rounded-2xl border border-white/14 bg-[var(--panel-deep)]/84 px-3.5 py-1.5 backdrop-blur-md shadow-xl md:flex">
              <span className="text-xs font-semibold text-white">{roomTitle}</span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(roomCode);
                  setCopiedCode(true);
                  sfx.playUiClick();
                  setTimeout(() => setCopiedCode(false), 1400);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[11px] text-[#D4AF6E] hover:bg-white/15 tabular-nums"
              >
                {roomCode}
                {copiedCode ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
              <span
                data-testid="online-count-badge"
                data-online-count={onlineCount}
                className="inline-flex items-center gap-1 text-[11px] text-white/80 tabular-nums"
              >
                <Users className="h-3 w-3 text-emerald-400" />
                {onlineCount} online · {totalSeatedCount} seated
              </span>
              {activeBookId && (
                <button
                  type="button"
                  data-testid="open-held-book-btn"
                  onClick={() => setReaderOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C8A464]/45 bg-[#C8A464]/20 px-2 py-0.5 text-[11px] font-medium text-[#E5C98E] hover:bg-[#C8A464]/30"
                >
                  <BookOpen className="h-3 w-3" />
                  Read Book
                </button>
              )}
            </div>

            {/* Top-Right: Slim Single-Row Utility Dock */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sfx.playUiClick();
                  setActiveDrawer((d) => (d === 'syllabus' ? null : 'syllabus'));
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                  activeDrawer === 'syllabus'
                    ? 'border-[#C8A464]/50 bg-white/15 text-white'
                    : 'border-white/14 bg-[var(--panel-deep)]/84 text-white/85 hover:text-white'
                }`}
              >
                <BookMarked className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden sm:inline">Subjects &amp; Vault</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.playUiClick();
                  setActiveDrawer((d) => (d === 'sgpa' ? null : 'sgpa'));
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                  activeDrawer === 'sgpa'
                    ? 'border-[#C8A464]/50 bg-white/15 text-white'
                    : 'border-white/14 bg-[var(--panel-deep)]/84 text-white/85 hover:text-white'
                }`}
              >
                <Calculator className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden sm:inline">SGPA</span>
              </button>

              {!isCommonHall && (
                <Link
                  href="/common-room"
                  className="hidden rounded-xl border border-white/14 bg-[var(--panel-deep)]/84 px-2.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md hover:text-white md:inline-flex"
                >
                  Common Room
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!isModerator) handleToggleModerator();
                  setActiveDrawer((d) => (d === 'mod' ? null : 'mod'));
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                  isModerator
                    ? 'border-[#C8A464]/45 bg-[#C8A464]/20 text-[#E5C98E]'
                    : 'border-white/14 bg-[var(--panel-deep)]/84 text-white/80 hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden lg:inline">
                  {isModerator ? `Mod (${incidents.length})` : 'Mod'}
                </span>
              </button>

              <button
                type="button"
                data-testid="graphics-tier-btn"
                title="Change 3D quality: Ultra-Lite for phones and older laptops, Smooth, or 4K Studio for strong graphics cards"
                aria-label={`3D quality: ${graphicsTier}. Press to change.`}
                onClick={() => {
                  sfx.playUiClick();
                  setGraphicsTier((t) => {
                    const next: GraphicsTier =
                      t === 'smooth' ? '4k-studio' : t === '4k-studio' ? 'ultra-lite' : 'smooth';
                    saveGraphicsTier(next);
                    return next;
                  });
                }}
                className="hidden items-center gap-1.5 rounded-xl border border-white/14 bg-[var(--panel-deep)]/84 px-2.5 py-1.5 font-mono text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white/35 hover:text-white sm:inline-flex"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    graphicsTier === '4k-studio'
                      ? 'bg-emerald-400'
                      : graphicsTier === 'ultra-lite'
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                  }`}
                />
                <span>
                  Graphics:{' '}
                  <strong className="text-white">
                    {graphicsTier === 'ultra-lite'
                      ? 'Ultra-Lite'
                      : graphicsTier === '4k-studio'
                        ? '4K Studio'
                        : 'Smooth'}
                  </strong>
                </span>
              </button>

              <button
                type="button"
                data-testid="switch-to-2d"
                title="Switch to the simple 2D view"
                aria-label="Switch to the simple 2D view"
                onClick={() => window.dispatchEvent(new CustomEvent(LIBRARY_VIEW_EVENT, { detail: '2d' }))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-[var(--panel-deep)]/84 px-2.5 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white/35 hover:text-white"
              >
                <MapIcon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                <span className="hidden sm:inline">2D view</span>
              </button>

              <button
                type="button"
                aria-label="Toggle SFX Mute"
                title={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
                onClick={() => {
                  const next = !sfxMuted;
                  setSfxMuted(next);
                  sfx.setMuted(next);
                }}
                className="rounded-xl border border-white/14 bg-[var(--panel-deep)]/84 p-1.5 text-white/80 backdrop-blur-md hover:text-white"
              >
                {sfxMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" strokeWidth={1.6} />
                ) : (
                  <Volume2 className="h-4 w-4" strokeWidth={1.6} />
                )}
              </button>

              <Link
                href="/dashboard"
                data-testid="open-sgpa-dashboard-link"
                title="Open SGPA Dashboard & 2026 Planner"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-[var(--panel-deep)]/84 px-2.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md hover:text-white"
              >
                <LayoutDashboard className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden 2xl:inline">SGPA Dashboard</span>
              </Link>
            </div>
          </header>

          {/* Middle-Right Minimal Floating Wardrobe / Dress Icon */}
          <button
            type="button"
            data-testid="wardrobe-floating-btn"
            aria-label="Open Wardrobe & Fragrance Studio"
            title="Luxury Wardrobe & Fragrance Studio"
            onClick={() => {
              sfx.playUiClick();
              setActiveDrawer((d) => (d === 'wardrobe' ? null : 'wardrobe'));
            }}
            className={`fixed right-4 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl border shadow-2xl backdrop-blur-2xl transition hover:scale-105 ${
              activeDrawer === 'wardrobe'
                ? 'border-amber-400/70 bg-amber-500/25 text-amber-200'
                : 'border-white/20 bg-black/60 text-white/85 hover:border-white/40 hover:text-white'
            }`}
          >
            <AnimatedHangerIcon active={activeDrawer === 'wardrobe'} />
          </button>

          {/* Bottom-Left Understated Control Line (clean clearance strictly above GTA Minimap) */}
          <div className="pointer-events-none fixed bottom-[252px] left-14 z-20 hidden rounded-xl border border-white/12 bg-black/62 px-3 py-1 font-mono text-[10px] text-white/75 backdrop-blur-md sm:block">
            WASD Walk · Shift Jog · E Sit / Door · Tab Map
          </div>
        </>
      )}

      {/* Seated Mode Bottom Command Dock */}
      <AnimatePresence>
        {seatedSeat && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="glass-panel fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-2xl"
          >
            <div className="border-r border-white/10 pr-3">
              <p className="text-[11px] font-semibold text-white">
                {seatedSeat.tableLabel} · Seat {seatedSeat.seatIndex + 1}
              </p>
              <p className="font-mono text-[10px] text-emerald-300">
                {tableMembers.length}/4 at table · {tableSubjectName(seatedSeat.subjectCode)}
              </p>
            </div>

            {/* Synced Table Pomodoro */}
            <div className="flex items-center gap-1.5 border-r border-white/10 pr-3">
              <span className="font-mono text-sm font-bold tabular-nums text-white">
                {formatClock(remainingSec)}
              </span>
              <button
                type="button"
                aria-label={timerRunning ? 'Pause Pomodoro' : 'Start Pomodoro'}
                onClick={() => {
                  setTimerRunning((r) => !r);
                  sfx.playPomodoroBell();
                }}
                className="btn-theme-primary rounded-lg p-1.5"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Reset Pomodoro"
                onClick={() => handleSelectPreset(preset)}
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-white/70 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              {(['25/5', '50/10', '90/15'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`hidden rounded-md px-1.5 py-0.5 font-mono text-[10px] sm:inline-block ${
                    preset === p
                      ? 'bg-white/20 text-white'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Voice Mic / Deafen */}
            <button
              type="button"
              onClick={() => {
                sfx.playUiClick();
                setVoiceState((prev) => ({ ...prev, isMuted: !prev.isMuted }));
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                voiceState.isMuted
                  ? 'border-rose-500/35 bg-rose-500/15 text-rose-200'
                  : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {voiceState.isMuted ? (
                <MicOff className="h-3.5 w-3.5" />
              ) : (
                <AnimatedAudioBarsIcon active={isSpeaking} />
              )}
              {voiceState.isMuted ? 'Muted' : 'Live Mic'}
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.playUiClick();
                setActiveDrawer((d) => (d === 'table' ? null : 'table'));
              }}
              className="btn-theme-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Table Chat &amp; Notes
            </button>

            <button
              type="button"
              onClick={() => setAutoAcceptConsent((v) => !v)}
              title="Toggle Seat Consent Policy"
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-medium ${
                autoAcceptConsent
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/15 bg-white/10 text-white/80'
              }`}
            >
              {autoAcceptConsent ? 'Auto-Accept Friends' : 'Always Ask Consent'}
            </button>

            <button
              type="button"
              onClick={() => setStandTrigger((n) => n + 1)}
              className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              Stand Up
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Eight-floor blueprint and quick-join directory (M / Tab) */}
      <AnimatePresence>
        {blueprintOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          >
            <div
              data-testid="campus-blueprint-modal"
              className="glass-panel max-h-[86vh] w-full max-w-4xl overflow-y-auto rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Eight-Level Library &amp; Global Campus Directory
                  </h2>
                  <p className="text-xs text-white/60">
                    Click any campus landmark or study table to project a 3D GPS trail, or fast-jump floors.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBlueprintOpen(false)}
                    className="rounded-xl p-1.5 text-white/65 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Global Outdoor Campus Landmarks & Vehicle Plaza */}
              <div className="mt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">
                  Outdoor Global Campus · 5 Landmarks &amp; Parking Fleet
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {CAMPUS_LANDMARKS.map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => {
                        setGpsTarget({ x: lm.x, z: lm.z, floor: 0, label: lm.name });
                        setBlueprintOpen(false);
                      }}
                      className="rounded-2xl border border-white/12 bg-black/45 p-2.5 text-left transition hover:border-amber-400/50 hover:bg-white/[0.06]"
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: lm.accentHex }}
                      />
                      <p className="mt-1 text-xs font-semibold text-white">{lm.shortLabel}</p>
                      <p className="line-clamp-1 text-[10px] text-white/55">{lm.subtitle}</p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setGpsTarget({ x: 0, z: 26.8, floor: 0, label: 'Campus Vehicle Parking Plaza' });
                      setBlueprintOpen(false);
                    }}
                    className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-2.5 text-left transition hover:border-amber-400/60"
                  >
                    <span className="inline-block h-2 w-2 rounded-full bg-amber-300" />
                    <p className="mt-1 text-xs font-semibold text-amber-100">Vehicle Bay</p>
                    <p className="line-clamp-1 text-[10px] text-amber-200/70">2 Coupes · 2 Bikes</p>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {FLOOR_SPECS.map((fl) => {
                  const floorTables = ALL_LIBRARY_TABLES.filter((t) => t.floor === fl.index);
                  return (
                    <div
                      key={fl.index}
                      className="rounded-2xl border border-white/12 bg-black/40 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                            {fl.label}
                          </span>{' '}
                          <span className="text-sm font-semibold text-white">
                            {fl.name}
                          </span>
                          <p className="text-[11px] text-white/50">{fl.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTeleportFloor(fl.index);
                            setBlueprintOpen(false);
                          }}
                          className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                        >
                          Elevator → {fl.label}
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {floorTables.map((tb) => {
                          const occ = tablesSummary.find((s) => s.tableId === tb.id)?.members.length ?? 0;
                          return (
                            <button
                              key={tb.id}
                              type="button"
                              onClick={() => {
                                setGpsTarget({
                                  x: tb.x,
                                  z: tb.z,
                                  floor: tb.floor,
                                  label: tb.label,
                                });
                                setBlueprintOpen(false);
                              }}
                              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-left transition hover:border-emerald-400/50"
                            >
                              <p className="font-mono text-[10px] font-bold text-white">
                                T{tb.tableNumber} · {occ}/4
                              </p>
                              <p className="truncate text-[10px] text-white/60">
                                {zoneLabel(tb.zone)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Luxury Wardrobe & Fragrance Drawer (lazy loaded on demand) */}
      {activeDrawer === 'wardrobe' && (
        <WardrobeDrawer
          open
          avatar={avatarConfig}
          onSelectOutfit={handleSelectOutfit}
          onSelectPerfume={handleSelectPerfume}
          onUpdateAvatar={handleUpdateAvatar}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* Slide-Over Drawers */}
      <AnimatePresence>
        {activeDrawer && activeDrawer !== 'wardrobe' && (
          <motion.aside
            initial={{ x: 420, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 420, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel fixed bottom-24 right-4 top-16 z-40 flex w-[94vw] max-w-xl flex-col rounded-3xl p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-base font-semibold text-white">
                {activeDrawer === 'table' && `${seatedSeat?.tableLabel ?? 'Table'} · Squad Hub`}
                {activeDrawer === 'syllabus' && 'Global Engineering Syllabus & Vault'}
                {activeDrawer === 'sgpa' && 'Global 10.0 / 4.0 GPA Predictor'}
                {activeDrawer === 'mod' && 'Group Moderator Command'}
              </h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setActiveDrawer(null)}
                className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              {activeDrawer === 'table' && (
                <div className="flex h-full flex-col">
                  <div className="mb-3 flex gap-1.5">
                    {(['chat', 'notes', 'dock'] as TableDrawerTab[]).map((t) => {
                      const isActive = tableTab === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            sfx.playUiClick();
                            setTableTab(t);
                          }}
                          className={`relative overflow-hidden rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition ${
                            isActive
                              ? 'border-white/40 text-white'
                              : 'border-white/10 bg-black/30 text-white/60 hover:text-white'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="table-tab-pill"
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="absolute inset-0 -z-10 bg-white/15"
                            />
                          )}
                          {t === 'dock' ? 'Study Reader' : t}
                        </button>
                      );
                    })}
                  </div>

                  {tableTab === 'chat' && (
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                        {tableMessages.length === 0 ? (
                          <p className="py-8 text-center text-xs text-white/45">
                            Table chat is active with AI anti-toxicity guard. Say hi to your tablemates.
                          </p>
                        ) : (
                          tableMessages.map((m) => (
                            <div
                              key={m.id}
                              className="rounded-2xl border border-white/10 bg-black/35 p-3 text-xs"
                            >
                              <span className="font-semibold text-amber-300">
                                {m.sender_name}
                              </span>
                              <p className="mt-1 text-zinc-200">{m.content}</p>
                            </div>
                          ))
                        )}
                      </div>

                      <form onSubmit={handleSendTableChat} className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={chatDraft}
                          onChange={(e) => setChatDraft(e.target.value)}
                          placeholder="Message tablemates..."
                          aria-label="Table chat message"
                          className="flex-1 rounded-xl border border-white/12 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Send table message"
                          className="btn-theme-primary rounded-xl px-3.5 py-2"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}

                  {tableTab === 'notes' && (
                    <textarea
                      value={scratchpad}
                      onChange={(e) => handleSaveScratchpad(e.target.value)}
                      placeholder="Shared table notes, formulas, and quick doubts..."
                      className="h-full min-h-[300px] w-full rounded-2xl border border-white/12 bg-black/40 p-4 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                  )}

                  {tableTab === 'dock' && (
                    <StudyDock
                      approvedYoutubeUrl={approvedYoutubeUrl}
                      pendingConsent={pendingMediaReq}
                      mediaNotice={mediaNotice}
                      localPlayerId={scholarId}
                      tableMemberCount={Math.max(1, tableMembers.length)}
                      screenShareActive={Boolean(localScreenStream || remoteScreenShare?.active)}
                      activeSharerName={
                        localScreenStream
                          ? scholarName
                          : (remoteScreenShare?.sharerName ?? null)
                      }
                      localScreenStream={localScreenStream}
                      remoteScreenStream={remoteScreenStream}
                      onRequestYoutubeStream={handleRequestYoutubeStream}
                      onVoteYoutubeConsent={handleVoteYoutubeConsent}
                      onStopYoutubeStream={handleStopYoutubeStream}
                      onToggleScreenShare={handleToggleScreenShare}
                    />
                  )}
                </div>
              )}

              {activeDrawer === 'syllabus' && (
                <div className="space-y-6">
                  <SubjectPropViewer3D />
                  <SyllabusTracker
                    subjects={subjects}
                    chapters={chapters}
                    onAddSubject={handleAddSubject}
                    onAddChapter={handleAddChapter}
                    onUpdateChapterStatus={handleUpdateChapterStatus}
                  />
                  <AcademicVaultPanel />
                </div>
              )}

              {activeDrawer === 'sgpa' && <SgpaPredictor />}

              {activeDrawer === 'mod' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 p-3">
                    <span className="text-xs text-white/80">
                      Moderator Role: <strong>{isModerator ? 'Active' : 'Student'}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleModerator}
                      className="rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200"
                    >
                      {isModerator ? 'Disable Mod View' : 'Enable Mod View'}
                    </button>
                  </div>

                  {incidents.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs text-white/50">
                      No AI toxicity incidents recorded.
                    </div>
                  ) : (
                    incidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-rose-200">{inc.user_name}</span>
                          <span className="font-mono text-[10px] text-rose-300">
                            {Math.round(inc.confidence * 100)}% conf · {inc.source}
                          </span>
                        </div>
                        <p className="mt-1 text-zinc-300">{inc.reason}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Bookshelf Engineering Book Picker (lazy loaded on demand) */}
      {inspectedShelf && (
        <ShelfBookPickerModal
          open
          shelfLabel={inspectedShelf.label}
          books={getBooksByShelf(inspectedShelf.shelfId)}
          loans={bookLoans}
          localPlayerId={scholarId}
          activeBookId={activeBookId}
          onClose={() => setInspectedShelf(null)}
          onPickupBook={handlePickupBook}
          onOpenReader={(book) => {
            setActiveBookId(book.id);
            setInspectedShelf(null);
            setReaderOpen(true);
          }}
          onReturnBook={handleReturnBook}
        />
      )}

      {/* Interactive Virtualized 50-600p Page-Turning Book Reader (lazy loaded on demand) */}
      {readerOpen && activeBookId && (
        <BookReaderModal
          open
          book={getBookById(activeBookId) ?? null}
          loan={bookLoans[activeBookId] ?? null}
          isSeated={Boolean(seatedSeat)}
          onClose={() => setReaderOpen(false)}
          onPageInteract={handlePageInteract}
          onPlaceOnDesk={handlePlaceBookOnDesk}
          onReturnToShelf={handleReturnBook}
        />
      )}

      {/* Incoming Unanimous Table YouTube Vote Banner (when seated) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {seatedSeat &&
              pendingMediaReq &&
              pendingMediaReq.status === 'pending' &&
              pendingMediaReq.requesterId !== scholarId &&
              !pendingMediaReq.approvedVoterIds.includes(scholarId) && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  data-testid="hud-yt-consent-banner"
                  className="fixed top-16 left-1/2 z-50 flex -translate-x-1/2 flex-wrap items-center gap-3 rounded-2xl border border-amber-400/45 bg-[#15120E]/95 px-4 py-2.5 text-xs shadow-2xl backdrop-blur-xl"
                >
                  <span className="text-amber-100">
                    <strong>{pendingMediaReq.requesterName}</strong> wants to play YouTube at{' '}
                    {seatedSeat.tableLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="hud-yt-reject"
                      onClick={() => handleVoteYoutubeConsent(pendingMediaReq.id, 'reject')}
                      className="rounded-lg border border-rose-400/45 bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-200 hover:bg-rose-500/35"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      data-testid="hud-yt-allow"
                      onClick={() => handleVoteYoutubeConsent(pendingMediaReq.id, 'allow')}
                      className="rounded-lg bg-emerald-500 px-2.5 py-1 font-semibold text-zinc-950 hover:bg-emerald-400"
                    >
                      Allow
                    </button>
                  </div>
                </motion.div>
              )}
          </AnimatePresence>,
          document.body
        )}

      {/* Book 10-Min Inactivity Auto-Return Toast */}
      <AnimatePresence>
        {autoReturnToast && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            data-testid="book-autoreturn-toast"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-amber-400/45 bg-[#17130E]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-2xl backdrop-blur-xl"
          >
            {autoReturnToast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
