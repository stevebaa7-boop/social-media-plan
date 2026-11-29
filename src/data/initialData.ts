import { Series, Post, Idea, FieldStory, WeeklyTheme, QACheck } from '../types';

export const SERIES: Series[] = [
  { id: 'root-cause', name: 'Root Cause Monday', frequency: 'weekly', fixedDay: 1, pillar: 'Incident Analysis', promise: 'Every incident has a root cause. We find it.', formats: ['Case study', 'Timeline', 'Diagram'], paused: false, color: '#2BD9C5' },
  { id: 'network-deep-dive', name: 'Network Deep Dive', frequency: 'weekly', fixedDay: 2, pillar: 'Network', promise: 'One protocol, one deep look, every Tuesday.', formats: ['Protocol breakdown', 'Diagram', 'Command walkthrough'], paused: false, color: '#3B82F6' },
  { id: 'dailyops-minute', name: 'DailyOps Minute', frequency: 'weekly', fixedDay: 3, pillar: 'Quick Tips', promise: 'One minute, one lesson, one action.', formats: ['Quick tip', 'Checklist', 'One-liner'], paused: false, color: '#8B5CF6' },
  { id: 'incident-breakdown', name: 'Incident Breakdown', frequency: 'weekly', fixedDay: 4, pillar: 'Incident Analysis', promise: 'What happened, what we learned, what changed.', formats: ['Timeline', 'Post-mortem', 'Lessons'], paused: false, color: '#EF4444' },
  { id: 'firewall-friday', name: 'Firewall Friday', frequency: 'weekly', fixedDay: 5, pillar: 'Security', promise: 'One rule, one risk, one fix.', formats: ['Rule analysis', 'Config walkthrough', 'Risk assessment'], paused: false, color: '#F59E0B' },
  { id: 'did-you-know', name: 'Did You Know?', frequency: 'weekly', fixedDay: undefined, pillar: 'Education', promise: 'Surprising facts that change how you work.', formats: ['Fact card', 'Did you know', 'Myth busting'], paused: false, color: '#10B981' },
  { id: 'week-in-review', name: 'Week in Review', frequency: 'weekly', fixedDay: 6, pillar: 'Recap', promise: 'What happened this week, what matters.', formats: ['Recap', 'Highlights', 'Lessons'], paused: false, color: '#6366F1' },
  { id: 'tools-of-week', name: 'Tools of the Week', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Tools', promise: 'One tool that saves time.', formats: ['Tool review', 'Comparison', 'Setup guide'], paused: false, color: '#EC4899' },
  { id: 'cyber-ops', name: 'Cybersecurity in Operations', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Security', promise: 'Security from the operator perspective.', formats: ['Threat analysis', 'Config review', 'Best practice'], paused: false, color: '#DC2626' },
  { id: 'infra-explained', name: 'Infrastructure Explained', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Infrastructure', promise: 'How things work under the hood.', formats: ['Architecture diagram', 'Flow explanation', 'Component breakdown'], paused: false, color: '#0EA5E9' },
  { id: 'weekly-incident', name: 'Weekly Incident', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Incident Analysis', promise: 'A real incident, anonymized, with lessons.', formats: ['Incident report', 'Timeline', 'Lessons learned'], paused: false, color: '#F97316' },
  { id: 'packet-of-week', name: 'Packet of the Week', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Network', promise: 'One packet, one story.', formats: ['Packet capture', 'Wireshark walkthrough', 'Protocol analysis'], paused: false, color: '#14B8A6' },
  { id: 'mistakes-to-avoid', name: 'Mistakes to Avoid', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Lessons', promise: 'Real mistakes, real consequences, real fixes.', formats: ['Mistake story', 'Before/after', 'Checklist'], paused: false, color: '#E11D48' },
  { id: 'career-ops', name: 'Career & Operations', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Career', promise: 'The human side of operations.', formats: ['Career story', 'Advice', 'Reflection'], paused: false, color: '#A855F7' },
  { id: 'sunday-ops-tip', name: 'Sunday Ops Tip', frequency: 'twice_monthly', fixedDay: 0, pillar: 'Tips', promise: 'One actionable tip for the week ahead.', formats: ['Quick tip', 'Checklist', 'Command'], paused: false, color: '#22D3EE' },
  { id: 'behind-dailyops', name: 'Behind DailyOps', frequency: 'twice_monthly', fixedDay: 0, pillar: 'Meta', promise: 'The story behind the content.', formats: ['Behind the scenes', 'Process', 'Reflection'], paused: false, color: '#64748B' },
  { id: 'operators-library', name: "Operator's Library", frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Resources', promise: 'One book, one article, one resource.', formats: ['Book review', 'Article summary', 'Resource list'], paused: false, color: '#84CC16' },
  { id: 'dailyops-products', name: 'DailyOps Products', frequency: 'twice_monthly', fixedDay: undefined, pillar: 'Products', promise: 'What we build and why.', formats: ['Product update', 'Feature highlight', 'Use case'], paused: false, color: '#F472B6' },
];

export const QA_CHECKS: QACheck[] = [
  { id: 1, label: 'Facts confirmed', description: 'Separate observed from assumed. No hypothesis presented as certainty.' },
  { id: 2, label: 'Anonymization', description: 'No names, IPs, serial numbers, client names, hostnames.' },
  { id: 3, label: 'Unique angle', description: 'One central lesson. Not trying to say everything at once.' },
  { id: 4, label: 'LinkedIn format', description: 'Hook, story, analysis, lesson, question. 850–1100 characters.' },
  { id: 5, label: 'Facebook format', description: 'Short, direct, human. Not a LinkedIn copy-paste.' },
  { id: 6, label: 'X format', description: 'Each post ≤280 chars. Thread of 2–3 if needed. One idea per post.' },
  { id: 7, label: 'Visual', description: 'Readable on mobile, accurate, good contrast, logo present, no sensitive data.' },
  { id: 8, label: 'French comment', description: 'Natural summary, not a mechanical translation.' },
  { id: 9, label: 'Links & CTA', description: 'Working link, single CTA, no unvalidated promises.' },
  { id: 10, label: 'Final status', description: 'Move to "Scheduled" only after text and visual validation.' },
];

// Generate December 2026 posts (Nov 30 - Dec 31)
function generateDecemberPosts(): Post[] {
  const posts: Post[] = [];
  const startDate = new Date(2026, 10, 30); // Nov 30
  const endDate = new Date(2026, 11, 31); // Dec 31
  
  const weeklySeries = SERIES.filter(s => s.frequency === 'weekly');
  const biMonthlySeries = SERIES.filter(s => s.frequency === 'twice_monthly');
  
  let biMonthlyCounter: Record<string, number> = {};
  biMonthlySeries.forEach(s => { biMonthlyCounter[s.id] = 0; });
  
  let currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay();
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayOfMonth = currentDate.getDate();
    
    // Morning slot: fixed day series
    const fixedSeries = weeklySeries.find(s => s.fixedDay === dayOfWeek);
    if (fixedSeries) {
      let title = fixedSeries.name;
      // If not on the fixed day (for flexible weekly), use base name without day
      if (fixedSeries.fixedDay !== undefined && fixedSeries.fixedDay === dayOfWeek) {
        title = fixedSeries.name;
      }
      posts.push({
        id: `dec-${dateStr}-am-${fixedSeries.id}`,
        seriesId: fixedSeries.id,
        title: title,
        date: dateStr,
        slot: 'morning',
        status: 'draft',
        visualStatus: 'none',
        platforms: {
          linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
          facebook: { text: '', charCount: 0, charTarget: [100, 300] },
          x: { text: '', charCount: 0, charTarget: [1, 280] },
        },
        qaChecks: Array(10).fill(false),
        notes: '',
      });
    }
    
    // Flexible weekly series (Did You Know?) - place on remaining days
    const flexibleWeekly = weeklySeries.find(s => s.fixedDay === undefined);
    if (flexibleWeekly && !fixedSeries) {
      // Place on Sundays or when no fixed series
      if (dayOfWeek === 0 || (dayOfWeek !== 1 && dayOfWeek !== 2 && dayOfWeek !== 3 && dayOfWeek !== 4 && dayOfWeek !== 5 && dayOfWeek !== 6)) {
        posts.push({
          id: `dec-${dateStr}-am-${flexibleWeekly.id}`,
          seriesId: flexibleWeekly.id,
          title: flexibleWeekly.name,
          date: dateStr,
          slot: 'morning',
          status: 'draft',
          visualStatus: 'none',
          platforms: {
            linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
            facebook: { text: '', charCount: 0, charTarget: [100, 300] },
            x: { text: '', charCount: 0, charTarget: [1, 280] },
          },
          qaChecks: Array(10).fill(false),
          notes: '',
        });
      }
    }
    
    // Sunday: alternate between Sunday Ops Tip and Behind DailyOps
    if (dayOfWeek === 0) {
      const sundaySeries = (dayOfMonth % 14 < 7) ? 'sunday-ops-tip' : 'behind-dailyops';
      const series = SERIES.find(s => s.id === sundaySeries)!;
      posts.push({
        id: `dec-${dateStr}-am-${sundaySeries}`,
        seriesId: sundaySeries,
        title: series.name,
        date: dateStr,
        slot: 'morning',
        status: 'draft',
        visualStatus: 'none',
        platforms: {
          linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
          facebook: { text: '', charCount: 0, charTarget: [100, 300] },
          x: { text: '', charCount: 0, charTarget: [1, 280] },
        },
        qaChecks: Array(10).fill(false),
        notes: '',
      });
    }
    
    // Afternoon slots: bi-monthly series
    if (biMonthlyCounter && dayOfMonth <= 15 && dayOfMonth % 7 === 0) {
      const available = biMonthlySeries.filter(s => biMonthlyCounter[s.id] < 1);
      if (available.length > 0) {
        const series = available[0];
        biMonthlyCounter[series.id]++;
        posts.push({
          id: `dec-${dateStr}-pm-${series.id}`,
          seriesId: series.id,
          title: series.name,
          date: dateStr,
          slot: 'afternoon',
          status: 'draft',
          visualStatus: 'none',
          platforms: {
            linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
            facebook: { text: '', charCount: 0, charTarget: [100, 300] },
            x: { text: '', charCount: 0, charTarget: [1, 280] },
          },
          qaChecks: Array(10).fill(false),
          notes: '',
        });
      }
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return posts;
}

// Generate January 2027 posts
function generateJanuaryPosts(): Post[] {
  const posts: Post[] = [];
  const startDate = new Date(2027, 0, 1);
  const endDate = new Date(2027, 0, 31);
  
  const weeklySeries = SERIES.filter(s => s.frequency === 'weekly');
  const biMonthlySeries = SERIES.filter(s => s.frequency === 'twice_monthly');
  
  let biMonthlyCounter: Record<string, number> = {};
  biMonthlySeries.forEach(s => { biMonthlyCounter[s.id] = 0; });
  
  let biMonthlyPhase = 0;
  
  let currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay();
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayOfMonth = currentDate.getDate();
    
    // Morning slot: fixed day series
    const fixedSeries = weeklySeries.find(s => s.fixedDay === dayOfWeek);
    if (fixedSeries) {
      posts.push({
        id: `jan-${dateStr}-am-${fixedSeries.id}`,
        seriesId: fixedSeries.id,
        title: fixedSeries.name,
        date: dateStr,
        slot: 'morning',
        status: 'draft',
        visualStatus: 'none',
        platforms: {
          linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
          facebook: { text: '', charCount: 0, charTarget: [100, 300] },
          x: { text: '', charCount: 0, charTarget: [1, 280] },
        },
        qaChecks: Array(10).fill(false),
        notes: '',
      });
    }
    
    // Sunday alternation
    if (dayOfWeek === 0) {
      const sundaySeries = (dayOfMonth % 14 < 7) ? 'sunday-ops-tip' : 'behind-dailyops';
      const series = SERIES.find(s => s.id === sundaySeries)!;
      posts.push({
        id: `jan-${dateStr}-am-${sundaySeries}`,
        seriesId: sundaySeries,
        title: series.name,
        date: dateStr,
        slot: 'morning',
        status: 'draft',
        visualStatus: 'none',
        platforms: {
          linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
          facebook: { text: '', charCount: 0, charTarget: [100, 300] },
          x: { text: '', charCount: 0, charTarget: [1, 280] },
        },
        qaChecks: Array(10).fill(false),
        notes: '',
      });
    }
    
    // Afternoon slots for bi-monthly
    if ((dayOfMonth === 8 || dayOfMonth === 22) && biMonthlyPhase < 2) {
      const available = biMonthlySeries.filter(s => biMonthlyCounter[s.id] < (biMonthlyPhase + 1));
      const toAdd = available.slice(0, 2);
      toAdd.forEach((series, idx) => {
        biMonthlyCounter[series.id]++;
        posts.push({
          id: `jan-${dateStr}-pm-${series.id}-${idx}`,
          seriesId: series.id,
          title: series.name,
          date: dateStr,
          slot: 'afternoon',
          status: 'draft',
          visualStatus: 'none',
          platforms: {
            linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
            facebook: { text: '', charCount: 0, charTarget: [100, 300] },
            x: { text: '', charCount: 0, charTarget: [1, 280] },
          },
          qaChecks: Array(10).fill(false),
          notes: '',
        });
      });
      biMonthlyPhase++;
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return posts;
}

// Sample posts with content (Dec 1-13)
const sampleContent: Partial<Post>[] = [
  {
    id: 'dec-2026-12-01-am-root-cause',
    title: 'Root Cause Monday — The DNS Cache That Lied',
    platforms: {
      linkedin: { text: 'Monday morning. The monitoring dashboard shows green across the board.\n\nBut users are reporting slow access to the internal portal.\n\nWe check DNS. The resolver cache shows the old IP — from before the migration last weekend. The TTL was set to 24 hours. Nobody flushed the cache.\n\nRoot cause: a migration checklist that didn\'t include "flush DNS cache on all resolvers."\n\nLesson: migrations aren\'t done when the servers are up. They\'re done when the last cache expires.\n\nWhat\'s on your migration checklist that everyone forgets?', charCount: 570, charTarget: [850, 1100] as [number, number], frenchSummary: 'Lundi matin, le monitoring est au vert. Mais les utilisateurs signalent des lenteurs. Cause : le cache DNS n\'a pas été flushé après la migration. Leçon : une migration n\'est finie que quand le dernier cache expire.' },
      facebook: { text: 'The monitoring said green. Users said slow.\nThe answer was in the DNS cache — still pointing to the old IP, 24 hours after migration.\n\nMigrations aren\'t done when servers are up. They\'re done when the last cache expires.\n\nWhat do you always forget on your migration checklist?', charCount: 290, charTarget: [100, 300] as [number, number], frenchSummary: 'Le monitoring disait vert. Les utilisateurs disaient lent. Réponse : le cache DNS pointait encore vers l\'ancienne IP, 24h après la migration.' },
      x: { text: '1/ Monday morning. Dashboard green. Users reporting slow portal access.\n\nWe checked DNS. The resolver cache still had the old IP — 24h after migration.\n\nThe TTL was 24 hours. Nobody flushed the cache.', charCount: 225, charTarget: [1, 280] as [number, number] },
    },
  },
  {
    id: 'dec-2026-12-02-am-network-deep-dive',
    title: 'Network Deep Dive — DHCP Option 150',
    platforms: {
      linkedin: { text: 'Most people know DHCP gives out IP addresses.\n\nFew know about Option 150.\n\nOption 150 tells IP phones where to find their TFTP server for configuration files. Without it, phones boot but can\'t register.\n\nWe spent 3 hours debugging "phones not registering" last month. The DHCP scope was correct. The VLAN was correct. Option 150 was missing.\n\nOne line in the DHCP config. One hour saved per incident.\n\nWhat\'s a DHCP option that saved you hours of debugging?', charCount: 530, charTarget: [850, 1100] as [number, number], frenchSummary: 'Option 150 DHCP : elle indique aux téléphones IP où trouver leur serveur TFTP. Sans elle, les phones bootent mais ne s\'enregistrent pas. 3h de debug économisées avec une ligne de config.' },
      facebook: { text: 'DHCP Option 150: the one-line config that tells IP phones where their TFTP server lives.\n\nMissing it = 3 hours of "why won\'t these phones register?"\n\nKnow your DHCP options. They save weekends.', charCount: 210, charTarget: [100, 300] as [number, number], frenchSummary: 'Option 150 DHCP : la config d\'une ligne qui dit aux téléphones IP où est leur TFTP. Sans elle = 3h de debug.' },
      x: { text: '1/ DHCP Option 150.\n\nMost people know DHCP gives IPs.\nFew know Option 150 tells IP phones where their TFTP server is.\n\nWithout it: phones boot but don\'t register.\nWith it: one line of config saves 3 hours of debugging.', charCount: 245, charTarget: [1, 280] as [number, number] },
    },
  },
];

export const INITIAL_POSTS: Post[] = [...generateDecemberPosts(), ...generateJanuaryPosts()];

// Apply sample content
sampleContent.forEach(sample => {
  const idx = INITIAL_POSTS.findIndex(p => p.id === sample.id);
  if (idx >= 0 && sample.platforms) {
    INITIAL_POSTS[idx] = { ...INITIAL_POSTS[idx], ...sample, title: sample.title || INITIAL_POSTS[idx].title };
  }
});

// Set some posts to have content for the first 14 days
const postsWithContent = INITIAL_POSTS.filter(p => {
  const d = new Date(p.date);
  return d >= new Date(2026, 10, 30) && d <= new Date(2026, 11, 13);
});
postsWithContent.forEach((p, i) => {
  if (i % 3 === 0 && !p.platforms.linkedin.text) {
    p.platforms.linkedin.text = `[Draft content for ${p.title}]\n\nThis post covers ${SERIES.find(s => s.id === p.seriesId)?.promise || 'an important topic'}.\n\nKey points:\n- Observation from the field\n- Analysis of the situation\n- Actionable takeaway\n\nWhat\'s your experience with this?`;
    p.platforms.linkedin.charCount = p.platforms.linkedin.text.length;
    p.platforms.facebook.text = `Quick take on ${p.title.toLowerCase()}.\n\nOne observation, one lesson, one action.\n\nThoughts?`;
    p.platforms.facebook.charCount = p.platforms.facebook.text.length;
    p.platforms.x.text = `Thread on ${p.title.toLowerCase()} 🧵\n\nKey insight from this week's operations.`;
    p.platforms.x.charCount = p.platforms.x.text.length;
  }
});

export const FIELD_STORIES: FieldStory[] = [
  {
    id: 'fs-01', code: 'FS-01', title: 'The Silent BGP Peer',
    summary: 'A BGP session went down silently. No alert fired because the monitoring checked connectivity, not session state.',
    facts: 'BGP peer between two routers stopped exchanging routes. Monitoring showed interface up. Traffic rerouted through a longer path. Users experienced latency but no outage.',
    hypothesis: 'The monitoring system only checked interface status, not BGP session state.',
    confirmedCause: 'Confirmed: monitoring polled interface status only. BGP session state was not monitored. Fix: added BGP session state check to monitoring.',
    limits: ['Router model anonymized', 'Client network anonymized', 'Exact latency figures not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-01...',
    facebookText: 'Short Facebook version for FS-01...',
    xThread: ['Thread post 1 for FS-01...', 'Thread post 2 for FS-01...'],
    frenchSummary: 'Un pair BGP est tombé silencieusement. Pas d\'alerte car le monitoring vérifiait la connectivité, pas l\'état de session.',
    visualDirection: 'Dark background, network diagram showing two routers with BGP session down, red indicator on monitoring dashboard',
    visualPrompt: 'Dark blue background #0A1128, minimal network diagram, two routers connected, BGP session indicator red, monitoring dashboard showing green (false positive), teal accent #2BD9C5, 1080x1080',
  },
  {
    id: 'fs-02', code: 'FS-02', title: 'The Firewall Rule That Opened the World',
    summary: 'A single firewall rule with source "any" was added during an emergency and forgotten for 6 months.',
    facts: 'During a production incident, a firewall rule was added to allow troubleshooting from an external partner. Source was set to "any" instead of the partner IP. The rule stayed for 6 months until a routine audit.',
    hypothesis: 'The rule was added in urgency without proper documentation or review process.',
    confirmedCause: 'Confirmed: emergency change process bypassed the standard review. No automated audit of "any" source rules existed.',
    limits: ['Firewall vendor anonymized', 'Partner identity anonymized', 'Exact duration verified from logs'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-02...',
    facebookText: 'Short Facebook version for FS-02...',
    xThread: ['Thread post 1 for FS-02...', 'Thread post 2 for FS-02...'],
    frenchSummary: 'Une règle firewall avec source "any" ajoutée en urgence et oubliée pendant 6 mois. L\'audit de routine l\'a trouvée.',
    visualDirection: 'Firewall rule visualization, source field highlighted in red showing "any", timeline showing 6 months',
    visualPrompt: 'Dark blue background, firewall rule interface mockup, source field showing "ANY" in red, timeline bar showing 6 months, teal accent, 1080x1080',
  },
  {
    id: 'fs-03', code: 'FS-03', title: 'The Backup That Never Restored',
    summary: 'Backups ran successfully every night. The first restore test failed because the backup format was incompatible with the new server version.',
    facts: 'Nightly backups completed with status "success." A server replacement was needed. The restore failed: backup software version on the new server couldn\'t read the old format. No restore test had been done in 18 months.',
    hypothesis: 'The backup software was updated on the source server but not tested against the target format.',
    confirmedCause: 'Confirmed: backup software auto-updated on production but the restore procedure was never tested after the update. Fix: quarterly restore tests added to operations calendar.',
    limits: ['Software names anonymized', 'Server specs anonymized', 'Data volume not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-03...',
    facebookText: 'Short Facebook version for FS-03...',
    xThread: ['Thread post 1 for FS-03...', 'Thread post 2 for FS-03...'],
    frenchSummary: 'Les backups tournaient chaque nuit. Le premier test de restauration a échoué : le format était incompatible avec la nouvelle version du serveur.',
    visualDirection: 'Backup success indicators vs restore failure, contrast between green backups and red restore',
    visualPrompt: 'Dark background, split view: left side showing green backup success checks, right side showing red restore failure, calendar showing 18 months gap, teal accent, 1080x1080',
  },
  {
    id: 'fs-04', code: 'FS-04', title: 'The NTP Drift Nobody Noticed',
    summary: 'Servers drifted 47 seconds apart over 3 months. Logs became unreliable for incident correlation.',
    facts: 'Three servers in a cluster gradually drifted in time. NTP was configured but pointed to a local server that itself was not synchronized. The drift was 47 seconds over 3 months. Incident correlation became impossible.',
    hypothesis: 'The local NTP server lost its upstream sync and nobody monitored NTP health.',
    confirmedCause: 'Confirmed: local NTP server lost connection to upstream stratum 1 server. No alert on NTP sync status. Fix: external NTP source added, NTP health monitoring implemented.',
    limits: ['Server count and roles anonymized', 'Exact drift timeline simplified', 'Industry not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-04...',
    facebookText: 'Short Facebook version for FS-04...',
    xThread: ['Thread post 1 for FS-04...', 'Thread post 2 for FS-04...'],
    frenchSummary: 'Trois serveurs ont dérivé de 47 secondes en 3 mois. Le NTP pointait vers un serveur local non synchronisé. La corrélation des logs est devenue impossible.',
    visualDirection: 'Timeline showing time drift growing, clock icons diverging',
    visualPrompt: 'Dark background, three clock icons diverging over time, timeline showing 47-second drift over 3 months, NTP hierarchy diagram, teal accent, 1080x1080',
  },
  {
    id: 'fs-05', code: 'FS-05', title: 'The VLAN That Crossed Buildings',
    summary: 'A VLAN spanned two buildings over a WAN link. When the link went down, half the users lost access to resources on the other side.',
    facts: 'VLAN configured to span two physical locations over a WAN link for "simplicity." WAN link failed during a storm. Users on both sides lost access to resources on the other side. No local DHCP, no local DNS for that VLAN.',
    hypothesis: 'The VLAN was extended for convenience without considering failure modes.',
    confirmedCause: 'Confirmed: VLAN extended over WAN for simplicity. No local services for that VLAN on either side. Fix: local DHCP and DNS deployed, VLAN restricted to single location.',
    limits: ['Building names anonymized', 'WAN provider anonymized', 'User count not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-05...',
    facebookText: 'Short Facebook version for FS-05...',
    xThread: ['Thread post 1 for FS-05...', 'Thread post 2 for FS-05...'],
    frenchSummary: 'Un VLAN traversait deux bâtiments via un lien WAN. Quand le lien est tombé, la moitié des utilisateurs a perdu l\'accès aux ressources.',
    visualDirection: 'Two buildings connected by WAN link, VLAN crossing the link, link broken in the middle',
    visualPrompt: 'Dark background, two building icons connected by a WAN link line, VLAN indicator crossing the link, link broken with X mark, teal accent, 1080x1080',
  },
  {
    id: 'fs-06', code: 'FS-06', title: 'The Certificate That Expired at 3 AM',
    summary: 'A service certificate expired at 3 AM on a Sunday. No alert because the monitoring checked the service, not the certificate expiry.',
    facts: 'TLS certificate for an internal service expired at 3:00 AM Sunday. Users accessing the service at 7 AM Monday got browser warnings. Monitoring showed the service as "up" because it was still running — just with an expired cert.',
    hypothesis: 'Certificate expiry monitoring was not configured.',
    confirmedCause: 'Confirmed: no certificate expiry monitoring existed. Certificate was manually renewed once a year. Fix: automated expiry alerts at 30, 14, and 7 days.',
    limits: ['Service name anonymized', 'Certificate authority anonymized', 'Exact user impact not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-06...',
    facebookText: 'Short Facebook version for FS-06...',
    xThread: ['Thread post 1 for FS-06...', 'Thread post 2 for FS-06...'],
    frenchSummary: 'Un certificat TLS a expiré à 3h du matin un dimanche. Pas d\'alerte car le monitoring vérifiait le service, pas l\'expiration du certificat.',
    visualDirection: 'Certificate icon with expiry date, clock showing 3 AM, alert gap visualization',
    visualPrompt: 'Dark background, certificate icon with red expiry stamp, clock showing 3:00 AM, gap between expiry and discovery highlighted, teal accent, 1080x1080',
  },
  {
    id: 'fs-07', code: 'FS-07', title: 'The Rollback That Rolled Forward',
    summary: 'A rollback after a failed deployment actually applied newer configuration because the "backup" was taken after a partial update.',
    facts: 'Deployment of a configuration update failed halfway. Team initiated rollback. The "backup" configuration was actually taken after a partial automated update had already modified some settings. Rollback applied a mix of old and new config.',
    hypothesis: 'The backup was taken at the wrong point in the deployment process.',
    confirmedCause: 'Confirmed: backup script ran after the pre-deployment automated steps but before the main deployment. The "backup" was not a true pre-change snapshot. Fix: backup now taken before any deployment steps.',
    limits: ['Platform anonymized', 'Configuration type anonymized', 'Team size not disclosed'],
    toValidate: false,
    linkedinText: 'Full LinkedIn post for FS-07...',
    facebookText: 'Short Facebook version for FS-07...',
    xThread: ['Thread post 1 for FS-07...', 'Thread post 2 for FS-07...'],
    frenchSummary: 'Un rollback après un déploiement raté a en fait appliqué une configuration plus récente car la "sauvegarde" avait été faite après une mise à jour partielle.',
    visualDirection: 'Timeline showing deployment steps, backup point in wrong position, rollback arrow going to wrong state',
    visualPrompt: 'Dark background, deployment timeline with steps, backup marker in wrong position (after partial update), rollback arrow pointing to mixed state, teal accent, 1080x1080',
  },
  {
    id: 'fs-08', code: 'FS-08', title: 'The FortiGate Policy That Allowed Too Much',
    summary: 'A FortiGate firewall policy was created with a broad source range during a project and never narrowed down.',
    facts: 'During a network project, a FortiGate policy was created to allow traffic from a broad IP range (entire /16) instead of the specific /24 needed. The project ended. The policy remained. A security audit 8 months later flagged it.',
    hypothesis: 'The broad range was used for convenience during testing and never tightened.',
    confirmedCause: 'TO VALIDATE — Facts from field report, exact policy details and timeline need confirmation from original engineer.',
    limits: ['FortiGate model anonymized', 'Network ranges anonymized', 'Project details anonymized', 'FACTS NOT YET VALIDATED'],
    toValidate: true,
    linkedinText: '',
    facebookText: '',
    xThread: [],
    frenchSummary: 'Une politique FortiGate créée avec une plage source trop large pendant un projet et jamais réduite. ⚠️ Faits à valider.',
    visualDirection: 'FortiGate policy interface, source range highlighted as too broad, timeline showing 8 months',
    visualPrompt: 'Dark background, firewall policy interface, source range field showing broad /16 range highlighted in amber, timeline showing 8 months, teal accent, 1080x1080',
  },
  {
    id: 'fs-09', code: 'FS-09', title: 'The Cisco FTD Migration That Lost Rules',
    summary: 'During a migration to Cisco FTD, several access rules were not carried over because the migration tool didn\'t support the old rule format.',
    facts: 'Migration from legacy ASA to Cisco FTD. The migration tool converted most rules but silently dropped rules that used the old object-group format. 7 rules were lost. Discovered when services stopped working 2 days after migration.',
    hypothesis: 'The migration tool has a known limitation with legacy object-group syntax.',
    confirmedCause: 'TO VALIDATE — Migration tool behavior needs confirmation, exact rule count and service impact need verification.',
    limits: ['Cisco FTD version anonymized', 'Migration tool name anonymized', 'Service details anonymized', 'FACTS NOT YET VALIDATED'],
    toValidate: true,
    linkedinText: '',
    facebookText: '',
    xThread: [],
    frenchSummary: 'Lors d\'une migration vers Cisco FTD, des règles d\'accès ont été perdues car l\'outil ne supportait pas l\'ancien format. ⚠️ Faits à valider.',
    visualDirection: 'Migration diagram showing rules being transferred, some rules dropped/lost in transit',
    visualPrompt: 'Dark background, migration diagram: old firewall to new FTD, rules flowing between them, some rules falling/dropping in the middle, amber warning indicators, teal accent, 1080x1080',
  },
];

export const WEEKLY_THEMES: WeeklyTheme[] = [
  {
    id: 'theme-dns', name: 'DNS', weekStart: '2027-01-04',
    angles: [
      { seriesId: 'root-cause', angle: 'DNS cache poisoning incident' },
      { seriesId: 'network-deep-dive', angle: 'DNS resolution flow deep dive' },
      { seriesId: 'dailyops-minute', angle: 'Quick DNS troubleshooting command' },
      { seriesId: 'firewall-friday', angle: 'DNS firewall rules and filtering' },
      { seriesId: 'did-you-know', angle: 'DNS fact most operators don\'t know' },
    ],
  },
  {
    id: 'theme-dhcp', name: 'DHCP', weekStart: '2027-01-11',
    angles: [
      { seriesId: 'root-cause', angle: 'DHCP exhaustion incident' },
      { seriesId: 'network-deep-dive', angle: 'DHCP options deep dive' },
      { seriesId: 'dailyops-minute', angle: 'DHCP lease time optimization' },
      { seriesId: 'incident-breakdown', angle: 'DHCP server failover failure' },
      { seriesId: 'did-you-know', angle: 'DHCP option you didn\'t know existed' },
    ],
  },
  {
    id: 'theme-vpn', name: 'VPN', weekStart: '2027-01-18',
    angles: [
      { seriesId: 'root-cause', angle: 'VPN tunnel drop root cause' },
      { seriesId: 'network-deep-dive', angle: 'VPN split tunnel vs full tunnel' },
      { seriesId: 'cyber-ops', angle: 'VPN security misconfigurations' },
      { seriesId: 'firewall-friday', angle: 'VPN firewall rules audit' },
      { seriesId: 'weekly-incident', angle: 'VPN capacity planning failure' },
    ],
  },
  {
    id: 'theme-documentation', name: 'Documentation', weekStart: '2027-01-25',
    angles: [
      { seriesId: 'dailyops-minute', angle: 'Documentation template that works' },
      { seriesId: 'career-ops', angle: 'Why documentation is a career skill' },
      { seriesId: 'mistakes-to-avoid', angle: 'The incident that had no documentation' },
      { seriesId: 'week-in-review', angle: 'Week of documentation lessons' },
      { seriesId: 'behind-dailyops', angle: 'How DailyOps documents its own process' },
    ],
  },
  {
    id: 'theme-rollback', name: 'Rollback', weekStart: '2027-02-01',
    angles: [
      { seriesId: 'root-cause', angle: 'Rollback that failed root cause' },
      { seriesId: 'incident-breakdown', angle: 'When rollback makes things worse' },
      { seriesId: 'dailyops-minute', angle: 'Rollback checklist essentials' },
      { seriesId: 'mistakes-to-avoid', angle: 'The rollback that wasn\'t a real rollback' },
      { seriesId: 'tools-of-week', angle: 'Tools for safe rollbacks' },
    ],
  },
];

export const IDEAS: Idea[] = [
  { id: 'idea-01', title: 'From SysAdmin to SRE in 12 months', description: 'The journey, the mindset shift, the skills that transferred and those that didn\'t.', seriesId: 'career-ops', source: 'reserve', status: 'active', createdAt: '2026-11-15' },
  { id: 'idea-02', title: 'What on-call really teaches you', description: 'Less learned in on-call that no course teaches. Pattern recognition, calm under pressure, communication.', seriesId: 'career-ops', source: 'reserve', status: 'active', createdAt: '2026-11-18' },
  { id: 'idea-03', title: 'The 5-minute rule for incident response', description: 'If you can\'t explain the incident in 5 minutes, you don\'t understand it yet.', seriesId: 'dailyops-minute', source: 'reserve', status: 'active', createdAt: '2026-11-20' },
  { id: 'idea-04', title: 'Why your monitoring lies to you', description: 'Green dashboards don\'t mean healthy. The gap between monitoring and observability.', seriesId: 'did-you-know', source: 'reserve', status: 'active', createdAt: '2026-11-22' },
  { id: 'idea-05', title: 'The config file that nobody dares to touch', description: 'Legacy configs that work but nobody understands. The risk of "don\'t touch it."', seriesId: 'mistakes-to-avoid', source: 'reserve', status: 'active', createdAt: '2026-11-25' },
  { id: 'idea-06', title: 'Network diagrams: the ones that save incidents', description: 'What to include, what to skip, and why the diagram from 2019 saved you today.', seriesId: 'infra-explained', source: 'reserve', status: 'active', createdAt: '2026-11-28' },
  { id: 'idea-07', title: 'The meeting that replaced a monitoring alert', description: 'When human communication fills a gap that automation should cover.', seriesId: 'weekly-incident', source: 'reserve', status: 'active', createdAt: '2026-11-29' },
];
