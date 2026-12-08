import { useRef, useState } from 'react';
import { AppProvider, useApp, getMonthPosts, getPostMetrics } from './store';
import { ViewType, Series, Post, AppRules, PlatformKey } from './types';
import { QA_CHECKS } from './data/initialData';
import { comparePosts, detectGaps } from './lib/generateProgram';
import { WEEKDAY_NAMES_FR, formatMonthFr, getWeekday, todayISO } from './lib/date';
import { parseState, serializeState } from './lib/storage';
import { downloadText } from './lib/files';
import { monthToMarkdown } from './lib/exportMarkdown';
import { ideaFromSuggestion, suggestIdeas } from './lib/suggestions';
import { parsePostDragId, parseSlotDropId, postDragId, slotDropId } from './lib/dnd';
import { validateCharTargets } from './lib/rules';
import { getDailyReminder, isValidReminderTime } from './lib/reminder';
import { postsToCsv } from './lib/exportCsv';
import {
  formatWeekRangeFr,
  isWithinTarget,
  postsForWeek,
  shiftWeek,
  weekDates,
  weekStartFor,
  weekTasks,
} from './lib/week';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  METRIC_FIELDS,
  METRIC_LABELS_FR,
  MetricField,
  Metrics,
  compareSlots,
  emptyMetrics,
  engagementInsights,
  hasMetrics,
  interactions,
  measuredPosts,
  seriesStats,
  totalMetrics,
} from './lib/engagement';
import {
  LayoutDashboard, Calendar, Layers, Lightbulb, Edit3,
  ShieldCheck, Image, Map, Settings, Menu, X, ChevronRight,
  Sparkles, AlertTriangle, CheckCircle2,
  Download, Upload, RotateCcw, Database, BarChart3, CalendarDays
} from 'lucide-react';

const STATUS_LABELS: Record<string, string> = {
  idea: 'Idée',
  draft: 'Brouillon',
  ready: 'Prêt',
  scheduled: 'Programmé',
  published: 'Publié',
};

const VISUAL_LABELS: Record<string, string> = {
  none: '—',
  brief_ready: 'Brief prêt',
  model_validated: 'Validé',
  to_redo: 'À refaire',
};

