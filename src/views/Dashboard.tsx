import { useApp, getMonthPosts, getPostMetrics } from '../store';
import { comparePosts, detectGaps } from '../lib/generateProgram';
import { WEEKDAY_NAMES_FR, formatMonthFr, getWeekday, todayISO } from '../lib/date';
import { getDailyReminder } from '../lib/reminder';
import { postsForWeek, weekStartFor } from '../lib/week';
import type { PostStatus, ViewType } from '../types';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Sparkles,
} from 'lucide-react';

const STATUS_LABELS: Record<PostStatus, string> = {
  idea: 'Idée',
  draft: 'Brouillon',
  ready: 'Prêt',
  scheduled: 'Programmé',
  published: 'Publié',
};

function statusClasses(status: PostStatus): string {
  switch (status) {
    case 'published': return 'bg-[#10B981]/15 text-[#10B981]';
    case 'ready': return 'bg-[#2BD9C5]/15 text-[#2BD9C5]';
    case 'scheduled': return 'bg-[#5EA9E9]/15 text-[#5EA9E9]';
    case 'idea': return 'bg-[#8B98A5]/15 text-[#8B98A5]';
    default: return 'bg-[#F59E0B]/15 text-[#F59E0B]';
  }
}

export function Dashboard() {
  const { state, dispatch } = useApp();
  const today = todayISO();
  const monthPosts = getMonthPosts(state);
  const metrics = getPostMetrics(state);
  const gaps = detectGaps(state.selectedMonth, state.series, state.posts);
  const nextPost = [...state.posts]
    .filter(post => post.status !== 'published' && post.date >= today)
    .sort(comparePosts)[0];

  const now = new Date();
  const reminder = getDailyReminder(
    state.posts,
    today,
    now.getHours() * 60 + now.getMinutes(),
    state.rules.reminderTime,
  );

  const weekPosts = postsForWeek(state.posts, weekStartFor(today)).sort(comparePosts);
  const missingTexts = monthPosts.filter(post => !post.platforms.linkedin.text.trim()).length;
  const missingVisuals = monthPosts.filter(post => post.visualStatus !== 'model_validated').length;
  const storiesToValidate = state.fieldStories.filter(story => story.toValidate).length;
  const nextSeries = nextPost ? state.series.find(series => series.id === nextPost.seriesId) : undefined;

  const go = (view: ViewType) => dispatch({ type: 'SET_VIEW', payload: view });
  const shiftMonth = (amount: number) => {
    const [year, month] = state.selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + amount, 1);
    dispatch({
      type: 'SET_MONTH',
      payload: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
    });
  };

  const kpis = [
    { label: 'Posts ce mois', value: metrics.total },
    { label: 'Prêts ou programmés', value: metrics.ready + metrics.scheduled },
    { label: 'Publiés', value: metrics.published },
    { label: 'QA 10/10', value: metrics.qaComplete },
    { label: 'Visuels validés', value: metrics.visualsValidated },
    { label: 'Séries couvertes', value: `${metrics.seriesCovered}/${metrics.seriesTotal}` },
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2BD9C5]">Tableau de bord</p>
          <h1 className="text-3xl font-bold text-white mt-2 tracking-tight">Bonjour Steve</h1>
          <p className="text-sm text-[#8B98A5] mt-1 capitalize">
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => shiftMonth(-1)} className="p-2 rounded-xl text-[#8B98A5] hover:bg-[#27313B] hover:text-white" aria-label="Mois précédent">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm text-white font-medium capitalize min-w-[130px] text-center">{formatMonthFr(state.selectedMonth)}</span>
          <button onClick={() => shiftMonth(1)} className="p-2 rounded-xl text-[#8B98A5] hover:bg-[#27313B] hover:text-white" aria-label="Mois suivant">
            <ChevronRight size={18} />
          </button>
          <button
            onClick={() => dispatch({ type: 'GENERATE_MONTH' })}
            className="ml-2 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#27313B] text-white text-sm hover:bg-[#33404C]"
          >
            <Sparkles size={15} /> Compléter
          </button>
        </div>
      </header>

      {reminder && (
        <section className={`rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 ${reminder.late ? 'bg-[#F59E0B]/10' : 'bg-[#2BD9C5]/10'}`}>
          <div>
            <p className={`text-sm font-semibold ${reminder.late ? 'text-[#F59E0B]' : 'text-[#2BD9C5]'}`}>
              {reminder.late ? 'Le post de 9h n’est pas marqué publié' : 'Le post de 9h approche'}
            </p>
            <p className="text-xs text-[#8B98A5] mt-1">{reminder.post.title} · publication toujours manuelle</p>
          </div>
          <button
            onClick={() => dispatch({ type: 'SELECT_POST', payload: reminder.post.id })}
            className="px-4 py-2 rounded-xl bg-white text-[#0C1116] text-xs font-semibold"
          >
            Ouvrir le post
          </button>
        </section>
      )}

      {nextPost && (
        <section className="rounded-3xl bg-[#171F27] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">Prochain post</p>
              <h2 className="text-2xl md:text-3xl font-bold text-white mt-3 leading-tight">{nextPost.title}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-[#27313B] text-white">{nextPost.date}</span>
                <span className="px-2.5 py-1 rounded-full bg-[#27313B] text-white">{nextPost.slot === 'morning' ? '9h00' : 'Après-midi'}</span>
                {nextSeries && <span className="px-2.5 py-1 rounded-full text-[#0C1116] font-semibold" style={{ backgroundColor: nextSeries.color }}>{nextSeries.name}</span>}
                <span className={`px-2.5 py-1 rounded-full ${statusClasses(nextPost.status)}`}>{STATUS_LABELS[nextPost.status]}</span>
              </div>
              <p className="text-sm text-[#8B98A5] mt-4">
                QA {nextPost.qaChecks.filter(Boolean).length}/10 · Visuel {nextPost.visualStatus === 'model_validated' ? 'validé' : 'à traiter'} · {nextPost.platforms.linkedin.charCount} caractères LinkedIn
              </p>
            </div>
            <div className="flex flex-col gap-2 min-w-[190px]">
              <button
                onClick={() => dispatch({ type: 'SELECT_POST', payload: nextPost.id })}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2BD9C5] text-[#0C1116] text-sm font-bold hover:bg-[#4BE3D1]"
              >
                <Edit3 size={16} /> Rédiger
              </button>
              <button
                onClick={() => dispatch({ type: 'SET_POST_STATUS', payload: { id: nextPost.id, status: 'published' } })}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#27313B] text-white text-sm hover:bg-[#33404C]"
              >
                <Check size={16} /> Marquer publié
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-x-6 gap-y-6">
        {kpis.map(kpi => (
          <div key={kpi.label}>
            <p className="text-3xl font-bold text-white tracking-tight">{kpi.value}</p>
            <p className="text-xs text-[#8B98A5] mt-1">{kpi.label}</p>
          </div>
        ))}
      </section>

      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
        <section className="rounded-3xl bg-[#171F27] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Cette semaine</h2>
              <p className="text-xs text-[#8B98A5] mt-1">{weekPosts.length} posts planifiés</p>
            </div>
            <button onClick={() => go('week')} className="flex items-center gap-1 text-xs text-[#2BD9C5] hover:underline">
              Vue semaine <ArrowRight size={13} />
            </button>
          </div>
          <div className="space-y-2">
            {weekPosts.slice(0, 7).map(post => (
              <button
                key={post.id}
                onClick={() => dispatch({ type: 'SELECT_POST', payload: post.id })}
                className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-[#27313B]/70 text-left"
              >
                <div className="w-14 shrink-0">
                  <p className="text-[10px] uppercase text-[#8B98A5]">{WEEKDAY_NAMES_FR[getWeekday(post.date)].slice(0, 3)}</p>
                  <p className="text-sm font-semibold text-white">{post.date.slice(8)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white truncate">{post.title}</p>
                  <p className="text-[11px] text-[#8B98A5] mt-0.5">{post.slot === 'morning' ? '9h00' : 'Après-midi'}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-[10px] shrink-0 ${statusClasses(post.status)}`}>
                  {STATUS_LABELS[post.status]}
                </span>
              </button>
            ))}
            {weekPosts.length === 0 && <p className="text-sm text-[#8B98A5]">Aucun post cette semaine.</p>}
          </div>
        </section>

        <section className="rounded-3xl bg-[#12181F] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">À traiter</h2>
            <CalendarDays size={18} className="text-[#8B98A5]" />
          </div>
          <div className="space-y-4 text-sm">
            <button onClick={() => go('planning')} className="w-full flex items-center justify-between gap-3 text-left group">
              <span className="text-[#8B98A5] group-hover:text-white">Conformité du programme</span>
              <span className={gaps.complete ? 'text-[#10B981] font-semibold' : 'text-[#F59E0B] font-semibold'}>
                {gaps.complete ? 'Conforme' : `${gaps.missingMornings.length + gaps.missingAfternoons} trous`}
              </span>
            </button>
            <button onClick={() => go('editor')} className="w-full flex items-center justify-between gap-3 text-left group">
              <span className="text-[#8B98A5] group-hover:text-white">Textes LinkedIn à rédiger</span>
              <span className="text-white font-semibold">{missingTexts}</span>
            </button>
            <button onClick={() => go('visuals')} className="w-full flex items-center justify-between gap-3 text-left group">
              <span className="text-[#8B98A5] group-hover:text-white">Visuels à valider</span>
              <span className="text-white font-semibold">{missingVisuals}</span>
            </button>
            <button onClick={() => go('ideas')} className="w-full flex items-center justify-between gap-3 text-left group">
              <span className="text-[#8B98A5] group-hover:text-white">Récits à valider</span>
              <span className={storiesToValidate > 0 ? 'text-[#F59E0B] font-semibold' : 'text-white font-semibold'}>{storiesToValidate}</span>
            </button>
          </div>
          <div className="mt-7 pt-5 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#8B98A5] mb-3">Accès rapide</p>
            <div className="flex flex-wrap gap-2">
              {([
                ['planning', 'Planning'],
                ['ideas', 'Bibliothèque'],
                ['metrics', 'Mesure'],
                ['settings', 'Règles'],
              ] as [ViewType, string][]).map(([view, label]) => (
                <button key={view} onClick={() => go(view)} className="px-3 py-2 rounded-xl bg-[#27313B] text-xs text-white hover:bg-[#33404C]">
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
