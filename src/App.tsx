import { useEffect, useRef, useState } from 'react';
import { FileText, ListChecks, MessageSquareText } from 'lucide-react';
import type {
  ActiveHighlight,
  AppliedReply,
  BriefPoint,
  ClientQuestion,
  ConflictChoice,
  PointStatus,
  QuoteSource,
  ReplyAnalysisResult,
  RequiredCheckItem,
  VagueTerm,
} from './types/brief.js';
import { SAMPLE_REPLIES, SAMPLE_REQUESTS } from './data/samples.js';
import {
  AnalyzeClientError,
  requestAnalysis,
  requestReplyAnalysis,
} from './lib/analyzeClient.js';
import { applyApprovedUpdates, refreshRequiredChecks } from './lib/reply.js';
import { Header, type HistorySummaryItem } from './components/Header.js';
import { InteractiveDots } from './components/InteractiveDots.js';
import { RequestInput } from './components/RequestInput.js';
import { SplashIntro } from './components/SplashIntro.js';
import { TechfestCursor } from './components/TechfestCursor.js';
import { WorkspaceSkeleton } from './components/WorkspaceSkeleton.js';
import { SummaryBar } from './components/SummaryBar.js';
import { SourcePane } from './components/SourcePane.js';
import { PointsPane } from './components/PointsPane.js';
import { RightPane, type RightTabId } from './components/RightPane.js';
import { SlidingTabBar, type TabOption } from './components/motion/SlidingTabBar.js';

type ViewMode = 'input' | 'loading' | 'workspace';
type MobileColumn = 'original' | 'points' | 'brief';

const HISTORY_STORAGE_KEY = 'vaguecheck-history';
const ACTIVE_SESSION_KEY = 'vaguecheck-active-session';
const MAX_UNDO_STEPS = 20;

interface UndoSnapshot {
  points: BriefPoint[];
  questions: ClientQuestion[];
  requiredChecks: RequiredCheckItem[];
  resolvedConflictIds: string[];
  manuallyEditedIds: string[];
  appliedReplies: AppliedReply[];
  message: string;
}

interface SessionHistoryEntry {
  id: string;
  timestamp: string;
  sourceText: string;
  appliedReplies?: AppliedReply[];
  pendingReplyText?: string;
  pendingReplyProposal?: ReplyAnalysisResult | null;
  projectTitle: string;
  summary: string;
  extraNotes: string;
  points: BriefPoint[];
  vagueTerms: VagueTerm[];
  requiredChecks: RequiredCheckItem[];
  questions: ClientQuestion[];
  contradictions: string[];
  conflictingPointIds: string[];
  resolvedConflictIds: string[];
  manuallyEditedIds: string[];
  checkedIds: string[];
  sourceMode: 'live' | 'sample';
  activeSampleId: string | null;
  channelLabel: string;
}