function Sidebar() {
  const { state, dispatch } = useApp();

  const navItems: { view: ViewType; icon: React.ReactNode; label: string }[] = [
    { view: 'dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { view: 'week', icon: <CalendarDays size={20} />, label: 'Semaine' },
    { view: 'planning', icon: <Calendar size={20} />, label: 'Planning' },
    { view: 'series', icon: <Layers size={20} />, label: `Séries (${state.series.length})` },
    { view: 'ideas', icon: <Lightbulb size={20} />, label: 'Bibliothèque' },
    { view: 'editor', icon: <Edit3 size={20} />, label: 'Rédaction' },
    { view: 'qa', icon: <ShieldCheck size={20} />, label: 'Check-list QA' },
    { view: 'visuals', icon: <Image size={20} />, label: 'Visuels' },
    { view: 'metrics', icon: <BarChart3 size={20} />, label: 'Mesure' },
    { view: 'roadmap', icon: <Map size={20} />, label: 'Roadmap' },
    { view: 'settings', icon: <Settings size={20} />, label: 'Règles' },
  ];

  return (
    <aside className={`fixed left-0 top-0 h-full z-40 transition-all duration-300 ${state.sidebarOpen ? 'w-64' : 'w-16'} bg-[#0D1530] border-r border-[#1E2A4A]`}>
      <div className="flex items-center justify-between p-4 border-b border-[#1E2A4A]">
        {state.sidebarOpen && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#2BD9C5] flex items-center justify-center">
              <span className="text-[#0A1128] font-bold text-sm">DO</span>
            </div>
            <span className="text-white font-semibold text-sm">DailyOps</span>
          </div>
        )}
        <button
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
          className="text-[#94A3B8] hover:text-white p-1"
        >
          {state.sidebarOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <nav className="mt-4 px-2 space-y-1">
        {navItems.map(item => (
          <button
            key={item.view}
            onClick={() => dispatch({ type: 'SET_VIEW', payload: item.view })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              state.currentView === item.view
                ? 'bg-[#2BD9C5]/10 text-[#2BD9C5]'
                : 'text-[#94A3B8] hover:text-white hover:bg-[#1E2A4A]/50'
            }`}
          >
            {item.icon}
            {state.sidebarOpen && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {state.sidebarOpen && (
        <div className="absolute bottom-4 left-4 right-4 p-3 bg-[#111C44] rounded-lg border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">Principe fondateur</p>
          <p className="text-xs text-[#2BD9C5] mt-1 font-medium">La plateforme organise, l'humain publie.</p>
        </div>
      )}
    </aside>
  );
}

function Dashboard() {
  const { state, dispatch } = useApp();
  const monthPosts = getMonthPosts(state);
  const metrics = getPostMetrics(state);
  const gaps = detectGaps(state.selectedMonth, state.series, state.posts);

  const today = todayISO();
  const nextPost = [...state.posts]
    .filter(p => p.status !== 'published' && p.date >= today)
    .sort(comparePosts)[0];
  const now = new Date();
  const reminder = getDailyReminder(
    state.posts,
    today,
    now.getHours() * 60 + now.getMinutes(),
    state.rules.reminderTime,
  );

  const attentionPoints: string[] = [];
  const postsNeedingText = monthPosts.filter(p => !p.platforms.linkedin.text && p.status === 'draft').length;
  if (postsNeedingText > 0) attentionPoints.push(`${postsNeedingText} posts sans texte LinkedIn`);
  
  const postsNeedingVisual = monthPosts.filter(p => p.visualStatus === 'none' && p.status !== 'draft').length;
  if (postsNeedingVisual > 0) attentionPoints.push(`${postsNeedingVisual} visuels à créer`);
  
  const unvalidatedStories = state.fieldStories.filter(fs => fs.toValidate);
  if (unvalidatedStories.length > 0) attentionPoints.push(`${unvalidatedStories.length} récits terrain à valider (${unvalidatedStories.map(s => s.code).join(', ')})`);

  // Calendar grid for current month
  const [year, month] = state.selectedMonth.split('-').map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const daysInMonth = lastDay.getDate();
  const startDayOfWeek = (firstDay.getDay() + 6) % 7; // Monday-first grid

  const calendarDays = [];
  for (let i = 0; i < startDayOfWeek; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const getPostsForDay = (day: number) => {
    const dateStr = `${state.selectedMonth}-${String(day).padStart(2, '0')}`;
    return monthPosts.filter(p => p.date === dateStr);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-[#F59E0B]/20 text-[#F59E0B]';
      case 'ready': return 'bg-[#2BD9C5]/20 text-[#2BD9C5]';
      case 'scheduled': return 'bg-[#3B82F6]/20 text-[#3B82F6]';
      case 'published': return 'bg-[#10B981]/20 text-[#10B981]';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tableau de bord</h1>
          <p className="text-[#94A3B8] text-sm mt-1">
            {formatMonthFr(state.selectedMonth)} · {metrics.morningSlots} matins · {metrics.afternoonSlots}/{gaps.expectedAfternoons} après-midis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => dispatch({ type: 'GENERATE_MONTH' })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-sm font-medium hover:bg-[#2BD9C5]/90"
          >
            <Sparkles size={14} /> Compléter le mois
          </button>
          <button
            onClick={() => {
              const d = new Date(year, month - 2, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            ← Précédent
          </button>
          <button
            onClick={() => {
              const d = new Date(year, month, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            Suivant →
          </button>
        </div>
      </div>

      {/* Conditional 9h reminder */}
      {reminder && (
        <div className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
          reminder.late ? 'bg-[#F59E0B]/5 border-[#F59E0B]/30' : 'bg-[#2BD9C5]/5 border-[#2BD9C5]/30'
        }`}>
          <div>
            <p className={`text-sm font-medium ${reminder.late ? 'text-[#F59E0B]' : 'text-[#2BD9C5]'}`}>
              {reminder.late ? 'Le post de 9h n\'est pas marqué publié' : 'Rappel : le post de 9h approche'}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1">{reminder.post.title} · publication toujours manuelle.</p>
          </div>
          <button
            onClick={() => dispatch({ type: 'SELECT_POST', payload: reminder.post.id })}
            className="px-3 py-1.5 bg-[#1E2A4A] text-white rounded-lg text-xs hover:bg-[#2BD9C5]/20"
          >
            Ouvrir le post
          </button>
        </div>
      )}

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Planifiés', value: metrics.total, color: 'text-white' },
          { label: 'Brouillons', value: metrics.drafts, color: 'text-[#F59E0B]' },
          { label: 'Prêts', value: metrics.ready, color: 'text-[#2BD9C5]' },
          { label: 'Programmés', value: metrics.scheduled, color: 'text-[#3B82F6]' },
          { label: 'Publiés', value: metrics.published, color: 'text-[#10B981]' },
          { label: 'Visuels ✓', value: metrics.visualsValidated, color: 'text-[#8B5CF6]' },
          { label: 'QA 10/10', value: metrics.qaComplete, color: 'text-[#EC4899]' },
          { label: 'Séries', value: `${metrics.seriesCovered}/${metrics.seriesTotal}`, color: metrics.seriesCovered === metrics.seriesTotal ? 'text-[#10B981]' : 'text-[#F59E0B]' },
        ].map(m => (
          <div key={m.label} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
            <p className="text-xs text-[#94A3B8]">{m.label}</p>
            <p className={`text-2xl font-bold mt-1 ${m.color}`}>{m.value}</p>
          </div>
        ))}
      </div>

      {/* Next post + Attention points */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Next post */}
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-[#94A3B8] mb-3">Prochain post</h3>
          {nextPost ? (
            <div className="space-y-2">
              <p className="text-white font-medium">{nextPost.title}</p>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(nextPost.status)}`}>
                  {STATUS_LABELS[nextPost.status] ?? nextPost.status}
                </span>
                <span className="text-xs text-[#94A3B8]">{nextPost.date} • {nextPost.slot === 'morning' ? '9h' : 'Après-midi'}</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-[#94A3B8]">QA: {nextPost.qaChecks.filter(c => c).length}/10</span>
                <span className="text-xs text-[#94A3B8]">•</span>
                <span className="text-xs text-[#94A3B8]">Visuel: {VISUAL_LABELS[nextPost.visualStatus] ?? nextPost.visualStatus}</span>
              </div>
              <button
                onClick={() => dispatch({ type: 'SELECT_POST', payload: nextPost.id })}
                className="mt-3 px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-sm font-medium hover:bg-[#2BD9C5]/90"
              >
                Ouvrir →
              </button>
            </div>
          ) : (
            <p className="text-[#94A3B8] text-sm">Tout est publié ! 🎉</p>
          )}
        </div>

        {/* Attention points */}
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-[#94A3B8] mb-3">Points d'attention</h3>
          {attentionPoints.length > 0 ? (
            <ul className="space-y-2">
              {attentionPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[#F59E0B]">
                  <span className="mt-0.5">⚠</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#10B981] text-sm">✓ Tout est en ordre</p>
          )}
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-[#94A3B8] mb-4">Calendrier — {new Date(year, month - 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h3>
        <div className="grid grid-cols-7 gap-1">
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => (
            <div key={d} className="text-center text-xs text-[#94A3B8] py-2 font-medium">{d}</div>
          ))}
          {calendarDays.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} className="aspect-square" />;
            const dayPosts = getPostsForDay(day);
            const isToday = `${state.selectedMonth}-${String(day).padStart(2, '0')}` === today;
            return (
              <div
                key={day}
                className={`aspect-square rounded-lg p-1 border text-xs ${
                  isToday ? 'border-[#2BD9C5] bg-[#2BD9C5]/5' : 'border-[#1E2A4A] bg-[#0D1530]'
                }`}
              >
                <span className={`text-xs font-medium ${isToday ? 'text-[#2BD9C5]' : 'text-[#94A3B8]'}`}>{day}</span>
                <div className="mt-0.5 space-y-0.5">
                  {dayPosts.slice(0, 2).map(p => (
                    <button
                      key={p.id}
                      onClick={() => dispatch({ type: 'SELECT_POST', payload: p.id })}
                      className={`w-full text-left truncate px-1 py-0.5 rounded text-[10px] ${statusColor(p.status)}`}
                    >
                      {p.seriesId.replace(/-/g, ' ').slice(0, 12)}
                    </button>
                  ))}
                  {dayPosts.length > 2 && (
                    <span className="text-[10px] text-[#94A3B8] px-1">+{dayPosts.length - 2}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick access */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { view: 'week' as ViewType, label: 'Semaine', icon: <CalendarDays size={18} /> },
          { view: 'planning' as ViewType, label: 'Planning', icon: <Calendar size={18} /> },
          { view: 'series' as ViewType, label: 'Séries', icon: <Layers size={18} /> },
          { view: 'ideas' as ViewType, label: 'Bibliothèque', icon: <Lightbulb size={18} /> },
          { view: 'editor' as ViewType, label: 'Rédaction', icon: <Edit3 size={18} /> },
          { view: 'qa' as ViewType, label: 'Check-list QA', icon: <ShieldCheck size={18} /> },
          { view: 'visuals' as ViewType, label: 'Visuels', icon: <Image size={18} /> },
          { view: 'metrics' as ViewType, label: 'Mesure', icon: <BarChart3 size={18} /> },
          { view: 'roadmap' as ViewType, label: 'Roadmap', icon: <Map size={18} /> },
          { view: 'settings' as ViewType, label: 'Règles', icon: <Settings size={18} /> },
        ].map(item => (
          <button
            key={item.view}
            onClick={() => dispatch({ type: 'SET_VIEW', payload: item.view })}
            className="flex items-center gap-3 p-4 bg-[#111C44] rounded-xl border border-[#1E2A4A] hover:border-[#2BD9C5]/30 transition-colors"
          >
            <div className="text-[#2BD9C5]">{item.icon}</div>
            <span className="text-sm text-white font-medium">{item.label}</span>
            <ChevronRight size={14} className="text-[#94A3B8] ml-auto" />
          </button>
        ))}
      </div>
    </div>
  );
}

function WeekView() {
  const { state, dispatch } = useApp();
  const [weekStart, setWeekStart] = useState(() => weekStartFor(todayISO()));
  const [seriesFilter, setSeriesFilter] = useState('all');
  const [pendingOnly, setPendingOnly] = useState(false);

  const allWeekPosts = postsForWeek(state.posts, weekStart);
  const tasks = weekTasks(allWeekPosts);
  const filtered = allWeekPosts.filter(post =>
    (seriesFilter === 'all' || post.seriesId === seriesFilter) &&
    (!pendingOnly || post.status !== 'published'),
  );

  const platformChip = (post: Post, platform: PlatformKey, label: string) => {
    const content = post.platforms[platform];
    const within = isWithinTarget(post, platform, state.rules);
    return (
      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
        content.text.trim() === ''
          ? 'bg-[#1E2A4A] text-[#94A3B8]/60'
          : within
            ? 'bg-[#10B981]/10 text-[#10B981]'
            : 'bg-[#F59E0B]/10 text-[#F59E0B]'
      }`}>
        {label} {content.charCount}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Cette semaine</h1>
          <p className="text-[#94A3B8] text-sm mt-1">{formatWeekRangeFr(weekStart)} · {filtered.length} posts affichés</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekStart(shiftWeek(weekStart, -1))} className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white">←</button>
          <button onClick={() => setWeekStart(weekStartFor(todayISO()))} className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs hover:text-white">Aujourd'hui</button>
          <button onClick={() => setWeekStart(shiftWeek(weekStart, 1))} className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white">→</button>
        </div>
      </div>

      {/* Remaining work */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">Posts</p>
          <p className="text-xl font-bold text-white mt-1">{tasks.posts}</p>
        </div>
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">Non publiés</p>
          <p className={`text-xl font-bold mt-1 ${tasks.unpublished > 0 ? 'text-[#F59E0B]' : 'text-[#10B981]'}`}>{tasks.unpublished}</p>
        </div>
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">Textes manquants</p>
          <p className="text-xs text-white mt-2">LI {tasks.missingLinkedin} · FB {tasks.missingFacebook} · X {tasks.missingX}</p>
        </div>
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">Visuels à valider</p>
          <p className={`text-xl font-bold mt-1 ${tasks.visualsToValidate > 0 ? 'text-[#8B5CF6]' : 'text-[#10B981]'}`}>{tasks.visualsToValidate}</p>
        </div>
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <p className="text-xs text-[#94A3B8]">QA incomplet</p>
          <p className={`text-xl font-bold mt-1 ${tasks.qaIncomplete > 0 ? 'text-[#F59E0B]' : 'text-[#10B981]'}`}>{tasks.qaIncomplete}</p>
        </div>
      </div>

      {/* Filters + export */}
      <div className="flex flex-wrap items-center gap-3 bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
        <select
          value={seriesFilter}
          onChange={e => setSeriesFilter(e.target.value)}
          className="bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-xs text-white outline-none"
        >
          <option value="all">Toutes les séries</option>
          {state.series.map(series => <option key={series.id} value={series.id}>{series.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <input type="checkbox" checked={pendingOnly} onChange={e => setPendingOnly(e.target.checked)} className="accent-[#2BD9C5]" />
          À traiter uniquement (non publiés)
        </label>
        <button
          onClick={() => downloadText(`dailyops-semaine-${weekStart}.csv`, postsToCsv(filtered, state.series), 'text/csv')}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs hover:text-white"
        >
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Week list */}
      <div className="space-y-3">
        {weekDates(weekStart).map(date => {
          const dayPosts = filtered.filter(post => post.date === date);
          return (
            <div key={date} className="bg-[#111C44] rounded-xl border border-[#1E2A4A] overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2 bg-[#0D1530]">
                <span className="text-xs font-medium text-white">{WEEKDAY_NAMES_FR[getWeekday(date)]}</span>
                <span className="text-xs text-[#94A3B8]">{date}</span>
                <span className="text-[10px] text-[#94A3B8] ml-auto">{dayPosts.length} posts</span>
              </div>
              {dayPosts.length === 0 ? (
                <p className="px-4 py-3 text-[10px] text-[#94A3B8]/50 italic">Aucun post affiché</p>
              ) : (
                <div className="divide-y divide-[#1E2A4A]">
                  {dayPosts.map(post => (
                    <button
                      key={post.id}
                      onClick={() => dispatch({ type: 'SELECT_POST', payload: post.id })}
                      className="w-full text-left px-4 py-3 hover:bg-[#2BD9C5]/5 transition-colors"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-[#94A3B8]">{post.slot === 'morning' ? '9h' : 'PM'}</span>
                        <span className="text-xs text-white font-medium">{post.title}</span>
                        <span className="text-[10px] text-[#2BD9C5]">{state.series.find(s => s.id === post.seriesId)?.name}</span>
                        <span className="ml-auto text-[10px] text-[#94A3B8]">{STATUS_LABELS[post.status] ?? post.status}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {platformChip(post, 'linkedin', 'LI')}
                        {platformChip(post, 'facebook', 'FB')}
                        {platformChip(post, 'x', 'X')}
                        <span className="text-[10px] text-[#94A3B8]">QA {post.qaChecks.filter(Boolean).length}/10</span>
                        <span className="text-[10px] text-[#8B5CF6]">Visuel : {VISUAL_LABELS[post.visualStatus]}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DraggablePlanningPost({
  post,
  color,
  theme,
  statusClass,
  statusLabel,
  onOpen,
}: {
  post: Post;
  color: string;
  theme?: string;
  statusClass: string;
  statusLabel: string;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: postDragId(post.id) });

  return (
    <button
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      className={`w-full text-left mb-1 px-2 py-1.5 rounded-lg border transition-colors cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-40 border-[#2BD9C5]/40' : 'border-[#1E2A4A] hover:border-[#2BD9C5]/30'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-xs text-white truncate">{post.title.slice(0, 30)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1 mt-0.5">
        <span className={`px-1.5 py-0.5 rounded text-[10px] ${statusClass}`}>{statusLabel}</span>
        <span className="text-[10px] text-[#94A3B8]">QA:{post.qaChecks.filter(c => c).length}/10</span>
        {post.visualStatus !== 'none' && (
          <span className="text-[10px] text-[#8B5CF6]">{VISUAL_LABELS[post.visualStatus]}</span>
        )}
        {theme && <span className="text-[10px] text-[#2BD9C5]">#{theme}</span>}
      </div>
    </button>
  );
}

function PlanningSlot({
  date,
  slot,
  children,
}: {
  date: string;
  slot: 'morning' | 'afternoon';
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: slotDropId(date, slot) });
  return (
    <div
      ref={setNodeRef}
      className={`p-2 min-h-[60px] transition-colors ${isOver ? 'bg-[#2BD9C5]/10 ring-1 ring-inset ring-[#2BD9C5]/50' : 'bg-[#0D1530]'}`}
    >
      {children}
    </div>
  );
}

function Planning() {
  const { state, dispatch } = useApp();
  const [year, month] = state.selectedMonth.split('-').map(Number);
  const monthPosts = getMonthPosts(state);
  const gaps = detectGaps(state.selectedMonth, state.series, state.posts);
  const daysInMonth = new Date(year, month, 0).getDate();
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const activePost = activePostId ? monthPosts.find(p => p.id === activePostId) : undefined;

  const getPostsForDay = (day: number, slot: 'morning' | 'afternoon') => {
    const dateStr = `${state.selectedMonth}-${String(day).padStart(2, '0')}`;
    return monthPosts.filter(p => p.date === dateStr && p.slot === slot);
  };

  const getSeriesColor = (seriesId: string) => {
    return state.series.find(s => s.id === seriesId)?.color || '#94A3B8';
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-[#F59E0B]/20 text-[#F59E0B]',
      ready: 'bg-[#2BD9C5]/20 text-[#2BD9C5]',
      scheduled: 'bg-[#3B82F6]/20 text-[#3B82F6]',
      published: 'bg-[#10B981]/20 text-[#10B981]',
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const themeName = (themeId?: string) =>
    themeId ? state.weeklyThemes.find(theme => theme.id === themeId)?.name : undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Planning mensuel</h1>
          <p className="text-[#94A3B8] text-sm mt-1">
            {formatMonthFr(state.selectedMonth)} — {monthPosts.length} posts · {gaps.mornings} matins · {gaps.afternoons}/{gaps.expectedAfternoons} après-midis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => dispatch({ type: 'GENERATE_MONTH' })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-sm font-medium hover:bg-[#2BD9C5]/90"
          >
            <Sparkles size={14} /> Générer / compléter
          </button>
          <button
            onClick={() => {
              const d = new Date(year, month - 2, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            ←
          </button>
          <button
            onClick={() => {
              const d = new Date(year, month, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            →
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {['draft', 'ready', 'scheduled', 'published'].map(s => (
          <div key={s} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${statusBadge(s).split(' ')[0]}`} />
            <span className="text-xs text-[#94A3B8]">{STATUS_LABELS[s] ?? s}</span>
          </div>
        ))}
      </div>

      {/* Conformity */}
      <div className={`rounded-xl p-4 border ${
        gaps.complete ? 'bg-[#10B981]/5 border-[#10B981]/30' : 'bg-[#F59E0B]/5 border-[#F59E0B]/30'
      }`}>
        <div className="flex items-center gap-2">
          {gaps.complete ? (
            <CheckCircle2 size={16} className="text-[#10B981]" />
          ) : (
            <AlertTriangle size={16} className="text-[#F59E0B]" />
          )}
          <p className={`text-sm font-medium ${gaps.complete ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>
            {gaps.complete ? 'Programme conforme' : 'Programme incomplet — clique sur « Générer / compléter »'}
          </p>
        </div>
        <p className="text-xs text-[#94A3B8] mt-1">
          Règle : 1 matin/jour + 2 posts/mois par série bimensuelle. Attendu {gaps.expectedTotal} posts
          ({gaps.expectedMornings} matins + {gaps.expectedAfternoons} après-midis), actuel {gaps.total}.
        </p>
      </div>

      {/* Grid */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={event => setActivePostId(parsePostDragId(event.active.id))}
        onDragCancel={() => setActivePostId(null)}
        onDragEnd={event => {
          setActivePostId(null);
          const postId = parsePostDragId(event.active.id);
          const target = parseSlotDropId(event.over?.id);
          if (postId && target) {
            dispatch({ type: 'MOVE_POST', payload: { id: postId, newDate: target.date, newSlot: target.slot } });
          }
        }}
      >
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          {/* Header */}
          <div className="grid grid-cols-[60px_1fr_1fr] gap-px bg-[#1E2A4A] rounded-t-xl overflow-hidden">
            <div className="bg-[#0D1530] p-3 text-xs text-[#94A3B8] font-medium">Jour</div>
            <div className="bg-[#0D1530] p-3 text-xs text-[#94A3B8] font-medium text-center">🌅 Matin (9h)</div>
            <div className="bg-[#0D1530] p-3 text-xs text-[#94A3B8] font-medium text-center">🌇 Après-midi</div>
          </div>

          {/* Days */}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const dateStr = `${state.selectedMonth}-${String(day).padStart(2, '0')}`;
            const dayOfWeek = new Date(year, month - 1, day).getDay();
            const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
            const morningPosts = getPostsForDay(day, 'morning');
            const afternoonPosts = getPostsForDay(day, 'afternoon');

            return (
              <div key={day} className="grid grid-cols-[60px_1fr_1fr] gap-px bg-[#1E2A4A] border-b border-[#1E2A4A]">
                <div className="bg-[#0D1530] p-2 text-center">
                  <span className="text-xs text-white font-medium">{day}</span>
                  <span className="block text-[10px] text-[#94A3B8]">{dayNames[dayOfWeek]}</span>
                </div>
                <PlanningSlot date={dateStr} slot="morning">
                  {morningPosts.map(p => (
                    <DraggablePlanningPost
                      key={p.id}
                      post={p}
                      color={getSeriesColor(p.seriesId)}
                      theme={themeName(p.weeklyThemeId)}
                      statusClass={statusBadge(p.status)}
                      statusLabel={STATUS_LABELS[p.status] ?? p.status}
                      onOpen={() => dispatch({ type: 'SELECT_POST', payload: p.id })}
                    />
                  ))}
                  {morningPosts.length === 0 && (
                    <span className="text-[10px] text-[#94A3B8]/50 italic">—</span>
                  )}
                </PlanningSlot>
                <PlanningSlot date={dateStr} slot="afternoon">
                  {afternoonPosts.map(p => (
                    <DraggablePlanningPost
                      key={p.id}
                      post={p}
                      color={getSeriesColor(p.seriesId)}
                      theme={themeName(p.weeklyThemeId)}
                      statusClass={statusBadge(p.status)}
                      statusLabel={STATUS_LABELS[p.status] ?? p.status}
                      onOpen={() => dispatch({ type: 'SELECT_POST', payload: p.id })}
                    />
                  ))}
                  {afternoonPosts.length === 0 && (
                    <span className="text-[10px] text-[#94A3B8]/50 italic">—</span>
                  )}
                </PlanningSlot>
              </div>
            );
          })}
        </div>
      </div>
        <DragOverlay>
          {activePost ? (
            <div className="px-3 py-2 rounded-lg border border-[#2BD9C5]/50 bg-[#111C44] shadow-xl">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getSeriesColor(activePost.seriesId) }} />
                <span className="text-xs text-white">{activePost.title}</span>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <p className="text-xs text-[#94A3B8]">
        Glisse un post vers un autre créneau : le créneau occupé est échangé, et un post hors jour fixe devient « Special Edition ». Clique pour ouvrir la rédaction.
      </p>

      {/* Gap report */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">Trous et anomalies</h3>
          <span className={`px-2 py-0.5 rounded text-xs ${
            gaps.complete ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-[#F59E0B]/10 text-[#F59E0B]'
          }`}>
            {gaps.complete ? 'Aucun trou' : 'À corriger'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Matins manquants', value: gaps.missingMornings.length },
            { label: 'Après-midis manquants', value: gaps.missingAfternoons },
            { label: 'Posts hors jour fixe', value: gaps.wrongDay.length },
            { label: 'Créneaux en doublon', value: gaps.duplicateSlots.length },
          ].map(item => (
            <div key={item.label} className="bg-[#0D1530] rounded-lg p-3">
              <p className="text-xs text-[#94A3B8]">{item.label}</p>
              <p className={`text-lg font-bold mt-1 ${item.value === 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {gaps.missingMornings.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">Jours sans matin</p>
            <p className="text-xs text-[#F59E0B] mt-1">
              {gaps.missingMornings.slice(0, 10).join(', ')}
              {gaps.missingMornings.length > 10 ? ` … (+${gaps.missingMornings.length - 10})` : ''}
            </p>
          </div>
        )}

        {gaps.wrongDay.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">Posts hors jour fixe</p>
            <ul className="mt-1 space-y-1">
              {gaps.wrongDay.slice(0, 5).map(entry => (
                <li key={entry.id} className="text-xs text-[#F59E0B]">
                  {entry.date} — {entry.series} : attendu {entry.expected}, trouvé {entry.actual}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(gaps.uncovered.length > 0 || gaps.underCovered.length > 0 || gaps.stale.length > 0) && (
          <div className="grid md:grid-cols-3 gap-3">
            {gaps.uncovered.length > 0 && (
              <div className="bg-[#0D1530] rounded-lg p-3">
                <p className="text-xs font-medium text-[#EF4444]">Séries non couvertes</p>
                <p className="text-xs text-[#94A3B8] mt-1">{gaps.uncovered.join(', ')}</p>
              </div>
            )}
            {gaps.underCovered.length > 0 && (
              <div className="bg-[#0D1530] rounded-lg p-3">
                <p className="text-xs font-medium text-[#F59E0B]">Fréquence incomplète</p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {gaps.underCovered.map(item => `${item.series} ${item.actual}/${item.expected}`).join(', ')}
                </p>
              </div>
            )}
            {gaps.stale.length > 0 && (
              <div className="bg-[#0D1530] rounded-lg p-3">
                <p className="text-xs font-medium text-[#F59E0B]">Non couvertes depuis &gt; 1 mois</p>
                <p className="text-xs text-[#94A3B8] mt-1">{gaps.stale.map(item => item.series).join(', ')}</p>
              </div>
            )}
          </div>
        )}

        <div>
          <p className="text-xs font-medium text-[#94A3B8] mb-2">Couverture des séries</p>
          <div className="flex flex-wrap gap-2">
            {state.series.filter(s => !s.paused).map(s => {
              const count = monthPosts.filter(p => p.seriesId === s.id).length;
              const expected = s.frequency === 'twice_monthly' ? 2 : undefined;
              const ok = expected === undefined ? count > 0 : count === expected;
              return (
                <span
                  key={s.id}
                  className={`px-2 py-1 rounded-lg text-xs border ${
                    ok
                      ? 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/20'
                      : 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20'
                  }`}
                >
                  {s.name} {count}{expected !== undefined ? `/${expected}` : ''}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SeriesView() {
  const { state, dispatch } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    name: string;
    fixedDay: string;
    frequency: Series['frequency'];
    paused: boolean;
  } | null>(null);

  const weeklySeries = state.series.filter(s => s.frequency === 'weekly');
  const biMonthlySeries = state.series.filter(s => s.frequency === 'twice_monthly');
  const activeWeekly = weeklySeries.filter(s => !s.paused).length;
  const activeBiMonthly = biMonthlySeries.filter(s => !s.paused).length;
  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  const startEdit = (series: Series) => {
    setEditingId(series.id);
    setDraft({
      name: series.name,
      fixedDay: series.fixedDay === undefined ? 'flexible' : String(series.fixedDay),
      frequency: series.frequency,
      paused: series.paused,
    });
  };

  const saveEdit = () => {
    if (!editingId || !draft) return;
    const name = draft.name.trim();
    if (!name) return;
    dispatch({
      type: 'UPDATE_SERIES',
      payload: {
        id: editingId,
        updates: {
          name,
          fixedDay: draft.fixedDay === 'flexible' ? undefined : Number(draft.fixedDay),
          frequency: draft.frequency,
          paused: draft.paused,
        },
      },
    });
    setEditingId(null);
    setDraft(null);
  };

  const renderSeriesCard = (s: Series) => (
    <div key={s.id} className={`bg-[#111C44] rounded-xl p-4 border ${s.paused ? 'border-[#F59E0B]/20 opacity-70' : 'border-[#1E2A4A]'}`}>
      {editingId === s.id && draft ? (
        <div className="space-y-3">
          <label className="block">
            <span className="text-[10px] text-[#94A3B8]">Nom</span>
            <input
              value={draft.name}
              onChange={e => setDraft({ ...draft, name: e.target.value })}
              className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-2 py-1.5 text-xs text-white focus:border-[#2BD9C5]/50 outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] text-[#94A3B8]">Jour fixe</span>
              <select
                value={draft.fixedDay}
                onChange={e => setDraft({ ...draft, fixedDay: e.target.value })}
                className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-2 py-1.5 text-xs text-white focus:border-[#2BD9C5]/50 outline-none"
              >
                <option value="flexible">Flexible</option>
                {dayNames.map((day, index) => <option key={day} value={index}>{day}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-[#94A3B8]">Fréquence</span>
              <select
                value={draft.frequency}
                onChange={e => setDraft({ ...draft, frequency: e.target.value as Series['frequency'] })}
                className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-2 py-1.5 text-xs text-white focus:border-[#2BD9C5]/50 outline-none"
              >
                <option value="weekly">Hebdomadaire</option>
                <option value="twice_monthly">2×/mois</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <input
              type="checkbox"
              checked={draft.paused}
              onChange={e => setDraft({ ...draft, paused: e.target.checked })}
              className="accent-[#2BD9C5]"
            />
            Série en pause (exclue de la génération)
          </label>
          <p className="text-[10px] text-[#F59E0B]">
            Les posts déjà générés ne sont ni déplacés ni supprimés : la règle s'applique à la prochaine génération.
          </p>
          <div className="flex items-center gap-2">
            <button onClick={saveEdit} className="px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium">Enregistrer</button>
            <button onClick={() => { setEditingId(null); setDraft(null); }} className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs">Annuler</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
            <h3 className="text-sm font-medium text-white">{s.name}</h3>
            {s.paused && <span className="px-1.5 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded text-[10px]">Pause</span>}
          </div>
          <p className="text-xs text-[#94A3B8] mb-2">{s.promise}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 bg-[#2BD9C5]/10 text-[#2BD9C5] rounded text-xs">
              {s.frequency === 'weekly' ? (s.fixedDay !== undefined ? dayNames[s.fixedDay] : 'Flexible') : '2×/mois'}
            </span>
            {s.frequency === 'twice_monthly' && s.fixedDay !== undefined && (
              <span className="px-2 py-0.5 bg-[#1E2A4A] text-[#94A3B8] rounded text-xs">{dayNames[s.fixedDay]}</span>
            )}
            <span className="px-2 py-0.5 bg-[#1E2A4A] text-[#94A3B8] rounded text-xs">{s.pillar}</span>
            <button
              onClick={() => startEdit(s)}
              className="ml-auto px-2 py-1 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px] hover:text-white"
            >
              Modifier
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Séries éditoriales</h1>
        <p className="text-[#94A3B8] text-sm mt-1">
          {state.series.length} séries — {activeWeekly} hebdomadaires et {activeBiMonthly} bimensuelles actives
        </p>
      </div>

      {/* Weekly */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Hebdomadaires ({weeklySeries.length})</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {weeklySeries.map(renderSeriesCard)}
        </div>
      </div>

      {/* Bi-monthly */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Deux fois par mois ({biMonthlySeries.length})</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {biMonthlySeries.map(renderSeriesCard)}
        </div>
      </div>

      {/* Rules reminder */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#2BD9C5]/20">
        <h3 className="text-sm font-medium text-[#2BD9C5] mb-2">Règles des séries à jour fixe</h3>
        <ul className="space-y-1 text-xs text-[#94A3B8]">
          <li>• Root Cause Monday → toujours le lundi. Hors lundi → « Root Cause — Special Edition »</li>
          <li>• Network Deep Dive → toujours le mardi</li>
          <li>• DailyOps Minute → toujours le mercredi</li>
          <li>• Incident Breakdown → toujours le jeudi</li>
          <li>• Firewall Friday → toujours le vendredi</li>
          <li>• Week in Review → toujours le samedi</li>
          <li>• Sunday Ops Tip / Behind DailyOps → alternance le dimanche</li>
        </ul>
        <p className="text-xs text-[#94A3B8] mt-3">
          « Modifier » permet de changer le nom, le jour, la fréquence ou de mettre une série en pause.
        </p>
      </div>
    </div>
  );
}

function IdeasLibrary() {
  const { state, dispatch } = useApp();
  const [tab, setTab] = useState<'suggestions' | 'ideas' | 'stories' | 'themes'>('suggestions');
  const [ideaForm, setIdeaForm] = useState<{
    id: string | null;
    title: string;
    description: string;
    seriesId: string;
  } | null>(null);

  const suggestions = suggestIdeas({
    ideas: state.ideas,
    fieldStories: state.fieldStories,
    weeklyThemes: state.weeklyThemes,
    posts: state.posts,
    series: state.series,
    dismissed: state.dismissedSuggestions,
    today: todayISO(),
  });

  const acceptSuggestion = (suggestionId: string) => {
    const suggestion = suggestions.find(s => s.id === suggestionId);
    if (!suggestion) return;
    const idea = ideaFromSuggestion(suggestion, `idea-sug-${Date.now()}`, todayISO());
    dispatch({ type: 'ADD_IDEA', payload: idea });
    dispatch({ type: 'DISMISS_SUGGESTION', payload: suggestion.id });
  };

  const saveIdea = () => {
    if (!ideaForm) return;
    const title = ideaForm.title.trim();
    if (!title) return;
    const updates = {
      title,
      description: ideaForm.description.trim(),
      seriesId: ideaForm.seriesId || undefined,
    };
    if (ideaForm.id) {
      dispatch({ type: 'UPDATE_IDEA', payload: { id: ideaForm.id, updates } });
    } else {
      dispatch({
        type: 'ADD_IDEA',
        payload: {
          id: `idea-${Date.now()}`,
          ...updates,
          source: 'reserve',
          status: 'active',
          createdAt: todayISO(),
        },
      });
    }
    setIdeaForm(null);
  };

  const kindLabel = (kind: 'field_story' | 'weekly_theme' | 'idea') => {
    switch (kind) {
      case 'field_story': return 'Récit';
      case 'weekly_theme': return 'Thème';
      case 'idea': return 'Idée';
    }
  };

  const kindColor = (kind: 'field_story' | 'weekly_theme' | 'idea') => {
    switch (kind) {
      case 'field_story': return 'bg-[#2BD9C5]/10 text-[#2BD9C5]';
      case 'weekly_theme': return 'bg-[#8B5CF6]/10 text-[#8B5CF6]';
      case 'idea': return 'bg-[#F59E0B]/10 text-[#F59E0B]';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Bibliothèque d'idées</h1>
        <p className="text-[#94A3B8] text-sm mt-1">Idées, récits terrain et thèmes hebdomadaires</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#0D1530] p-1 rounded-xl w-fit">
        {[
          { key: 'suggestions' as const, label: `Suggestions (${suggestions.length})` },
          { key: 'ideas' as const, label: `Idées (${state.ideas.length})` },
          { key: 'stories' as const, label: `Récits (${state.fieldStories.length})` },
          { key: 'themes' as const, label: `Thèmes (${state.weeklyThemes.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm transition-colors ${
              tab === t.key ? 'bg-[#2BD9C5] text-[#0A1128] font-medium' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Suggestions (V4) */}
      {tab === 'suggestions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 bg-[#111C44] rounded-xl p-4 border border-[#2BD9C5]/20">
            <div className="flex items-start gap-3">
              <Sparkles size={18} className="text-[#2BD9C5] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-white">Pistes dérivées de tes données</h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Chaque suggestion vient d'une idée en réserve, d'un récit non planifié ou d'un angle de thème inutilisé.
                  Rien n'est inventé : la source et la raison sont affichées, et rien n'est planifié sans ton accord.
                </p>
              </div>
            </div>
            {state.dismissedSuggestions.length > 0 && (
              <button
                onClick={() => dispatch({ type: 'RESTORE_SUGGESTIONS' })}
                className="shrink-0 px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs hover:text-white"
              >
                Réafficher les ignorées ({state.dismissedSuggestions.length})
              </button>
            )}
          </div>

          {suggestions.length === 0 ? (
            <div className="bg-[#111C44] rounded-xl p-6 border border-[#1E2A4A] text-center">
              <p className="text-sm text-white">Aucune suggestion pour l'instant.</p>
              <p className="text-xs text-[#94A3B8] mt-1">
                Ajoute une idée, un récit ou un thème, ou réaffiche les suggestions ignorées.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {suggestions.map(suggestion => (
                <div key={suggestion.id} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A] flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium text-white">{suggestion.title}</h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] shrink-0 ${kindColor(suggestion.kind)}`}>
                      {kindLabel(suggestion.kind)}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-2">{suggestion.description}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="px-2 py-0.5 bg-[#0D1530] text-[#2BD9C5] rounded text-[10px]">{suggestion.sourceLabel}</span>
                    {suggestion.seriesId && (
                      <span className="px-2 py-0.5 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px]">
                        {state.series.find(s => s.id === suggestion.seriesId)?.name}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-2">{suggestion.reason}</p>
                  {suggestion.warning && (
                    <p className="text-[11px] text-[#F59E0B] mt-2">⚠ {suggestion.warning}</p>
                  )}
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#1E2A4A]">
                    {suggestion.kind !== 'idea' ? (
                      <button
                        onClick={() => acceptSuggestion(suggestion.id)}
                        className="px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium hover:bg-[#2BD9C5]/90"
                      >
                        Ajouter aux idées
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">Déjà dans la bibliothèque</span>
                    )}
                    <button
                      onClick={() => dispatch({ type: 'DISMISS_SUGGESTION', payload: suggestion.id })}
                      className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs hover:text-white"
                    >
                      Ignorer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ideas */}
      {tab === 'ideas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#94A3B8]">Crée, modifie ou archive tes idées. Elles restent sans date jusqu'à ce que tu les places.</p>
            <button
              onClick={() => setIdeaForm({ id: null, title: '', description: '', seriesId: '' })}
              className="shrink-0 px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium hover:bg-[#2BD9C5]/90"
            >
              + Nouvelle idée
            </button>
          </div>

          {ideaForm && (
            <div className="bg-[#111C44] rounded-xl p-4 border border-[#2BD9C5]/30 space-y-3">
              <h3 className="text-sm font-medium text-white">{ideaForm.id ? 'Modifier l\'idée' : 'Nouvelle idée'}</h3>
              <label className="block">
                <span className="text-xs text-[#94A3B8]">Titre *</span>
                <input
                  value={ideaForm.title}
                  onChange={e => setIdeaForm({ ...ideaForm, title: e.target.value })}
                  className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-sm text-white focus:border-[#2BD9C5]/50 outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#94A3B8]">Description</span>
                <textarea
                  value={ideaForm.description}
                  onChange={e => setIdeaForm({ ...ideaForm, description: e.target.value })}
                  rows={3}
                  className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-sm text-white focus:border-[#2BD9C5]/50 outline-none resize-y"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#94A3B8]">Série pressentie</span>
                <select
                  value={ideaForm.seriesId}
                  onChange={e => setIdeaForm({ ...ideaForm, seriesId: e.target.value })}
                  className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-sm text-white focus:border-[#2BD9C5]/50 outline-none"
                >
                  <option value="">Aucune</option>
                  {state.series.map(series => <option key={series.id} value={series.id}>{series.name}</option>)}
                </select>
              </label>
              <div className="flex items-center gap-2">
                <button onClick={saveIdea} className="px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium">Enregistrer</button>
                <button onClick={() => setIdeaForm(null)} className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-xs">Annuler</button>
                {!ideaForm.title.trim() && <span className="text-[10px] text-[#F59E0B]">Le titre est requis.</span>}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-3">
            {state.ideas.filter(i => i.status === 'active').map(idea => (
              <div key={idea.id} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-medium text-white">{idea.title}</h3>
                  <span className="px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded text-xs shrink-0">Idée</span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-2">{idea.description}</p>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {idea.seriesId && (
                    <span className="px-2 py-0.5 bg-[#1E2A4A] text-[#94A3B8] rounded text-xs">
                      {state.series.find(s => s.id === idea.seriesId)?.name}
                    </span>
                  )}
                  <span className="text-xs text-[#94A3B8]">Pas de date — attend sa place</span>
                </div>
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#1E2A4A]">
                  <button
                    onClick={() => setIdeaForm({ id: idea.id, title: idea.title, description: idea.description, seriesId: idea.seriesId ?? '' })}
                    className="px-2 py-1 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px] hover:text-white"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => dispatch({ type: 'UPDATE_IDEA', payload: { id: idea.id, updates: { status: 'archived' } } })}
                    className="px-2 py-1 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px] hover:text-white"
                  >
                    Archiver
                  </button>
                </div>
              </div>
            ))}
          </div>

          {state.ideas.some(i => i.status === 'archived') && (
            <div>
              <h3 className="text-xs font-medium text-[#94A3B8] mb-2">Archivées</h3>
              <div className="space-y-2">
                {state.ideas.filter(i => i.status === 'archived').map(idea => (
                  <div key={idea.id} className="flex items-center justify-between gap-3 bg-[#0D1530] rounded-lg p-3 border border-[#1E2A4A]">
                    <div className="min-w-0">
                      <p className="text-xs text-white truncate">{idea.title}</p>
                      <p className="text-[10px] text-[#94A3B8] truncate">{idea.description}</p>
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'UPDATE_IDEA', payload: { id: idea.id, updates: { status: 'active' } } })}
                      className="shrink-0 px-2 py-1 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px] hover:text-white"
                    >
                      Restaurer
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Field Stories */}
      {tab === 'stories' && (
        <div className="space-y-3">
          {state.fieldStories.map(story => (
            <div key={story.id} className={`bg-[#111C44] rounded-xl p-4 border ${story.toValidate ? 'border-[#F59E0B]/30' : 'border-[#1E2A4A]'}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#2BD9C5]/10 text-[#2BD9C5] rounded text-xs font-mono">{story.code}</span>
                    <h3 className="text-sm font-medium text-white">{story.title}</h3>
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1">{story.summary}</p>
                </div>
                {story.toValidate && (
                  <span className="px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded text-xs">⚠ À valider</span>
                )}
              </div>
              <div className="mt-3 grid md:grid-cols-3 gap-2">
                <div className="bg-[#0D1530] rounded-lg p-2">
                  <p className="text-[10px] text-[#94A3B8] font-medium">Faits observés</p>
                  <p className="text-xs text-white mt-1 line-clamp-2">{story.facts}</p>
                </div>
                <div className="bg-[#0D1530] rounded-lg p-2">
                  <p className="text-[10px] text-[#94A3B8] font-medium">Hypothèse</p>
                  <p className="text-xs text-white mt-1 line-clamp-2">{story.hypothesis}</p>
                </div>
                <div className="bg-[#0D1530] rounded-lg p-2">
                  <p className="text-[10px] text-[#94A3B8] font-medium">Cause confirmée</p>
                  <p className={`text-xs mt-1 line-clamp-2 ${story.toValidate ? 'text-[#F59E0B]' : 'text-white'}`}>{story.confirmedCause}</p>
                </div>
              </div>
              {story.limits.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {story.limits.map((limit, i) => (
                    <span key={i} className="px-1.5 py-0.5 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px]">{limit}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Weekly Themes */}
      {tab === 'themes' && (
        <div className="space-y-3">
          {state.weeklyThemes.map(theme => (
            <div key={theme.id} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-[#2BD9C5]/10 flex items-center justify-center">
                  <span className="text-[#2BD9C5] font-bold text-sm">{theme.name.slice(0, 2)}</span>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white">Thème : {theme.name}</h3>
                  <p className="text-xs text-[#94A3B8]">Semaine du {new Date(theme.weekStart).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                {theme.angles.map((angle, i) => (
                  <div key={i} className="bg-[#0D1530] rounded-lg p-2">
                    <p className="text-[10px] text-[#2BD9C5] font-medium">
                      {state.series.find(s => s.id === angle.seriesId)?.name}
                    </p>
                    <p className="text-xs text-white mt-0.5">{angle.angle}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DraftVersions({ post, platform }: { post: Post; platform: PlatformKey }) {
  const { dispatch } = useApp();
  const [name, setName] = useState('');
  const drafts = post.drafts?.[platform] ?? [];
  const text = post.platforms[platform].text;

  return (
    <div className="mt-3 pt-3 border-t border-[#1E2A4A]">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium text-[#94A3B8]">Versions ({drafts.length})</p>
        <span className="text-[10px] text-[#94A3B8]/60">20 max</span>
      </div>
      <div className="flex gap-2 mt-2">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={`Version ${drafts.length + 1}`}
          className="min-w-0 flex-1 bg-[#0D1530] border border-[#1E2A4A] rounded px-2 py-1 text-[10px] text-white outline-none focus:border-[#2BD9C5]/50"
        />
        <button
          disabled={!text.trim()}
          onClick={() => {
            dispatch({ type: 'SAVE_POST_DRAFT', payload: { id: post.id, platform, name } });
            setName('');
          }}
          className="px-2 py-1 bg-[#1E2A4A] text-[#94A3B8] rounded text-[10px] hover:text-white disabled:opacity-40"
        >
          Enregistrer
        </button>
      </div>
      {drafts.length > 0 && (
        <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
          {drafts.map(draft => (
            <div key={draft.id} className="flex items-center gap-2 bg-[#0D1530] rounded px-2 py-1">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-white truncate">{draft.name}</p>
                <p className="text-[9px] text-[#94A3B8]">
                  {new Date(draft.updatedAt).toLocaleDateString('fr-FR')} · {draft.text.length} car.
                </p>
              </div>
              <button
                onClick={() => dispatch({ type: 'UPDATE_POST_PLATFORM', payload: { id: post.id, platform, text: draft.text } })}
                className="text-[10px] text-[#2BD9C5] hover:underline"
              >
                Charger
              </button>
              <button
                onClick={() => dispatch({ type: 'DELETE_POST_DRAFT', payload: { id: post.id, platform, draftId: draft.id } })}
                className="text-[10px] text-[#EF4444]"
                aria-label={`Supprimer ${draft.name}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[9px] text-[#94A3B8]/60 mt-1">Enregistrer fige le texte actuel ; Charger le remplace par la version choisie.</p>
    </div>
  );
}

function PostEditor() {
  const { state, dispatch } = useApp();
  const selectedPost = state.posts.find(p => p.id === state.selectedPostId);

  if (!selectedPost) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Edit3 size={48} className="text-[#94A3B8]/30 mx-auto mb-4" />
          <p className="text-[#94A3B8]">Sélectionnez un post depuis le Planning ou le Dashboard</p>
        </div>
      </div>
    );
  }

  const series = state.series.find(s => s.id === selectedPost.seriesId);
  const targets = state.rules.charTargets;
  const qaScore = selectedPost.qaChecks.filter(c => c).length;
  const theme = selectedPost.weeklyThemeId
    ? state.weeklyThemes.find(t => t.id === selectedPost.weeklyThemeId)
    : undefined;
  const themeAngle = theme?.angles.find(a => a.seriesId === selectedPost.seriesId);
  const isSpecialEdition = selectedPost.title.endsWith('— Special Edition');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: series?.color }} />
            <h1 className="text-xl font-bold text-white">{selectedPost.title}</h1>
          </div>
          <p className="text-sm text-[#94A3B8] mt-1">
            {selectedPost.date} • {selectedPost.slot === 'morning' ? '9h (matin)' : 'Après-midi'} • {series?.name}
          </p>
          {(theme || isSpecialEdition) && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {theme && (
                <span className="px-2 py-0.5 bg-[#2BD9C5]/10 text-[#2BD9C5] rounded text-xs">
                  Thème {theme.name}{themeAngle ? ` · ${themeAngle.angle}` : ''}
                </span>
              )}
              {isSpecialEdition && (
                <span className="px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded text-xs">
                  Hors jour fixe — Special Edition
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedPost.status}
            onChange={(e) => dispatch({ type: 'SET_POST_STATUS', payload: { id: selectedPost.id, status: e.target.value as any } })}
            className="bg-[#1E2A4A] text-white text-sm rounded-lg px-3 py-1.5 border border-[#2E3A5A]"
          >
            <option value="idea">Idée</option>
            <option value="draft">Brouillon</option>
            <option value="ready">Prêt</option>
            <option value="scheduled">Programmé</option>
            <option value="published">Publié</option>
          </select>
          <select
            value={selectedPost.visualStatus}
            onChange={(e) => dispatch({ type: 'SET_VISUAL_STATUS', payload: { id: selectedPost.id, status: e.target.value as any } })}
            className="bg-[#1E2A4A] text-white text-sm rounded-lg px-3 py-1.5 border border-[#2E3A5A]"
          >
            <option value="none">Visuel : —</option>
            <option value="brief_ready">Brief prêt</option>
            <option value="model_validated">Modèle validé</option>
            <option value="to_redo">À refaire</option>
          </select>
        </div>
      </div>

      {/* QA Score */}
      <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-[#94A3B8]">Check-list QA</span>
          <span className={`text-lg font-bold ${qaScore === 10 ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>{qaScore}/10</span>
        </div>
        <div className="w-full bg-[#0D1530] rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${qaScore === 10 ? 'bg-[#10B981]' : 'bg-[#F59E0B]'}`}
            style={{ width: `${(qaScore / 10) * 100}%` }}
          />
        </div>
      </div>

      {/* Platform versions */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* LinkedIn */}
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-[#0A66C2]">LinkedIn</h3>
            <span className={`text-xs ${
              selectedPost.platforms.linkedin.charCount >= targets.linkedin[0] && selectedPost.platforms.linkedin.charCount <= targets.linkedin[1]
                ? 'text-[#10B981]' : 'text-[#F59E0B]'
            }`}>
              {selectedPost.platforms.linkedin.charCount} / {targets.linkedin[0]}–{targets.linkedin[1]}
            </span>
          </div>
          <textarea
            value={selectedPost.platforms.linkedin.text}
            onChange={(e) => dispatch({ type: 'UPDATE_POST_PLATFORM', payload: { id: selectedPost.id, platform: 'linkedin', text: e.target.value } })}
            className="w-full h-48 bg-[#0D1530] border border-[#1E2A4A] rounded-lg p-3 text-sm text-white resize-none focus:border-[#2BD9C5] focus:outline-none"
            placeholder="Texte LinkedIn : accroche, contexte, décision, leçon, question..."
          />
          {selectedPost.platforms.linkedin.frenchSummary && (
            <div className="mt-2 p-2 bg-[#0D1530] rounded-lg">
              <p className="text-[10px] text-[#2BD9C5] font-medium">Résumé FR (premier commentaire)</p>
              <p className="text-xs text-[#94A3B8] mt-1">{selectedPost.platforms.linkedin.frenchSummary}</p>
            </div>
          )}
          <DraftVersions post={selectedPost} platform="linkedin" />
        </div>

        {/* Facebook */}
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-[#1877F2]">Facebook</h3>
            <span className={`text-xs ${
              selectedPost.platforms.facebook.charCount >= targets.facebook[0] && selectedPost.platforms.facebook.charCount <= targets.facebook[1]
                ? 'text-[#10B981]' : 'text-[#F59E0B]'
            }`}>
              {selectedPost.platforms.facebook.charCount} / {targets.facebook[0]}–{targets.facebook[1]}
            </span>
          </div>
          <textarea
            value={selectedPost.platforms.facebook.text}
            onChange={(e) => dispatch({ type: 'UPDATE_POST_PLATFORM', payload: { id: selectedPost.id, platform: 'facebook', text: e.target.value } })}
            className="w-full h-48 bg-[#0D1530] border border-[#1E2A4A] rounded-lg p-3 text-sm text-white resize-none focus:border-[#2BD9C5] focus:outline-none"
            placeholder="Texte Facebook : court, direct, humain..."
          />
          {selectedPost.platforms.facebook.frenchSummary && (
            <div className="mt-2 p-2 bg-[#0D1530] rounded-lg">
              <p className="text-[10px] text-[#2BD9C5] font-medium">Résumé FR</p>
              <p className="text-xs text-[#94A3B8] mt-1">{selectedPost.platforms.facebook.frenchSummary}</p>
            </div>
          )}
          <DraftVersions post={selectedPost} platform="facebook" />
        </div>

        {/* X */}
        <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-white">X (Thread)</h3>
            <span className={`text-xs ${
              selectedPost.platforms.x.charCount <= targets.x[1]
                ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}>
              {selectedPost.platforms.x.charCount} / {targets.x[1]} max
            </span>
          </div>
          <textarea
            value={selectedPost.platforms.x.text}
            onChange={(e) => dispatch({ type: 'UPDATE_POST_PLATFORM', payload: { id: selectedPost.id, platform: 'x', text: e.target.value } })}
            className="w-full h-48 bg-[#0D1530] border border-[#1E2A4A] rounded-lg p-3 text-sm text-white resize-none focus:border-[#2BD9C5] focus:outline-none"
            placeholder="Thread X : 2-3 posts, 280 chars max, une idée par post..."
          />
          <DraftVersions post={selectedPost} platform="x" />
        </div>
      </div>

      {/* Notes */}
      <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-[#94A3B8] mb-2">Notes & sources</h3>
        <textarea
          value={selectedPost.notes}
          onChange={(e) => dispatch({ type: 'UPDATE_POST', payload: { id: selectedPost.id, updates: { notes: e.target.value } } })}
          className="w-full h-24 bg-[#0D1530] border border-[#1E2A4A] rounded-lg p-3 text-sm text-white resize-none focus:border-[#2BD9C5] focus:outline-none"
          placeholder="Notes, liens, sources, idées de visuel..."
        />
      </div>

      {/* Signature reminder */}
      <div className="bg-[#0D1530] rounded-xl p-4 border border-[#1E2A4A]">
        <p className="text-xs text-[#94A3B8]">
          <span className="text-[#2BD9C5] font-medium">Signature DailyOps :</span>{' '}
          « Every incident teaches. Every lesson strengthens the infrastructure. »
        </p>
        <p className="text-[10px] text-[#94A3B8]/60 mt-1">Réservée aux posts longs (LinkedIn), jamais forcée sur les posts courts.</p>
      </div>
    </div>
  );
}

function QAChecklistView() {
  const { state, dispatch } = useApp();
  const qaChecks = QA_CHECKS;
  const monthPosts = getMonthPosts(state);
  const selectedPost = state.selectedPostId ? state.posts.find(p => p.id === state.selectedPostId) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Check-list QA</h1>
        <p className="text-[#94A3B8] text-sm mt-1">10 contrôles avant publication — rien ne part sans validation</p>
      </div>

      {selectedPost ? (
        <div className="space-y-4">
          <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
            <p className="text-sm text-white font-medium">{selectedPost.title}</p>
            <p className="text-xs text-[#94A3B8] mt-1">{selectedPost.date} • {selectedPost.slot}</p>
          </div>

          <div className="space-y-2">
            {qaChecks.map((check, i) => (
              <div
                key={check.id}
                className={`bg-[#111C44] rounded-xl p-4 border transition-colors ${
                  selectedPost.qaChecks[i] ? 'border-[#10B981]/30' : 'border-[#1E2A4A]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_QA', payload: { postId: selectedPost.id, checkIndex: i } })}
                      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${
                        selectedPost.qaChecks[i]
                          ? 'bg-[#10B981] border-[#10B981]'
                          : 'border-[#94A3B8] hover:border-[#2BD9C5]'
                      }`}
                    >
                      {selectedPost.qaChecks[i] && <span className="text-white text-xs">✓</span>}
                    </button>
                    <div>
                      <p className={`text-sm font-medium ${selectedPost.qaChecks[i] ? 'text-[#10B981]' : 'text-white'}`}>
                        {check.label}
                      </p>
                      <p className="text-xs text-[#94A3B8]">{check.description}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    selectedPost.qaChecks[i] ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-[#F59E0B]/10 text-[#F59E0B]'
                  }`}>
                    {selectedPost.qaChecks[i] ? 'Fait' : 'À faire'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#94A3B8]">Progression</span>
              <span className={`text-2xl font-bold ${selectedPost.qaChecks.every(c => c) ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>
                {selectedPost.qaChecks.filter(c => c).length}/10
              </span>
            </div>
            <div className="w-full bg-[#0D1530] rounded-full h-3 mt-2">
              <div
                className={`h-3 rounded-full transition-all ${selectedPost.qaChecks.every(c => c) ? 'bg-[#10B981]' : 'bg-[#F59E0B]'}`}
                style={{ width: `${(selectedPost.qaChecks.filter(c => c).length / 10) * 100}%` }}
              />
            </div>
            {selectedPost.qaChecks.every(c => c) && (
              <p className="text-sm text-[#10B981] mt-2 font-medium">✓ Prêt à publier — à la main, par Steve.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[#94A3B8] text-sm">Sélectionnez un post pour voir sa check-list QA.</p>
          <div className="grid md:grid-cols-2 gap-3">
            {monthPosts.filter(p => p.status !== 'published').slice(0, 8).map(post => {
              const score = post.qaChecks.filter(c => c).length;
              return (
                <button
                  key={post.id}
                  onClick={() => dispatch({ type: 'SELECT_POST', payload: post.id })}
                  className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A] text-left hover:border-[#2BD9C5]/30 transition-colors"
                >
                  <p className="text-sm text-white font-medium truncate">{post.title}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-[#94A3B8]">{post.date}</span>
                    <span className={`text-sm font-bold ${score === 10 ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>{score}/10</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function VisualSystem() {
  const editorialCases = [
    { id: 1, name: 'Annonce de marque', bg: '#0A1128', accent: '#2BD9C5', desc: 'Logo centré, fond sombre, label teal' },
    { id: 2, name: 'Incident technique', bg: '#0A1128', accent: '#EF4444', desc: 'Diagramme simplifié, indicateur d\'alerte' },
    { id: 3, name: 'Commande ou outil', bg: '#111C44', accent: '#2BD9C5', desc: 'Terminal mockup, commande en surbrillance' },
    { id: 4, name: 'Récit humain', bg: '#0A1128', accent: '#8B5CF6', desc: 'Portrait stylisé, citation, fond sombre' },
    { id: 5, name: 'Cybersécurité', bg: '#0A1128', accent: '#F59E0B', desc: 'Shield icon, règle firewall, ambre' },
    { id: 6, name: 'Réseau', bg: '#0A1128', accent: '#3B82F6', desc: 'Topologie simplifiée, flux de données' },
    { id: 7, name: 'Carrousel pédagogique', bg: '#111C44', accent: '#2BD9C5', desc: 'Slides 1080x1080, progression logique' },
    { id: 8, name: 'Récapitulatif hebdo', bg: '#0A1128', accent: '#6366F1', desc: 'Grille de highlights, fond nuit' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Système visuel</h1>
        <p className="text-[#94A3B8] text-sm mt-1">8 cas éditoriaux • 1080×1080 • Fond sombre par défaut</p>
      </div>

      {/* Color palette */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-[#94A3B8] mb-3">Charte couleur</h3>
        <div className="flex flex-wrap gap-4">
          {[
            { color: '#0A1128', name: 'Fond principal', hex: '#0A1128' },
            { color: '#111C44', name: 'Variante nuit', hex: '#111C44' },
            { color: '#2BD9C5', name: 'Teal accent', hex: '#2BD9C5' },
            { color: '#94A3B8', name: 'Gris-bleu', hex: '#94A3B8' },
            { color: '#FFFFFF', name: 'Blanc texte', hex: '#FFFFFF' },
            { color: '#EF4444', name: 'Alerte rouge', hex: '#EF4444' },
            { color: '#F59E0B', name: 'Ambre warning', hex: '#F59E0B' },
          ].map(c => (
            <div key={c.hex} className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg border border-[#1E2A4A]" style={{ backgroundColor: c.color }} />
              <div>
                <p className="text-xs text-white">{c.name}</p>
                <p className="text-[10px] text-[#94A3B8] font-mono">{c.hex}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editorial cases */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
        {editorialCases.map(ec => (
          <div key={ec.id} className="bg-[#111C44] rounded-xl border border-[#1E2A4A] overflow-hidden">
            <div className="h-24 flex items-center justify-center" style={{ backgroundColor: ec.bg }}>
              <div className="w-12 h-12 rounded-lg border-2 flex items-center justify-center" style={{ borderColor: ec.accent }}>
                <span className="text-xs font-bold" style={{ color: ec.accent }}>{ec.id}</span>
              </div>
            </div>
            <div className="p-3">
              <h4 className="text-sm font-medium text-white">{ec.name}</h4>
              <p className="text-xs text-[#94A3B8] mt-1">{ec.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Template specs */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#2BD9C5]/20">
        <h3 className="text-sm font-medium text-[#2BD9C5] mb-3">Template validé</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Format</p>
            <p className="text-sm text-white mt-1">Carré 1080 × 1080</p>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Fond</p>
            <p className="text-sm text-white mt-1">#0A1128 (défaut) / #111C44 (nuit)</p>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Labels</p>
            <p className="text-sm text-white mt-1">Teal, blanc ou gris-bleu uniquement</p>
          </div>
        </div>
        <div className="mt-4 p-3 bg-[#0D1530] rounded-lg">
          <p className="text-xs text-[#F59E0B]">⚠ Rappel : vérifier chaque image générée (texte, commandes, absence d'identifiants sensibles). Un prompt est un brief, pas une preuve.</p>
        </div>
      </div>

      {/* Visual statuses */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-[#94A3B8] mb-3">Statuts visuels</h3>
        <div className="flex flex-wrap gap-3">
          {[
            { status: 'brief_ready', label: 'Brief prêt', color: '#F59E0B' },
            { status: 'model_validated', label: 'Modèle validé', color: '#10B981' },
            { status: 'to_redo', label: 'À refaire', color: '#EF4444' },
          ].map(s => (
            <div key={s.status} className="flex items-center gap-2 px-3 py-2 bg-[#0D1530] rounded-lg">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="text-sm text-white">{s.label}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#94A3B8] mt-3">Un visuel validé sert pour les trois plateformes (LinkedIn, Facebook, X).</p>
      </div>
    </div>
  );
}

function MetricsView() {
  const { state, dispatch } = useApp();
  const [year, month] = state.selectedMonth.split('-').map(Number);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const monthPosts = getMonthPosts(state);
  const measured = measuredPosts(monthPosts);
  const totals = totalMetrics(measured);
  const slots = compareSlots(measured);
  const bySeries = seriesStats(measured, state.series);
  const insights = engagementInsights(measured);
  const lessons = measured.filter(p => p.metrics && p.metrics.lesson.trim().length > 0);

  const selected = monthPosts.find(p => p.id === selectedId);
  const current: Metrics = selected?.metrics ?? emptyMetrics();

  const fmt = (value: number) => Math.round(value).toLocaleString('fr-FR');
  const maxSlotAvg = Math.max(...slots.map(s => s.avgImpressions), 1);
  const maxSeriesAvg = Math.max(...bySeries.map(s => s.avgImpressions), 1);

  const updateMetric = (field: MetricField, raw: string) => {
    if (!selected) return;
    const value = Math.max(0, Math.floor(Number(raw) || 0));
    dispatch({ type: 'UPDATE_POST_METRICS', payload: { id: selected.id, updates: { [field]: value } as Partial<Metrics> } });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Mesure d'engagement</h1>
          <p className="text-[#94A3B8] text-sm mt-1">
            {formatMonthFr(state.selectedMonth)} — {measured.length} posts mesurés sur {monthPosts.length}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const d = new Date(year, month - 2, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            ←
          </button>
          <button
            onClick={() => {
              const d = new Date(year, month, 1);
              dispatch({ type: 'SET_MONTH', payload: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
            }}
            className="px-3 py-1.5 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            →
          </button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {METRIC_FIELDS.map(field => (
          <div key={field} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
            <p className="text-xs text-[#94A3B8]">{METRIC_LABELS_FR[field]}</p>
            <p className="text-xl font-bold text-white mt-1">{measured.length > 0 ? fmt(totals[field]) : '—'}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-[#94A3B8]">
        Saisie manuelle après publication, toutes plateformes confondues. Aucune métrique n'est estimée :
        sans saisie, les comparaisons restent vides.
      </p>

      {/* Entry */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-white mb-3">Posts du mois</h3>
          <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
            {monthPosts.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                  selectedId === p.id
                    ? 'border-[#2BD9C5]/50 bg-[#2BD9C5]/5'
                    : 'border-[#1E2A4A] hover:border-[#2BD9C5]/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#94A3B8]">{p.date.slice(5)} · {p.slot === 'morning' ? '9h' : 'PM'}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${p.status === 'published' ? 'bg-[#10B981]/20 text-[#10B981]' : 'bg-[#1E2A4A] text-[#94A3B8]'}`}>
                    {STATUS_LABELS[p.status] ?? p.status}
                  </span>
                  {hasMetrics(p) && <CheckCircle2 size={12} className="text-[#2BD9C5] ml-auto" />}
                </div>
                <p className="text-xs text-white truncate mt-0.5">{p.title}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-white mb-3">Saisie des métriques</h3>
          {!selected ? (
            <p className="text-xs text-[#94A3B8]">Sélectionne un post dans la liste pour saisir ses chiffres après publication.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-white font-medium">{selected.title}</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  {selected.date} · {selected.slot === 'morning' ? '9h (matin)' : 'Après-midi'} · {STATUS_LABELS[selected.status] ?? selected.status}
                </p>
                {selected.status !== 'published' && (
                  <p className="text-xs text-[#F59E0B] mt-1">Post non marqué « Publié » — ne saisis que des chiffres réellement constatés.</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {METRIC_FIELDS.map(field => (
                  <label key={field} className="block">
                    <span className="text-xs text-[#94A3B8]">{METRIC_LABELS_FR[field]}</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={current[field] === 0 ? '' : current[field]}
                      placeholder="0"
                      onChange={e => updateMetric(field, e.target.value)}
                      className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-sm text-white focus:border-[#2BD9C5]/50 outline-none"
                    />
                  </label>
                ))}
              </div>
              <label className="block">
                <span className="text-xs text-[#94A3B8]">Enseignement (ce que ce post t'apprend)</span>
                <textarea
                  value={current.lesson}
                  onChange={e => dispatch({ type: 'UPDATE_POST_METRICS', payload: { id: selected.id, updates: { lesson: e.target.value } } })}
                  rows={3}
                  placeholder="Ex. : la question finale a déclenché les commentaires, à réutiliser."
                  className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-sm text-white focus:border-[#2BD9C5]/50 outline-none resize-y"
                />
              </label>
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#94A3B8]">
                  Interactions : {fmt(interactions(current))} · Taux : {current.impressions > 0 ? ((interactions(current) / current.impressions) * 100).toFixed(1) : '0.0'} %
                </p>
                <button
                  onClick={() => dispatch({ type: 'UPDATE_POST_METRICS', payload: { id: selected.id, updates: emptyMetrics() } })}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20 rounded-lg text-xs hover:bg-[#EF4444]/20"
                >
                  <RotateCcw size={12} /> Effacer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Comparisons */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-white mb-4">Matin vs après-midi</h3>
          {measured.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">La comparaison apparaîtra dès la première saisie.</p>
          ) : (
            <div className="space-y-4">
              {slots.map(s => (
                <div key={s.slot}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white">{s.slot === 'morning' ? 'Matin (9h)' : 'Après-midi'}</span>
                    <span className="text-[#94A3B8]">{s.posts} posts mesurés</span>
                  </div>
                  <div className="mt-1.5 h-2 bg-[#0D1530] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${s.slot === 'morning' ? 'bg-[#2BD9C5]' : 'bg-[#8B5CF6]'}`}
                      style={{ width: `${Math.max(2, (s.avgImpressions / maxSlotAvg) * 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {fmt(s.avgImpressions)} impressions moyennes · {fmt(s.avgInteractions)} interactions moyennes · taux {s.engagementRate.toFixed(1)} %
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-white mb-4">Par série (impressions moyennes)</h3>
          {bySeries.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">Aucune série mesurée pour l'instant.</p>
          ) : (
            <div className="space-y-3">
              {bySeries.slice(0, 6).map(s => (
                <div key={s.seriesId}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white truncate">{s.name}</span>
                    <span className="text-[#94A3B8] shrink-0 ml-2">{fmt(s.avgImpressions)} · {s.posts} posts</span>
                  </div>
                  <div className="mt-1 h-2 bg-[#0D1530] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(2, (s.avgImpressions / maxSeriesAvg) * 100)}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lessons */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A] space-y-4">
        <h3 className="text-sm font-medium text-white">Enseignements</h3>
        {insights.length === 0 && lessons.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">
            Les enseignements automatiques (comparaison des créneaux, taille d'échantillon) et tes notes par post s'affichent ici.
          </p>
        ) : (
          <>
            {insights.length > 0 && (
              <ul className="space-y-2">
                {insights.map((insight, index) => (
                  <li key={index} className="flex items-start gap-2 text-xs text-[#94A3B8]">
                    <BarChart3 size={14} className="text-[#2BD9C5] shrink-0 mt-0.5" />
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            )}
            {lessons.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#94A3B8]">Tes notes</p>
                {lessons.map(p => (
                  <div key={p.id} className="bg-[#0D1530] rounded-lg p-3">
                    <p className="text-[10px] text-[#2BD9C5]">{p.date} · {p.title}</p>
                    <p className="text-xs text-white mt-1 whitespace-pre-wrap">{p.metrics?.lesson}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function RoadmapView() {
  const { state, dispatch } = useApp();
  const monthPosts = getMonthPosts(state);
  const measured = measuredPosts(monthPosts);
  const totals = totalMetrics(measured);
  const fmt = (value: number) => Math.round(value).toLocaleString('fr-FR');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Roadmap</h1>
        <p className="text-[#94A3B8] text-sm mt-1">Construction par versions — chaque version est utilisable seule</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Launch roadmap */}
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-[#2BD9C5] mb-4">Roadmap lancement</h3>
          <div className="space-y-4">
            {[
              { version: 'V1', title: 'Le Sheet, en mieux', date: '30 nov – 6 déc', status: 'done', desc: 'Dashboard, planning, bibliothèque, rédaction par plateforme. Import du Sheet tel quel.' },
              { version: 'V2', title: 'Le programme automatique', date: '7 – 10 déc', status: 'done', desc: 'Génération du mois, détection des trous, persistance locale, export/import JSON et Markdown.' },
              { version: 'V3', title: 'La mesure', date: 'Livré', status: 'done', desc: 'Saisie engagement après publication, comparaison matin/après-midi et par série, enseignements automatiques.' },
              { version: 'V4', title: 'Les idées', date: 'Livré', status: 'done', desc: 'Suggestions traçables à partir des idées en réserve, récits non planifiés et angles de thèmes inutilisés. Ajout en un clic, ignore persistant, aucun sujet imposé.' },
              { version: 'V5', title: 'Édition & planning', date: 'Livré', status: 'done', desc: 'Création/édition/archivage des idées, modification des séries (jour, fréquence, pause), glisser-déposer dans le planning avec échange de créneau.' },
              { version: 'V6', title: 'Règles & brouillons', date: 'Livré', status: 'done', desc: 'Longueurs cibles modifiables avec historique tracé, versions nommées par plateforme (enregistrer, charger, supprimer).' },
              { version: 'V7', title: 'Vues personnelles', date: 'Livré', status: 'done', desc: 'Vue Semaine avec filtres et reste à faire, export CSV du mois ou de la semaine, rappel conditionnel avant 9h.' },
              { version: 'V8', title: 'Consolidation', date: 'Cycle suivant', status: 'next', desc: 'Ré-import CSV, tests navigateur de bout en bout, notifications externes facultatives (toujours sans publication automatique).' },
            ].map(v => (
              <div key={v.version} className={`p-3 rounded-lg border ${
                v.status === 'done' ? 'border-[#10B981]/30 bg-[#10B981]/5' :
                v.status === 'next' ? 'border-[#3B82F6]/30 bg-[#3B82F6]/5' :
                'border-[#1E2A4A] bg-[#0D1530]'
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                    v.status === 'done' ? 'bg-[#10B981] text-[#0A1128]' :
                    v.status === 'next' ? 'bg-[#3B82F6] text-white' :
                    'bg-[#1E2A4A] text-[#94A3B8]'
                  }`}>{v.version}</span>
                  <span className="text-sm text-white font-medium">{v.title}</span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">{v.date}</p>
                <p className="text-xs text-[#94A3B8] mt-2">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Field stories roadmap */}
        <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
          <h3 className="text-sm font-medium text-[#8B5CF6] mb-4">Roadmap récits terrain</h3>
          <div className="space-y-3">
            {[
              { phase: 'Phase 1', title: 'Valider FS-08 et FS-09', desc: 'Confirmer les faits FortiGate et Cisco FTD avant publication.' },
              { phase: 'Phase 2', title: 'Textes complets FS-01 à FS-07', desc: 'Rédiger les versions LinkedIn, Facebook, X pour chaque récit validé.' },
              { phase: 'Phase 3', title: 'Visuels des récits', desc: 'Générer et valider les visuels pour chaque field story.' },
              { phase: 'Phase 4', title: 'Planification', desc: 'Placer les récits dans le calendrier selon les séries adaptées.' },
            ].map(p => (
              <div key={p.phase} className="p-3 rounded-lg border border-[#1E2A4A] bg-[#0D1530]">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded text-xs font-bold">{p.phase}</span>
                  <span className="text-sm text-white font-medium">{p.title}</span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Measurement section */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-[#94A3B8]">Mesure après publication — {formatMonthFr(state.selectedMonth)}</h3>
          <button
            onClick={() => dispatch({ type: 'SET_VIEW', payload: 'metrics' })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium hover:bg-[#2BD9C5]/90"
          >
            <BarChart3 size={13} /> Ouvrir la mesure
          </button>
        </div>
        <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-3">
          {METRIC_FIELDS.map(field => (
            <div key={field} className="bg-[#0D1530] rounded-lg p-3 text-center">
              <p className="text-xs text-[#94A3B8]">{METRIC_LABELS_FR[field]}</p>
              <p className={`text-lg font-bold mt-1 ${measured.length > 0 ? 'text-white' : 'text-[#94A3B8]/30'}`}>
                {measured.length > 0 ? fmt(totals[field]) : '—'}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#94A3B8] mt-3">
          {measured.length > 0
            ? `${measured.length} posts mesurés ce mois. Comparer les séries et les horaires (matin vs après-midi) pour décider, preuves à l'appui.`
            : 'Aucune métrique saisie ce mois : les totaux restent vides plutôt que d\'afficher des chiffres inventés.'}
        </p>
      </div>

      {/* Principles reminder */}
      <div className="bg-[#0D1530] rounded-xl p-5 border border-[#2BD9C5]/20">
        <h3 className="text-sm font-medium text-[#2BD9C5] mb-3">Principes non négociables</h3>
        <ul className="space-y-2 text-xs text-[#94A3B8]">
          <li>• <span className="text-white">Publication manuelle uniquement.</span> Aucun post ne part tout seul.</li>
          <li>• <span className="text-white">La plateforme propose, Steve décide.</span> Les idées viennent de Steve.</li>
          <li>• <span className="text-white">Pas de contenu inventé.</span> Si une info manque, la case reste « à valider ».</li>
          <li>• <span className="text-white">Pas de remplissage artificiel.</span> La qualité passe avant le volume.</li>
        </ul>
      </div>
    </div>
  );
}

function cloneRules(rules: AppRules): AppRules {
  return {
    reminderTime: rules.reminderTime,
    charTargets: {
      linkedin: [rules.charTargets.linkedin[0], rules.charTargets.linkedin[1]],
      facebook: [rules.charTargets.facebook[0], rules.charTargets.facebook[1]],
      x: [rules.charTargets.x[0], rules.charTargets.x[1]],
    },
  };
}

function SettingsView() {
  const { state, dispatch } = useApp();
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rulesDraft, setRulesDraft] = useState<AppRules>(() => cloneRules(state.rules));
  const [ruleReason, setRuleReason] = useState('');
  const [ruleMessage, setRuleMessage] = useState<string | null>(null);
  const rulesError = validateCharTargets(rulesDraft.charTargets);
  const reminderError = !isValidReminderTime(rulesDraft.reminderTime);

  const setTarget = (platform: PlatformKey, index: 0 | 1, raw: string) => {
    const parsed = Math.floor(Number(raw));
    setRulesDraft(current => {
      const target: [number, number] = [...current.charTargets[platform]];
      target[index] = Number.isFinite(parsed) ? parsed : 0;
      return { ...current, charTargets: { ...current.charTargets, [platform]: target } };
    });
  };

  const saveRules = () => {
    if (rulesError || reminderError) {
      setRuleMessage(rulesError ?? 'Rappel : format HH:MM attendu, entre 00:00 et 23:59.');
      return;
    }
    dispatch({ type: 'UPDATE_RULES', payload: { rules: rulesDraft, reason: ruleReason } });
    setRuleReason('');
    setRuleMessage('Règles enregistrées : les compteurs de l\'éditeur utilisent ces cibles.');
  };

  const handleExportJson = () => {
    const raw = serializeState({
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
    });
    downloadText(`dailyops-backup-${todayISO()}.json`, raw, 'application/json');
    setImportMessage('Backup JSON exporté.');
  };

  const handleExportMarkdown = () => {
    const markdown = monthToMarkdown(state.selectedMonth, state.posts, state.series, state.weeklyThemes);
    downloadText(`dailyops-planning-${state.selectedMonth}.md`, markdown, 'text/markdown');
    setImportMessage('Planning Markdown exporté.');
  };

  const handleExportCsv = () => {
    const csv = postsToCsv(getMonthPosts(state), state.series);
    downloadText(`dailyops-planning-${state.selectedMonth}.csv`, csv, 'text/csv');
    setImportMessage('Export CSV du mois généré.');
  };

  const handleImport = async (file: File) => {
    const text = await file.text();
    const parsed = parseState(text);
    if (!parsed) {
      setImportMessage('Fichier invalide ou version incompatible.');
      return;
    }
    dispatch({ type: 'IMPORT_STATE', payload: parsed });
    setImportMessage(`Import réussi : ${parsed.posts.length} posts restaurés.`);
  };

  const handleReset = () => {
    if (window.confirm('Supprimer les données locales et repartir du programme généré ?')) {
      dispatch({ type: 'RESET_STATE' });
      setImportMessage('Données réinitialisées.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Règles de la maison</h1>
        <p className="text-[#94A3B8] text-sm mt-1">Non négociables — socle de la plateforme</p>
      </div>

      {/* Automation */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#2BD9C5]/20">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-medium text-white">Génération automatique du programme</h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Chaque mois ouvert est complété automatiquement : 1 matin/jour (9h) + 2 posts/mois par série bimensuelle.
              Les posts existants ne sont jamais écrasés. Désactive-la pour construire un mois à la main.
            </p>
          </div>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_AUTO_GENERATE' })}
            className={`shrink-0 px-4 py-2 rounded-lg text-sm font-medium ${
              state.autoGenerate
                ? 'bg-[#2BD9C5] text-[#0A1128] hover:bg-[#2BD9C5]/90'
                : 'bg-[#1E2A4A] text-[#94A3B8] hover:text-white'
            }`}
          >
            {state.autoGenerate ? 'Activée' : 'Désactivée'}
          </button>
        </div>
        <div className="mt-3 grid md:grid-cols-3 gap-2 text-xs text-[#94A3B8]">
          <div className="bg-[#0D1530] rounded-lg p-2">Matin : série hebdomadaire du jour, jour fixe respecté</div>
          <div className="bg-[#0D1530] rounded-lg p-2">Après-midi : 2 passages/mois par série bimensuelle</div>
          <div className="bg-[#0D1530] rounded-lg p-2">Hors jour fixe : renommage automatique « Special Edition »</div>
        </div>
      </div>

      {/* Writing rules (V6) */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-white">Règles de rédaction</h3>
        <p className="text-xs text-[#94A3B8] mt-1">
          Longueurs cibles utilisées par les compteurs de l'éditeur. Chaque changement est tracé avec sa raison.
        </p>
        <div className="mt-4 grid md:grid-cols-3 gap-3">
          {(['linkedin', 'facebook', 'x'] as PlatformKey[]).map(platform => (
            <div key={platform} className="bg-[#0D1530] rounded-lg p-3">
              <p className="text-xs text-white font-medium">{platform === 'x' ? 'X' : platform === 'linkedin' ? 'LinkedIn' : 'Facebook'}</p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <label className="block">
                  <span className="text-[10px] text-[#94A3B8]">Min</span>
                  <input
                    type="number"
                    value={rulesDraft.charTargets[platform][0]}
                    onChange={e => setTarget(platform, 0, e.target.value)}
                    className="mt-1 w-full bg-[#111C44] border border-[#1E2A4A] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#2BD9C5]/50"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-[#94A3B8]">Max</span>
                  <input
                    type="number"
                    value={rulesDraft.charTargets[platform][1]}
                    onChange={e => setTarget(platform, 1, e.target.value)}
                    className="mt-1 w-full bg-[#111C44] border border-[#1E2A4A] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#2BD9C5]/50"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 bg-[#0D1530] rounded-lg p-3">
          <label className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#94A3B8]">Rappel conditionnel du post de 9h</span>
            <input
              type="time"
              value={rulesDraft.reminderTime}
              onChange={e => setRulesDraft(current => ({ ...current, reminderTime: e.target.value }))}
              className="bg-[#111C44] border border-[#1E2A4A] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#2BD9C5]/50"
            />
          </label>
          <p className="text-[10px] text-[#94A3B8] mt-1">
            Le Dashboard affiche un rappel à partir de cette heure si le post de 9h n'est pas marqué publié. Aucune notification externe.
          </p>
          {reminderError && <p className="text-[10px] text-[#F59E0B] mt-1">Format HH:MM attendu.</p>}
        </div>
        <label className="block mt-3">
          <span className="text-xs text-[#94A3B8]">Raison du changement (tracée dans l'historique)</span>
          <input
            value={ruleReason}
            onChange={e => setRuleReason(e.target.value)}
            placeholder="Ex. : raccourcir les posts LinkedIn pour améliorer la lecture mobile"
            className="mt-1 w-full bg-[#0D1530] border border-[#1E2A4A] rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2BD9C5]/50"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button
            onClick={saveRules}
            className="px-3 py-1.5 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-xs font-medium hover:bg-[#2BD9C5]/90"
          >
            Enregistrer les règles
          </button>
          {rulesError && <span className="text-xs text-[#F59E0B]">{rulesError}</span>}
        </div>
        {ruleMessage && <p className="mt-2 text-xs text-[#2BD9C5]">{ruleMessage}</p>}

        {state.ruleChanges.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#1E2A4A]">
            <p className="text-xs font-medium text-[#94A3B8] mb-2">Derniers changements</p>
            <ul className="space-y-1">
              {state.ruleChanges.slice(0, 5).map(change => (
                <li key={change.id} className="text-[11px] text-[#94A3B8]">
                  <span className="text-white">{change.field}</span> : {change.previous} → {change.next}
                  <span className="text-[#94A3B8]/70"> — {change.reason} · {new Date(change.at).toLocaleString('fr-FR')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Data & backup */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#2BD9C5]/10 flex items-center justify-center shrink-0">
            <Database size={18} className="text-[#2BD9C5]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-white">Données et sauvegarde</h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Tout est enregistré dans ce navigateur (localStorage, clé <code className="text-[#2BD9C5]">dailyops.content-plan.v1</code>).
              Rien n'est envoyé sur un serveur. Exporte un backup JSON pour changer d'appareil ou sécuriser ton travail.
            </p>
          </div>
        </div>

        <div className="mt-4 grid md:grid-cols-4 gap-2">
          <button
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-[#2BD9C5] text-[#0A1128] rounded-lg text-sm font-medium hover:bg-[#2BD9C5]/90"
          >
            <Download size={15} /> Backup JSON
          </button>
          <button
            onClick={handleExportMarkdown}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            <Download size={15} /> Planning Markdown
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            <Download size={15} /> Export CSV
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-[#1E2A4A] text-[#94A3B8] rounded-lg text-sm hover:text-white"
          >
            <Upload size={15} /> Importer un backup
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleImport(file);
            event.target.value = '';
          }}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#94A3B8]">
            Le JSON est ré-importable. Le Markdown est une version lisible, en lecture seule.
          </p>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20 rounded-lg text-xs hover:bg-[#EF4444]/20"
          >
            <RotateCcw size={13} /> Réinitialiser
          </button>
        </div>

        {importMessage && (
          <p className="mt-3 text-xs text-[#2BD9C5] bg-[#0D1530] rounded-lg px-3 py-2">{importMessage}</p>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {[
          { title: 'Publication manuelle', desc: 'Aucun post ne part tout seul. La plateforme prépare le brouillon, l\'humain clique sur Publier.', icon: '🖐' },
          { title: 'Brouillon jusqu\'à validation', desc: 'Idée → Brouillon → Prêt → Programmé → Publié. On ne passe à Prêt que quand tout est validé.', icon: '📝' },
          { title: 'Un post par jour à 9h', desc: 'Le créneau du matin est l\'ancre. L\'après-midi absorbe les chevauchements.', icon: '⏰' },
          { title: 'Séries à jour fixe', desc: 'Root Cause le lundi, Network le mardi, DailyOps le mercredi, Incident le jeudi, Firewall le vendredi, Review le samedi.', icon: '📅' },
          { title: 'Fréquences respectées', desc: '7 séries hebdo, 11 séries 2×/mois. 50 emplacements/mois max. Pas de remplissage forcé.', icon: '📊' },
          { title: 'Anglais par défaut', desc: 'Posts en anglais. Résumé français en premier commentaire sur Facebook et LinkedIn.', icon: '🌐' },
          { title: 'Longueurs par plateforme', desc: 'LinkedIn : 850–1100 chars. X : 280 chars/post, thread 2–3. Facebook : court et direct.', icon: '📏' },
          { title: 'Rigueur des récits', desc: 'Anonymiser. Séparer faits/hypothèses/cause. Ne jamais inventer de captures ou métriques.', icon: '🔒' },
          { title: 'Pas de remplissage', desc: 'Si une case est vide, elle reste vide. La qualité passe avant le volume.', icon: '✨' },
          { title: 'Charte visuelle', desc: 'Fond #0A1128, accent teal #2BD9C5, labels teal/blanc/gris-bleu. Rouge et ambre pour alertes uniquement.', icon: '🎨' },
        ].map(rule => (
          <div key={rule.title} className="bg-[#111C44] rounded-xl p-4 border border-[#1E2A4A]">
            <div className="flex items-start gap-3">
              <span className="text-xl">{rule.icon}</span>
              <div>
                <h3 className="text-sm font-medium text-white">{rule.title}</h3>
                <p className="text-xs text-[#94A3B8] mt-1">{rule.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Workflow */}
      <div className="bg-[#111C44] rounded-xl p-5 border border-[#1E2A4A]">
        <h3 className="text-sm font-medium text-[#2BD9C5] mb-4">Flux de travail</h3>
        <div className="flex flex-wrap items-center gap-2">
          {['Capturer', 'Planifier', 'Rédiger', 'Illustrer', 'Contrôler', 'Valider', 'Publier (main)', 'Mesurer'].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="px-3 py-2 bg-[#0D1530] rounded-lg border border-[#1E2A4A]">
                <span className="text-xs text-[#2BD9C5] font-bold">{i + 1}</span>
                <span className="text-xs text-white ml-2">{step}</span>
              </div>
              {i < 7 && <span className="text-[#94A3B8]">→</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Data ownership */}
      <div className="bg-[#0D1530] rounded-xl p-5 border border-[#2BD9C5]/20">
        <h3 className="text-sm font-medium text-[#2BD9C5] mb-2">Les données appartiennent à Steve</h3>
        <p className="text-xs text-[#94A3B8]">Tout s'exporte en CSV ou Markdown, tout se réimporte. La plateforme est un outil, pas une prison.</p>
      </div>
    </div>
  );
}

function MainContent() {
  const { state } = useApp();

  const views: Record<ViewType, React.ReactNode> = {
    dashboard: <Dashboard />,
    week: <WeekView />,
    planning: <Planning />,
    series: <SeriesView />,
    ideas: <IdeasLibrary />,
    editor: <PostEditor />,
    qa: <QAChecklistView />,
    visuals: <VisualSystem />,
    metrics: <MetricsView />,
    roadmap: <RoadmapView />,
    settings: <SettingsView />,
  };

  return (
    <main className={`transition-all duration-300 ${state.sidebarOpen ? 'ml-64' : 'ml-16'} min-h-screen bg-[#0A1128] p-6`}>
      {views[state.currentView]}
    </main>
  );
}

function AppContent() {
  return (
    <div className="min-h-screen bg-[#0A1128]">
      <Sidebar />
      <MainContent />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
