import './config/timezone.js'; // must come first: pins the process to New York time
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import mongoose from 'mongoose';
import { errorHandler, notFound } from './lib/errors.js';
import { metaRouter } from './routes/meta.js';
import { contactsRouter } from './routes/contacts.js';
import { importsRouter } from './routes/imports.js';
import { STATS_TTL, computeStats, statsRouter } from './routes/stats.js';
import { META_TTL, computeMeta } from './routes/meta.js';
import { startCacheWarming, warm } from './lib/cache.js';
import { followupsRouter } from './routes/followups.js';
import { sheetsRouter } from './routes/sheets.js';
import { viewsRouter } from './routes/views.js';
import { remindersRouter } from './routes/reminders.js';
import { duplicatesRouter } from './routes/duplicates.js';
import { templatesRouter } from './routes/templates.js';
import { emailRouter } from './routes/email.js';
import { linkedinRouter } from './routes/linkedin.js';
import { emailEvaluationRouter } from './routes/emailEvaluation.js';
import { startEmailEvaluationSync } from './services/emailEvaluation.js';
import { workspacesRouter } from './routes/workspaces.js';
import { startWorkspaceSync } from './services/workspaces.js';
import { getDbUri } from './config/db.js';
import { startAutoSync } from './services/sync.js';
import { startWriteback } from './services/writeback.js';
import { startPush } from './services/push.js';
import { startStageDateRepair } from './lib/migrations.js';
import { dayKey, getReport, history, startDailyReports } from './services/dailyReport.js';
import { pushRouter } from './routes/push.js';
import { eventsRouter } from './routes/events.js';
import { mentionsRouter } from './routes/mentions.js';
import { startChangeFeed } from './lib/changes.js';
import { seedTemplates } from './services/emailTemplates.js';
import { seedScripts } from './services/scripts.js';
import { scriptsRouter } from './routes/scripts.js';
import { mailInfo } from './services/mailer.js';
import { authRouter } from './routes/auth.js';
import { callsRouter } from './routes/calls.js';
import { startCallSync } from './services/calls.js';
import { loadSecret, requireAuth } from './lib/auth.js';
import { seedUsers } from './services/users.js';

export function createApp() {
  startAutoSync();
  startEmailEvaluationSync();
  startWorkspaceSync();
  startWriteback();
  startPush();
  startDailyReports();
  startCallSync();
  startStageDateRepair();
  startChangeFeed();
  // The dashboard's counts and the filter lists are recomputed in the background, so a page load
  // reads them from memory instead of waiting on the database (which may be a continent away).
  warm('stats', STATS_TTL, computeStats);
  warm('meta', META_TTL, computeMeta);
  // the dashboard's day strip and today's report: both are on every dashboard load
  warm('history:14', 60_000, () => history(14));
  warm(`daily:${dayKey()}`, 20_000, () => getReport(dayKey()));
  startCacheWarming();
  loadSecret()
    .then(() => seedUsers())
    .catch((err) => console.error('[auth] start-up failed:', err.message));
  seedTemplates()
    .then((n) => n && console.log(`[email] seeded ${n} built-in email templates`))
    .catch((err) => console.error('[email] could not seed templates:', err.message));
  seedScripts()
    .then((n) => n && console.log(`[scripts] seeded ${n} built-in phone scripts and Q&A entries`))
    .catch((err) => console.error('[scripts] could not seed:', err.message));
  console.log(mailInfo().configured ? `[email] sending as ${mailInfo().from}` : '[email] direct sending is off (mailto: fallback); set GMAIL_USER + GMAIL_APP_PASSWORD or SMTP_* to enable');
  const app = express();
  app.disable('x-powered-by');
  // Gzip JSON responses: a contacts page or the LinkedIn list is 100-300 KB uncompressed, ~20% of that gzipped.
  app.use(compression());
  // Content-Disposition exposed so the web app can name downloaded exports (it fetches them with the sign-in token).
  app.use(cors({ origin: true, exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '5mb' }));

  // Reports the database state too: a ping fails when the connection is down, so monitors see it.
  app.get('/api/health', async (req, res) => {
    const state = ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown';
    let dbOk = false;
    try {
      await mongoose.connection.db?.admin().ping();
      dbOk = mongoose.connection.readyState === 1;
    } catch {
      dbOk = false;
    }
    res.status(dbOk ? 200 : 503).json({ ok: dbOk, db: getDbUri(), dbState: state, time: new Date().toISOString() });
  });
  // Everything below needs a signed-in user (or the static API_TOKEN); only /api/health and /api/auth/login are open.
  app.use('/api', requireAuth);
  app.use('/api/auth', authRouter);
  app.use('/api/meta', metaRouter);
  app.use('/api/contacts', contactsRouter);
  app.use('/api/imports', importsRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/followups', followupsRouter);
  app.use('/api/sheets', sheetsRouter);
  app.use('/api/views', viewsRouter);
  app.use('/api/reminders', remindersRouter);
  app.use('/api/duplicates', duplicatesRouter);
  app.use('/api/templates', templatesRouter);
  app.use('/api/scripts', scriptsRouter);
  app.use('/api/email', emailRouter);
  app.use('/api/linkedin', linkedinRouter);
  app.use('/api/email-evaluation', emailEvaluationRouter);
  app.use('/api/workspaces', workspacesRouter);
  app.use('/api/push', pushRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/mentions', mentionsRouter);
  app.use('/api/calls', callsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