function loadSavedHistory(): SessionHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SessionHistoryEntry[]).slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [showSplash, setShowSplash] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('input');
  const [hasWorkspace, setHasWorkspace] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryEntry[]>(loadSavedHistory);
  const [skeletonExiting, setSkeletonExiting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [sourceMode, setSourceMode] = useState<'live' | 'sample'>('live');
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [channelLabel, setChannelLabel] = useState('Pasted message');

  const [rawText, setRawText] = useState('');
  const [analyzeError, setAnalyzeError] = useState<{ message: string; status?: number } | null>(
    null
  );

  // Workspace data
  const [projectTitle, setProjectTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [points, setPoints] = useState<BriefPoint[]>([]);
  const [vagueTerms, setVagueTerms] = useState<VagueTerm[]>([]);
  const [requiredChecks, setRequiredChecks] = useState<RequiredCheckItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [contradictions, setContradictions] = useState<string[]>([]);
  const [conflictingPointIds, setConflictingPointIds] = useState<string[]>([]);
  const [resolvedConflictIds, setResolvedConflictIds] = useState<string[]>([]);

  const [manuallyEditedIds, setManuallyEditedIds] = useState<Set<string>>(new Set());
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [highlightVague, setHighlightVague] = useState(true);
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [rightTab, setRightTab] = useState<RightTabId>('brief');
  const [mobileCol, setMobileCol] = useState<MobileColumn>('points');

  // Reply loop state
  const [replyText, setReplyText] = useState('');
  const [appliedReplies, setAppliedReplies] = useState<AppliedReply[]>([]);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState<{ message: string; status?: number } | null>(null);
  const [replyProposal, setReplyProposal] = useState<ReplyAnalysisResult | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  // Auto-restore active workspace on same-tab page refresh (fresh tabs still open on Start Screen)
  useEffect(() => {
    try {
      const savedActiveId = sessionStorage.getItem(ACTIVE_SESSION_KEY);
      if (!savedActiveId) return;
      const entry = sessionHistory.find((h) => h.id === savedActiveId);
      if (!entry) return;
      setShowSplash(false);
      setActiveSessionId(entry.id);
      setRawText(entry.sourceText);
      setAppliedReplies((entry.appliedReplies ?? []).map((r) => ({ ...r })));
      setProjectTitle(entry.projectTitle);
      setSummary(entry.summary);
      setExtraNotes(entry.extraNotes);
      setPoints(entry.points.map((p) => ({ ...p })));
      setVagueTerms(entry.vagueTerms.map((v) => ({ ...v })));
      setRequiredChecks(entry.requiredChecks.map((c) => ({ ...c })));
      setQuestions(entry.questions.map((q) => ({ ...q })));
      setContradictions([...entry.contradictions]);
      setConflictingPointIds([...entry.conflictingPointIds]);
      setResolvedConflictIds([...entry.resolvedConflictIds]);
      setManuallyEditedIds(new Set(entry.manuallyEditedIds));
      setCheckedIds(new Set(entry.checkedIds));
      setSourceMode(entry.sourceMode);
      setActiveSampleId(entry.activeSampleId);
      setChannelLabel(entry.channelLabel);
      setReplyText(entry.pendingReplyText ?? '');
      setReplyProposal(entry.pendingReplyProposal ?? null);
      if (entry.pendingReplyProposal) setRightTab('reply');
      setHasWorkspace(true);
      setViewMode('workspace');
    } catch {
      // ignore storage errors
    }
    // Run once on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track which session is currently open in this tab
  useEffect(() => {
    try {
      if (viewMode === 'workspace' && activeSessionId) {
        sessionStorage.setItem(ACTIVE_SESSION_KEY, activeSessionId);
      } else if (viewMode === 'input') {
        sessionStorage.removeItem(ACTIVE_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [viewMode, activeSessionId]);

  // Continuously sync live workspace edits, applied replies, and pending proposals into history
  useEffect(() => {
    if (!hasWorkspace || !activeSessionId) return;
    setSessionHistory((prev) => {
      const existing = prev.find((h) => h.id === activeSessionId);
      if (!existing) return prev;
      const updated: SessionHistoryEntry = {
        ...existing,
        sourceText: rawText,
        appliedReplies: appliedReplies.map((r) => ({ ...r })),
        pendingReplyText: replyText,
        pendingReplyProposal: replyProposal,
        projectTitle,
        summary,
        extraNotes,
        points: points.map((p) => ({ ...p })),
        vagueTerms: vagueTerms.map((v) => ({ ...v })),
        requiredChecks: requiredChecks.map((c) => ({ ...c })),
        questions: questions.map((q) => ({ ...q })),
        contradictions: [...contradictions],
        conflictingPointIds: [...conflictingPointIds],
        resolvedConflictIds: [...resolvedConflictIds],
        manuallyEditedIds: Array.from(manuallyEditedIds),
        checkedIds: Array.from(checkedIds),
        sourceMode,
        activeSampleId,
        channelLabel,
      };
      return prev.map((h) => (h.id === activeSessionId ? updated : h));
    });
  }, [
    hasWorkspace,
    activeSessionId,
    rawText,
    appliedReplies,
    replyText,
    replyProposal,
    projectTitle,
    summary,
    extraNotes,
    points,
    vagueTerms,
    requiredChecks,
    questions,
    contradictions,
    conflictingPointIds,
    resolvedConflictIds,
    manuallyEditedIds,
    checkedIds,
    sourceMode,
    activeSampleId,
    channelLabel,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessionHistory.slice(0, 8)));
    } catch {
      // ignore storage quota errors
    }
  }, [sessionHistory]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('vaguecheck-theme', dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Global Escape clears active quote highlight; Ctrl/Cmd+Z triggers multi-step Undo outside inputs
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeHighlight) {
        setActiveHighlight(null);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (viewMode === 'workspace' && undoStack.length > 0) {
          event.preventDefault();
          const last = undoStack[undoStack.length - 1];
          setPoints(last.points);
          setQuestions(last.questions);
          setRequiredChecks(last.requiredChecks);
          setResolvedConflictIds(last.resolvedConflictIds);
          setManuallyEditedIds(new Set(last.manuallyEditedIds));
          setAppliedReplies(last.appliedReplies);
          setUndoStack((prev) => prev.slice(0, -1));
          showToast(`Undid: ${last.message}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeHighlight, viewMode, undoStack]);

  const snapshotCurrentSession = () => {
    if (!hasWorkspace || !activeSessionId) return;
    const updated: SessionHistoryEntry = {
      id: activeSessionId,
      timestamp:
        sessionHistory.find((h) => h.id === activeSessionId)?.timestamp ??
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sourceText: rawText,
      appliedReplies: appliedReplies.map((r) => ({ ...r })),
      projectTitle,
      summary,
      extraNotes,
      points: points.map((p) => ({ ...p })),
      vagueTerms: vagueTerms.map((v) => ({ ...v })),
      requiredChecks: requiredChecks.map((c) => ({ ...c })),
      questions: questions.map((q) => ({ ...q })),
      contradictions: [...contradictions],
      conflictingPointIds: [...conflictingPointIds],
      resolvedConflictIds: [...resolvedConflictIds],
      manuallyEditedIds: Array.from(manuallyEditedIds),
      checkedIds: Array.from(checkedIds),
      sourceMode,
      activeSampleId,
      channelLabel,
    };
    setSessionHistory((prev) => [updated, ...prev.filter((h) => h.id !== updated.id)].slice(0, 8));
  };

  const hydrateWorkspace = (params: {
    sourceText: string;
    result: (typeof SAMPLE_REQUESTS)[number]['result'];
    mode: 'live' | 'sample';
    sampleId: string | null;
    channel: string;
    withHandoff: boolean;
  }) => {
    const apply = () => {
      snapshotCurrentSession();
      const newId = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newEntry: SessionHistoryEntry = {
        id: newId,
        timestamp: nowLabel,
        sourceText: params.sourceText,
        appliedReplies: [],
        projectTitle: params.result.projectTitle,
        summary: params.result.summary,
        extraNotes: '',
        points: params.result.points.map((p) => ({ ...p })),
        vagueTerms: params.result.vagueTerms.map((v) => ({ ...v })),
        requiredChecks: params.result.requiredChecks.map((c) => ({ ...c })),
        questions: params.result.questions.map((q) => ({ ...q })),
        contradictions: [...(params.result.contradictions ?? [])],
        conflictingPointIds: [...(params.result.conflictingPointIds ?? [])],
        resolvedConflictIds: [],
        manuallyEditedIds: [],
        checkedIds: [],
        sourceMode: params.mode,
        activeSampleId: params.sampleId,
        channelLabel: params.channel,
      };
      setSessionHistory((prev) => [newEntry, ...prev].slice(0, 8));
      setActiveSessionId(newId);

      setRawText(params.sourceText);
      setProjectTitle(params.result.projectTitle);
      setSummary(params.result.summary);
      setExtraNotes('');
      setPoints(params.result.points);
      setVagueTerms(params.result.vagueTerms);
      setRequiredChecks(params.result.requiredChecks);
      setQuestions(params.result.questions);
      setContradictions(params.result.contradictions ?? []);
      setConflictingPointIds(params.result.conflictingPointIds ?? []);
      setResolvedConflictIds([]);
      setSourceMode(params.mode);
      setActiveSampleId(params.sampleId);
      setChannelLabel(params.channel);
      setManuallyEditedIds(new Set());
      setCheckedIds(new Set());
      setActiveHighlight(null);
      setReplyText('');
      setAppliedReplies([]);
      setReplyError(null);
      setReplyProposal(null);
      setUndoStack([]);
      setRightTab('brief');
      setMobileCol('points');
      setSkeletonExiting(false);
      setHasWorkspace(true);
      setViewMode('workspace');
    };

    if (params.withHandoff) {
      setSkeletonExiting(true);
      window.setTimeout(apply, 200);
    } else {
      apply();
    }
  };

  const handleSelectSample = (sampleId: string) => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === sampleId);
    if (!sample) return;
    if (
      hasWorkspace &&
      sourceMode === 'live' &&
      !window.confirm(
        'Load this example? Your current live brief (including edits and applied replies) will be replaced.'
      )
    ) {
      return;
    }
    setAnalyzeError(null);
    hydrateWorkspace({
      sourceText: sample.rawText,
      result: sample.result,
      mode: 'sample',
      sampleId: sample.id,
      channel: sample.channel,
      withHandoff: false,
    });
  };

  const matchingSample = SAMPLE_REQUESTS.find(
    (s) => s.rawText.trim() === rawText.trim()
  );

  const handleReview = async () => {
    setAnalyzeError(null);
    setSkeletonExiting(false);
    setViewMode('loading');

    try {
      const result = await requestAnalysis(rawText);
      hydrateWorkspace({
        sourceText: rawText,
        result,
        mode: 'live',
        sampleId: null,
        channel: 'Live analysis',
        withHandoff: true,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete analysis. Please try again.';
      const status = err instanceof AnalyzeClientError ? err.status : undefined;
      setAnalyzeError({ message, status });
      setSkeletonExiting(false);
      setViewMode('input');
    }
  };

  const handleSelectHistory = (id: string) => {
    const entry = sessionHistory.find((h) => h.id === id);
    if (!entry) return;
    if (id !== activeSessionId) {
      snapshotCurrentSession();
    }
    setActiveSessionId(entry.id);
    setRawText(entry.sourceText);
    setAppliedReplies((entry.appliedReplies ?? []).map((r) => ({ ...r })));
    setProjectTitle(entry.projectTitle);
    setSummary(entry.summary);
    setExtraNotes(entry.extraNotes);
    setPoints(entry.points.map((p) => ({ ...p })));
    setVagueTerms(entry.vagueTerms.map((v) => ({ ...v })));
    setRequiredChecks(entry.requiredChecks.map((c) => ({ ...c })));
    setQuestions(entry.questions.map((q) => ({ ...q })));
    setContradictions([...entry.contradictions]);
    setConflictingPointIds([...entry.conflictingPointIds]);
    setResolvedConflictIds([...entry.resolvedConflictIds]);
    setManuallyEditedIds(new Set(entry.manuallyEditedIds));
    setCheckedIds(new Set(entry.checkedIds));
    setSourceMode(entry.sourceMode);
    setActiveSampleId(entry.activeSampleId);
    setChannelLabel(entry.channelLabel);
    setActiveHighlight(null);
    setReplyText(entry.pendingReplyText ?? '');
    setReplyError(null);
    setReplyProposal(entry.pendingReplyProposal ?? null);
    setUndoStack([]);
    setRightTab(entry.pendingReplyProposal ? 'reply' : 'brief');
    setMobileCol('points');
    setHasWorkspace(true);
    setViewMode('workspace');
    showToast(`Restored “${entry.projectTitle}” from history.`);
  };

  const handleClearHistory = () => {
    setSessionHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Cleared saved browser history.');
  };

  const handleNewRequest = () => {
    snapshotCurrentSession();
    setAnalyzeError(null);
    setActiveHighlight(null);
    setViewMode('input');
  };

  const pushUndoStep = (message: string) => {
    const snap: UndoSnapshot = {
      points: points.map((p) => ({ ...p })),
      questions: questions.map((q) => ({ ...q })),
      requiredChecks: requiredChecks.map((c) => ({ ...c })),
      resolvedConflictIds: [...resolvedConflictIds],
      manuallyEditedIds: Array.from(manuallyEditedIds),
      appliedReplies: appliedReplies.map((r) => ({ ...r })),
      message,
    };
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snap]);
  };

  const handleUpdatePointStatus = (id: string, nextStatus: PointStatus) => {
    pushUndoStep(`Status changed to ${nextStatus}`);
    setPoints((prev) =>
      prev.map((point) => (point.id === id ? { ...point, status: nextStatus } : point))
    );
    if (nextStatus === 'Confirmed') {
      setQuestions((prev) =>
        prev
          .filter((q) => q.relatedPointId !== id)
          .map((q, idx) => ({ ...q, rank: idx + 1 }))
      );
    }
    setManuallyEditedIds((prev) => new Set(prev).add(id));
    showToast(
      nextStatus === 'Confirmed'
        ? 'Marked Confirmed — added to Brief & Checklist.'
        : `Moved point to ${nextStatus}.`
    );
  };

  const handleUpdatePointText = (id: string, nextText: string) => {
    pushUndoStep('Point wording edited');
    setPoints((prev) =>
      prev.map((point) => (point.id === id ? { ...point, text: nextText } : point))
    );
    setManuallyEditedIds((prev) => new Set(prev).add(id));
    showToast('Point wording updated.');
  };

  const handleToggleChecked = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleHighlightQuote = (quote: string, pointId?: string, source: QuoteSource = 'request') => {
    setActiveHighlight({ quote, pointId, source });
    setMobileCol('original');
  };

  const handleProposeUpdates = async () => {
    setReplyError(null);
    setReplyLoading(true);
    try {
      const proposal = await requestReplyAnalysis({
        originalRequest: rawText,
        currentPoints: points,
        replyText,
      });
      setReplyProposal(proposal);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to analyze client reply.';
      const status = err instanceof AnalyzeClientError ? err.status : undefined;
      setReplyError({ message, status });
    } finally {
      setReplyLoading(false);
    }
  };

  const handleApplyApproved = (params: {
    approvedIds: Set<string>;
    allowOverwriteIds: Set<string>;
    conflictChoices: Record<string, ConflictChoice>;
  }) => {
    if (!replyProposal) return;
    const outcome = applyApprovedUpdates({
      currentPoints: points,
      currentQuestions: questions,
      updates: replyProposal.updates,
      approvedIds: params.approvedIds,
      manuallyEditedIds,
      allowOverwriteIds: params.allowOverwriteIds,
      conflictChoices: params.conflictChoices,
      newQuestions: replyProposal.newQuestions,
    });

    if (outcome.appliedCount === 0 && outcome.skippedManualCount > 0 && outcome.keptOriginalCount === 0) {
      setReplyError({
        message:
          'Selected updates target manually edited points. Check “Allow overwriting my manual edit” to apply them.',
      });
      return;
    }

    if (outcome.appliedCount === 0 && outcome.keptOriginalCount === 0) {
      setReplyError({ message: 'No changes were applied. Approve at least one update first.' });
      return;
    }

    const nextChecks = refreshRequiredChecks(
      requiredChecks,
      outcome.appliedPairs,
      outcome.nextPoints
    );
    const upgradedAreas = nextChecks.filter((c, i) => c.updatedByReply && !requiredChecks[i]?.updatedByReply).length;

    const parts: string[] = [];
    if (outcome.appliedCount > 0) parts.push(`Applied ${outcome.appliedCount} update(s)`);
    if (outcome.keptOriginalCount > 0) parts.push(`kept original for ${outcome.keptOriginalCount} conflict(s)`);
    if (outcome.skippedManualCount > 0) parts.push(`skipped ${outcome.skippedManualCount} manually edited point(s)`);
    if (upgradedAreas > 0) parts.push(`${upgradedAreas} completeness area(s) updated`);
    const summaryMessage = `${parts.join('; ')}.`;

    const snap: UndoSnapshot = {
      points: outcome.previousPointsSnapshot,
      questions: outcome.previousQuestionsSnapshot,
      requiredChecks: requiredChecks.map((c) => ({ ...c })),
      resolvedConflictIds: [...resolvedConflictIds],
      manuallyEditedIds: Array.from(manuallyEditedIds),
      appliedReplies: appliedReplies.map((r) => ({ ...r })),
      message: summaryMessage,
    };
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snap]);
    setPoints(outcome.nextPoints);
    setQuestions(outcome.nextQuestions);
    setRequiredChecks(nextChecks);
    setResolvedConflictIds((prev) =>
      Array.from(new Set([...prev, ...outcome.resolvedConflictPointIds]))
    );
    if (replyText.trim()) {
      const replyEntry: AppliedReply = {
        id: `rep-${Date.now()}`,
        text: replyText.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setAppliedReplies((prev) => [...prev, replyEntry]);
    }
    setReplyProposal(null);
    setReplyText('');
    setReplyError(null);
    showToast(summaryMessage);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setPoints(last.points);
    setQuestions(last.questions);
    setRequiredChecks(last.requiredChecks);
    setResolvedConflictIds(last.resolvedConflictIds);
    setManuallyEditedIds(new Set(last.manuallyEditedIds));
    setAppliedReplies(last.appliedReplies);
    setUndoStack((prev) => prev.slice(0, -1));
    showToast(`Undid: ${last.message}`);
  };

  const historySummaries: HistorySummaryItem[] = sessionHistory.map((h) => {
    const isCurrent = hasWorkspace && h.id === activeSessionId;
    const pts = isCurrent ? points : h.points;
    return {
      id: h.id,
      title: isCurrent ? projectTitle : h.projectTitle,
      sourceMode: h.sourceMode,
      confirmed: pts.filter((p) => p.status === 'Confirmed').length,
      unclear: pts.filter((p) => p.status === 'Unclear').length,
      missing: pts.filter((p) => p.status === 'Missing').length,
      timestamp: h.timestamp,
    };
  });

  const openConflictIds = conflictingPointIds.filter(
    (id) => !resolvedConflictIds.includes(id) && points.some((p) => p.id === id)
  );

  const mobileTabs: TabOption<MobileColumn>[] = [
    {
      id: 'original',
      label: 'Original',
      icon: <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'mob-tab-original',
      panelId: 'mob-panel-original',
    },
    {
      id: 'points',
      label: 'Points',
      count: points.length,
      icon: <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'mob-tab-points',
      panelId: 'mob-panel-points',
    },
    {
      id: 'brief',
      label: 'Brief & Qs',
      icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'mob-tab-brief',
      panelId: 'mob-panel-brief',
    },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <TechfestCursor />
      {showSplash && <SplashIntro onComplete={() => setShowSplash(false)} />}

      {/* Breathing warm terracotta ambient glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="animate-ambient-breathe absolute -top-40 left-1/2 h-[380px] w-[620px] -translate-x-1/2 rounded-full bg-[#0d6e58]/8 blur-[110px] dark:bg-[#34d399]/9" />
      </div>

      {/* Cursor-reactive warm ink & terracotta architectural dot grid on home screen */}
      {viewMode === 'input' && <InteractiveDots />}

      <Header
        mode={viewMode}
        sourceMode={sourceMode}
        activeSampleId={activeSampleId}
        activeSessionId={activeSessionId}
        historyItems={historySummaries}
        onSelectHistory={handleSelectHistory}
        onClearHistory={handleClearHistory}
        dark={dark}
        onToggleTheme={setDark}
        onSelectSample={handleSelectSample}
        onNewRequest={handleNewRequest}
      />

      {viewMode === 'input' && !showSplash && (
        <RequestInput
          text={rawText}
          onTextChange={(next) => {
            setRawText(next);
            if (analyzeError) setAnalyzeError(null);
          }}
          onSubmit={handleReview}
          onSelectSample={handleSelectSample}
          onPreviewMatchingSample={
            matchingSample ? () => handleSelectSample(matchingSample.id) : undefined
          }
          onResumeWorkspace={hasWorkspace ? () => setViewMode('workspace') : undefined}
          hasWorkspace={hasWorkspace}
          loading={false}
          error={analyzeError}
          canPreviewSample={!!matchingSample}
        />
      )}

      {viewMode === 'loading' && <WorkspaceSkeleton exiting={skeletonExiting} />}

      {viewMode === 'workspace' && (
        <main className="relative z-10 mx-auto w-full space-y-4 px-5 py-5 sm:px-8 lg:px-12">
          <div className="animate-handoff-in">
            <SummaryBar
              projectTitle={projectTitle}
              summary={summary}
              points={points}
              requiredChecks={requiredChecks}
              openConflictCount={openConflictIds.length}
              undoCount={undoStack.length}
              onUndo={handleUndo}
              activeSampleId={activeSampleId}
              onSelectSample={handleSelectSample}
            />
          </div>

          {/* Mobile column switcher */}
          <div className="lg:hidden">
            <SlidingTabBar
              options={mobileTabs}
              activeId={mobileCol}
              onChange={setMobileCol}
              ariaLabel="Workspace columns"
              fullWidth
              size="md"
            />
          </div>

          {/* 3-column desktop layout */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            <div
              id="mob-panel-original"
              role="tabpanel"
              aria-labelledby="mob-tab-original"
              className={[
                'animate-handoff-in lg:col-span-3 lg:block lg:h-[calc(100vh-14.25rem)] lg:min-h-[560px]',
                mobileCol === 'original' ? 'block' : 'hidden',
              ].join(' ')}
              style={{ animationDelay: '0ms' }}
            >
              <SourcePane
                sourceText={rawText}
                appliedReplies={appliedReplies}
                channelLabel={channelLabel}
                vagueTerms={vagueTerms}
                highlightVague={highlightVague}
                onToggleHighlightVague={setHighlightVague}
                activeHighlight={activeHighlight}
                onClearHighlight={() => setActiveHighlight(null)}
              />
            </div>

            <div
              id="mob-panel-points"
              role="tabpanel"
              aria-labelledby="mob-tab-points"
              className={[
                'animate-handoff-in lg:col-span-5 lg:block lg:h-[calc(100vh-14.25rem)] lg:min-h-[560px]',
                mobileCol === 'points' ? 'block' : 'hidden',
              ].join(' ')}
              style={{ animationDelay: '65ms' }}
            >
              <PointsPane
                points={points}
                requiredChecks={requiredChecks}
                contradictions={openConflictIds.length > 0 ? contradictions : []}
                manuallyEditedIds={manuallyEditedIds}
                activeHighlight={activeHighlight}
                onHighlightQuote={handleHighlightQuote}
                onUpdatePointStatus={handleUpdatePointStatus}
                onUpdatePointText={handleUpdatePointText}
              />
            </div>

            <div
              id="mob-panel-brief"
              role="tabpanel"
              aria-labelledby="mob-tab-brief"
              className={[
                'animate-handoff-in lg:col-span-4 lg:block lg:h-[calc(100vh-14.25rem)] lg:min-h-[560px]',
                mobileCol === 'brief' ? 'block' : 'hidden',
              ].join(' ')}
              style={{ animationDelay: '130ms' }}
            >
              <RightPane
                activeTab={rightTab}
                onTabChange={setRightTab}
                title={projectTitle}
                onTitleChange={setProjectTitle}
                summary={summary}
                onSummaryChange={setSummary}
                extraNotes={extraNotes}
                onExtraNotesChange={setExtraNotes}
                points={points}
                questions={questions}
                checkedIds={checkedIds}
                onToggleChecked={handleToggleChecked}
                onHighlightQuote={handleHighlightQuote}
                replyText={replyText}
                onReplyTextChange={setReplyText}
                onProposeUpdates={handleProposeUpdates}
                sampleReplyText={activeSampleId ? SAMPLE_REPLIES[activeSampleId] ?? null : null}
                replyLoading={replyLoading}
                replyError={replyError}
                replyProposal={replyProposal}
                manuallyEditedIds={manuallyEditedIds}
                canUndo={undoStack.length > 0}
                undoMessage={undoStack[undoStack.length - 1]?.message}
                onUndo={handleUndo}
                onApplyApproved={handleApplyApproved}
              />
            </div>
          </div>
        </main>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="paper-popover animate-fade-up pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border-[#c8d6cf] px-4 py-2 text-xs font-semibold text-[#111916] dark:border-[#2e4038] dark:text-[#eaf2ee]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
