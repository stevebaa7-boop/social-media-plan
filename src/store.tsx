import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Post, Series, Idea, FieldStory, WeeklyTheme, ViewType, PostStatus, VisualStatus } from './types';
import { SERIES, INITIAL_POSTS, FIELD_STORIES, WEEKLY_THEMES, IDEAS } from './data/initialData';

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
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'ADD_IDEA'; payload: Idea }
  | { type: 'UPDATE_SERIES'; payload: { id: string; updates: Partial<Series> } }
  | { type: 'MOVE_POST'; payload: { id: string; newDate: string; newSlot: 'morning' | 'afternoon' } };

const initialState: AppState = {
  posts: INITIAL_POSTS,
  series: SERIES,
  ideas: IDEAS,
  fieldStories: FIELD_STORIES,
  weeklyThemes: WEEKLY_THEMES,
  currentView: 'dashboard',
  selectedMonth: '2026-12',
  selectedPostId: null,
  sidebarOpen: true,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, currentView: action.payload };
    case 'SET_MONTH':
      return { ...state, selectedMonth: action.payload };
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
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'ADD_IDEA':
      return { ...state, ideas: [...state.ideas, action.payload] };
    case 'UPDATE_SERIES':
      return {
        ...state,
        series: state.series.map(s => s.id === action.payload.id ? { ...s, ...action.payload.updates } : s),
      };
    case 'MOVE_POST':
      return {
        ...state,
        posts: state.posts.map(p =>
          p.id === action.payload.id
            ? { ...p, date: action.payload.newDate, slot: action.payload.newSlot }
            : p
        ),
      };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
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
  };
}

export function getNextUnpublishedPost(state: AppState): Post | undefined {
  const today = new Date().toISOString().split('T')[0];
  return state.posts
    .filter(p => p.status !== 'published' && p.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}
