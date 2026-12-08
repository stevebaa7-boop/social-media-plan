import React, { createContext, useContext, useEffect, useReducer, useRef, ReactNode } from 'react';
import { Post, Series, Idea, FieldStory, WeeklyTheme, ViewType, PostStatus, VisualStatus, AppRules, RuleChange, PlatformKey, ShortVideoContent } from './types';
import { SERIES, INITIAL_POSTS, FIELD_STORIES, WEEKLY_THEMES, IDEAS } from './data/initialData';
import {
  LAUNCH_MONTH,
  comparePosts,
  ensureMonthPosts,
  expectedAfternoons,
  titleForSlot,
} from './lib/generateProgram';
import { todayISO } from './lib/date';
import { emptyMetrics } from './lib/engagement';
import { DEFAULT_RULES, diffRuleChanges, validateCharTargets } from './lib/rules';
import { isValidReminderTime } from './lib/reminder';
import { deleteDraft, saveDraft } from './lib/drafts';
import { updateShort } from './lib/shorts';
import { clearState, loadState, saveState, PersistedState } from './lib/storage';

interface AppState {
  posts: Post[];
  series: Series[];
  ideas: Idea[];
  fieldStories: FieldStory[];
  weeklyThemes: WeeklyTheme[];
  currentView: ViewType;
  selectedMonth: string; // YYYY-MM
  selectedPostId: string | null;
  sidebarOpen: boolean;
  autoGenerate: boolean;
  dismissedSuggestions: string[];
  rules: AppRules;
  ruleChanges: RuleChange[];
}

type Action =
  | { type: 'SET_VIEW'; payload: ViewType }
  | { type: 'SET_MONTH'; payload: string }
  | { type: 'SELECT_POST'; payload: string | null }
  | { type: 'UPDATE_POST'; payload: { id: string; updates: Partial<Post> } }
  | { type: 'UPDATE_POST_PLATFORM'; payload: { id: string; platform: 'linkedin' | 'facebook' | 'x'; text: string } }
  | { type: 'TOGGLE_QA'; payload: { postId: string; checkIndex: number } }
  | { type: 'SET_POST_STATUS'; payload: { id: string; status: PostStatus } }
  | { type: 'SET_VISUAL_STATUS'; payload: { id: string; status: VisualStatus } }
  | { type: 'UPDATE_POST_METRICS'; payload: { id: string; updates: Partial<NonNullable<Post['metrics']>> } }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'TOGGLE_AUTO_GENERATE' }
  | { type: 'GENERATE_MONTH'; payload?: string }
  | { type: 'ADD_IDEA'; payload: Idea }
  | { type: 'UPDATE_IDEA'; payload: { id: string; updates: Partial<Idea> } }
  | { type: 'UPDATE_SERIES'; payload: { id: string; updates: Partial<Series> } }
  | { type: 'MOVE_POST'; payload: { id: string; newDate: string; newSlot: 'morning' | 'afternoon' } }
  | { type: 'RESET_STATE' }
  | { type: 'IMPORT_STATE'; payload: PersistedState }
  | { type: 'DISMISS_SUGGESTION'; payload: string }
  | { type: 'RESTORE_SUGGESTIONS' }
  | { type: 'UPDATE_RULES'; payload: { rules: AppRules; reason: string } }
  | { type: 'SAVE_POST_DRAFT'; payload: { id: string; platform: PlatformKey; name: string } }
  | { type: 'DELETE_POST_DRAFT'; payload: { id: string; platform: PlatformKey; draftId: string } }
  | { type: 'UPDATE_POST_SHORT'; payload: { id: string; channel: 'youtube' | 'tiktok'; updates: Partial<ShortVideoContent> } };

function defaultState(): AppState {
  return {
    posts: INITIAL_POSTS,
    series: SERIES,
    ideas: IDEAS,
    fieldStories: FIELD_STORIES,
    weeklyThemes: WEEKLY_THEMES,
    currentView: 'dashboard',
    selectedMonth: '2026-12',
    selectedPostId: null,
    sidebarOpen: true,
    autoGenerate: true,
    dismissedSuggestions: [],
    rules: DEFAULT_RULES,
    ruleChanges: [],
  };
}

function toPersisted(state: AppState): PersistedState {
  return {
    posts: state.posts,
    series: state.series,
    ideas: state.ideas,
    fieldStories: state.fieldStories,
    weeklyThemes: state.weeklyThemes,
    selectedMonth: state.selectedMonth,
    autoGenerate: state.autoGenerate,
    dismissedSuggestions: state.dismissedSuggestions,
    rules: state.rules,
    ruleChanges: state.ruleChanges,
  };
}

/** Fills the missing slots of a month without touching existing posts. */
function withMonthProgram(state: AppState, month: string): AppState {
  if (month < LAUNCH_MONTH) return state;
  const posts = ensureMonthPosts(state.posts, month, state.series, state.weeklyThemes);
  if (posts === state.posts) return state;
  return { ...state, posts };
}

/** Restores the last local session, then completes its month if needed. */
function createInitialState(_initial: null): AppState {
  const base = defaultState();
  const persisted = loadState();
  if (!persisted) return base;

  const merged: AppState = {
    ...base,
    ...persisted,
    currentView: 'dashboard',
    selectedPostId: null,
    sidebarOpen: base.sidebarOpen,
  };
  return merged.autoGenerate ? withMonthProgram(merged, merged.selectedMonth) : merged;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, currentView: action.payload };
    case 'SET_MONTH': {
      const next = { ...state, selectedMonth: action.payload };
      return state.autoGenerate ? withMonthProgram(next, action.payload) : next;
    }
    case 'SELECT_POST':
      return { ...state, selectedPostId: action.payload, currentView: action.payload ? 'editor' : state.currentView };
    case 'UPDATE_POST':
      return {
        ...state,
        posts: state.posts.map(p => p.id === action.payload.id ? { ...p, ...action.payload.updates } : p),
      };
    case 'UPDATE_POST_PLATFORM': {
      const { id, platform, text } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p => {
          if (p.id !== id) return p;
          const charCount = text.length;
          return {
            ...p,
            platforms: {
              ...p.platforms,
              [platform]: { ...p.platforms[platform], text, charCount },
            },
          };
        }),
      };
    }
    case 'TOGGLE_QA': {
      const { postId, checkIndex } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p => {
          if (p.id !== postId) return p;
          const newChecks = [...p.qaChecks];
          newChecks[checkIndex] = !newChecks[checkIndex];
          return { ...p, qaChecks: newChecks };
        }),
      };
    }
    case 'SET_POST_STATUS':
      return {
        ...state,
        posts: state.posts.map(p => p.id === action.payload.id ? { ...p, status: action.payload.status } : p),
      };
    case 'SET_VISUAL_STATUS':
      return {
        ...state,
        posts: state.posts.map(p => p.id === action.payload.id ? { ...p, visualStatus: action.payload.status } : p),
      };
    case 'UPDATE_POST_METRICS': {
      const { id, updates } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p =>
          p.id === id
            ? { ...p, metrics: { ...emptyMetrics(), ...p.metrics, ...updates } }
            : p,
        ),
      };
    }
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'TOGGLE_AUTO_GENERATE': {
      const autoGenerate = !state.autoGenerate;
      const next = { ...state, autoGenerate };
      return autoGenerate ? withMonthProgram(next, state.selectedMonth) : next;
    }
    case 'GENERATE_MONTH':
      return withMonthProgram(state, action.payload ?? state.selectedMonth);
    case 'ADD_IDEA':
      return { ...state, ideas: [...state.ideas, action.payload] };
    case 'UPDATE_IDEA':
      return {
        ...state,
        ideas: state.ideas.map(idea => idea.id === action.payload.id ? { ...idea, ...action.payload.updates } : idea),
      };
    case 'UPDATE_SERIES':
      return {
        ...state,
        series: state.series.map(s => s.id === action.payload.id ? { ...s, ...action.payload.updates } : s),
      };
    case 'MOVE_POST': {
      const { id, newDate, newSlot } = action.payload;
      const moving = state.posts.find(p => p.id === id);
      if (!moving) return state;
      if (moving.date === newDate && moving.slot === newSlot) return state;

      const target = state.posts.find(p => p.date === newDate && p.slot === newSlot && p.id !== id);
      const movingSeries = state.series.find(s => s.id === moving.seriesId);
      const targetSeries = target ? state.series.find(s => s.id === target.seriesId) : undefined;

      return {
        ...state,
        posts: state.posts.map(p => {
          if (p.id === id) {
            return {
              ...p,
              date: newDate,
              slot: newSlot,
              title: movingSeries ? titleForSlot(p.title, movingSeries, newDate) : p.title,
            };
          }
          if (target && p.id === target.id && targetSeries) {
            return {
              ...p,
              date: moving.date,
              slot: moving.slot,
              title: titleForSlot(p.title, targetSeries, moving.date),
            };
          }
          return p;
        }),
      };
    }
    case 'UPDATE_RULES': {
      if (validateCharTargets(action.payload.rules.charTargets) !== null) return state;
      if (!isValidReminderTime(action.payload.rules.reminderTime)) return state;
      const at = new Date().toISOString();
      const changes = diffRuleChanges(
        state.rules,
        action.payload.rules,
        action.payload.reason,
        at,
        (index) => `rule-${Date.now()}-${index}`,
      );
      if (changes.length === 0) return state;
      return {
        ...state,
        rules: action.payload.rules,
        ruleChanges: [...changes, ...state.ruleChanges].slice(0, 50),
      };
    }
    case 'SAVE_POST_DRAFT': {
      const { id, platform, name } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p =>
          p.id === id ? saveDraft(p, platform, name, `draft-${Date.now()}`, new Date().toISOString()) : p,
        ),
      };
    }
    case 'DELETE_POST_DRAFT': {
      const { id, platform, draftId } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p => p.id === id ? deleteDraft(p, platform, draftId) : p),
      };
    }
    case 'UPDATE_POST_SHORT': {
      const { id, channel, updates } = action.payload;
      return {
        ...state,
        posts: state.posts.map(p => p.id === id ? updateShort(p, channel, updates) : p),
      };
    }
    case 'RESET_STATE': {
      clearState();
      return { ...defaultState(), sidebarOpen: state.sidebarOpen };
    }
    case 'DISMISS_SUGGESTION':
      return state.dismissedSuggestions.includes(action.payload)
        ? state
        : { ...state, dismissedSuggestions: [...state.dismissedSuggestions, action.payload] };
    case 'RESTORE_SUGGESTIONS':
      return { ...state, dismissedSuggestions: [] };
    case 'IMPORT_STATE': {
      const imported: AppState = {
        ...defaultState(),
        ...action.payload,
        currentView: 'dashboard',
        selectedPostId: null,
        sidebarOpen: state.sidebarOpen,
      };
      return imported.autoGenerate ? withMonthProgram(imported, imported.selectedMonth) : imported;
    }
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, createInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Debounced local save: one write once the user stops typing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveState(toPersisted(stateRef.current));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    state.posts,
    state.series,
    state.ideas,
    state.fieldStories,
    state.weeklyThemes,
    state.selectedMonth,
    state.autoGenerate,
    state.dismissedSuggestions,
    state.rules,
    state.ruleChanges,
  ]);

  // Flush on tab close / unmount so the last change is not lost.
  useEffect(() => {
    const flush = () => {
      saveState(toPersisted(stateRef.current));
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}

// Helper selectors
export function getMonthPosts(state: AppState) {
  return state.posts.filter(p => p.date.startsWith(state.selectedMonth));
}

export function getPostMetrics(state: AppState) {
  const monthPosts = getMonthPosts(state);
  const coveredSeries = new Set(monthPosts.map(p => p.seriesId));
  const activeSeries = state.series.filter(s => !s.paused);
  return {
    total: monthPosts.length,
    drafts: monthPosts.filter(p => p.status === 'draft').length,
    ready: monthPosts.filter(p => p.status === 'ready').length,
    scheduled: monthPosts.filter(p => p.status === 'scheduled').length,
    published: monthPosts.filter(p => p.status === 'published').length,
    visualsValidated: monthPosts.filter(p => p.visualStatus === 'model_validated').length,
    qaComplete: monthPosts.filter(p => p.qaChecks.every(c => c)).length,
    morningSlots: monthPosts.filter(p => p.slot === 'morning').length,
    afternoonSlots: monthPosts.filter(p => p.slot === 'afternoon').length,
    seriesCovered: coveredSeries.size,
    seriesTotal: activeSeries.length,
    expectedAfternoons: expectedAfternoons(state.series),
  };
}

export function getNextUnpublishedPost(state: AppState): Post | undefined {
  const today = todayISO();
  return [...state.posts]
    .filter(p => p.status !== 'published' && p.date >= today)
    .sort(comparePosts)[0];
}
