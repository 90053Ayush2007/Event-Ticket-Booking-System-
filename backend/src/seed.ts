import path from 'node:path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import { createApp, type AppInstance } from './app.js';
import { toCents, type ValidatedCreateEvent } from './domain/eventRules.js';
import type { PublicUser } from './domain/types.js';

function addDays(base: Date, days: number, hourUtc = 19): string {
  const date = new Date(base.getTime());
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

function buildIndiaEvents(referenceNow: Date) {
  return [
    {
      eventCode: 'IND-CON-2026-01',
      name: 'Arijit & Symphony Unplugged Night',
      venue: 'Jio World Garden, Mumbai, India',
      category: 'concert',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 3, 19),
      ticketPriceCents: toCents(55),
      seatsAvailable: 180,
      description:
        'An open-air acoustic orchestral concert in Mumbai blending contemporary Indian melodies with a 40-piece live symphony.'
    },
    {
      eventCode: 'IND-CONF-2026-02',
      name: 'Bengaluru Systems & Craftsmanship Con',
      venue: 'Bangalore International Exhibition Centre, Bengaluru, India',
      category: 'conference',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 6, 9),
      ticketPriceCents: toCents(89),
      seatsAvailable: 95,
      description:
        'India flagship engineering summit covering TDD craftsmanship, resilient microservices, and applied AI tooling.'
    },
    {
      eventCode: 'IND-SPRT-2026-03',
      name: 'Indian Premier T20 Clash: Mumbai vs Chennai',
      venue: 'Wankhede Stadium, Mumbai, India',
      category: 'sports',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 9, 14),
      ticketPriceCents: toCents(65),
      seatsAvailable: 12,
      description:
        'Rivalry showdown under the Arabian Sea floodlights with North Stand pavilion access and live fan zone.'
    },
    {
      eventCode: 'IND-THTR-2026-04',
      name: 'Mughal-e-Azam: The Grand Musical',
      venue: 'Nita Mukesh Ambani Cultural Centre, Mumbai, India',
      category: 'theatre',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 13, 19),
      ticketPriceCents: toCents(72),
      seatsAvailable: 60,
      description:
        'Acclaimed theatrical spectacle featuring classical Kathak ensembles, live orchestration, and monumental stagecraft.'
    },
    {
      eventCode: 'IND-CON-2026-05',
      name: 'Sunburn Sunset Electronic Showcase',
      venue: 'Vagator Hilltop Arena, Goa, India',
      category: 'concert',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 20, 17),
      ticketPriceCents: toCents(48),
      seatsAvailable: 110,
      description:
        'Coastal cliffside electronic music showcase featuring headline DJs and sunset visual art installations.'
    },
    {
      eventCode: 'IND-CONF-2026-06',
      name: 'Hyderabad Cloud & AI Builders Forum',
      venue: 'HITEX Exhibition Center, Hyderabad, India',
      category: 'conference',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 24, 10),
      ticketPriceCents: toCents(75),
      seatsAvailable: 150,
      description:
        'Full-day architecture summit featuring distributed SQLite/Postgres patterns, developer workflows, and live workshops.'
    },
    {
      eventCode: 'IND-SPRT-2026-07',
      name: 'New Delhi Stadium Athletics & Relay Classic',
      venue: 'Jawaharlal Nehru Stadium, New Delhi, India',
      category: 'sports',
      region: 'india' as const,
      dateTime: addDays(referenceNow, 28, 16),
      ticketPriceCents: toCents(29),
      seatsAvailable: 260,
      description:
        'Evening floodlit track and field showcase featuring national sprint finals and youth relay championships.'
    }
  ];
}

function buildInternationalEvents(referenceNow: Date) {
  return [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Pulse Electronic Tour',
      venue: 'Starlight Dome Arena, Austin, USA',
      category: 'concert',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 4, 20),
      ticketPriceCents: toCents(79.5),
      seatsAvailable: 140,
      description:
        'An immersive 360-degree audiovisual electronic concert featuring spatial surround acoustics and live analog synths.'
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Craftsmanship & AI Engineering Summit',
      venue: 'Metro Innovation Center, Seattle, USA',
      category: 'conference',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 8, 9),
      ticketPriceCents: toCents(199),
      seatsAvailable: 14,
      description:
        'Full-day practitioner conference on Test-Driven Development, distributed systems reliability, and responsible AI workflows.'
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Premier League Championship Finals',
      venue: 'Apex National Stadium, Chicago, USA',
      category: 'sports',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 11, 17),
      ticketPriceCents: toCents(125),
      seatsAvailable: 0,
      description:
        'Season-deciding championship clash under the floodlights with courtside hospitality zones.'
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Glass Clockmaker — Broadway Revival',
      venue: 'Royal Lyric Playhouse, New York, USA',
      category: 'theatre',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 15, 19),
      ticketPriceCents: toCents(94),
      seatsAvailable: 68,
      description:
        'Critically acclaimed dramatic stage revival accompanied by a live chamber ensemble.'
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Velvet Jazz & Rooftop Sessions',
      venue: 'Skyline Conservatory, San Francisco, USA',
      category: 'concert',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 18, 21),
      ticketPriceCents: toCents(45),
      seatsAvailable: 8,
      description:
        'Intimate candlelit rooftop performance by the Blue Note Quintet with panoramic city views.'
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Frontend Architecture & Design Systems Forum',
      venue: 'Harbor Convention Hall, Boston, USA',
      category: 'conference',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 25, 10),
      ticketPriceCents: toCents(149),
      seatsAvailable: 210,
      description:
        'Deep-dive workshops on accessibility-first UI, modern CSS primitives, and high-throughput web applications.'
    },
    {
      eventCode: 'SPRT-2026-07',
      name: 'Twilight City Marathon & Track Invitational',
      venue: 'Olympic Commons Track, Denver, USA',
      category: 'sports',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 32, 16),
      ticketPriceCents: toCents(35),
      seatsAvailable: 320,
      description:
        'Evening championship track and relay showcase featuring international middle-distance finalists.'
    },
    {
      eventCode: 'THTR-2026-08',
      name: 'Symphony of Shadows: Modern Ballet',
      venue: 'Grand Opera Pavilion, Los Angeles, USA',
      category: 'theatre',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, 40, 20),
      ticketPriceCents: toCents(110),
      seatsAvailable: 95,
      description:
        'Contemporary choreography fusion set to an original orchestral score.'
    },
    {
      eventCode: 'PAST-2026-00',
      name: 'Autumn Acoustic Showcase (Past Event)',
      venue: 'Foundry Stage, Austin, USA',
      category: 'concert',
      region: 'outside_india' as const,
      dateTime: addDays(referenceNow, -5, 19),
      ticketPriceCents: toCents(30),
      seatsAvailable: 25,
      description:
        'Historical event stored for archival verification — excluded from upcoming feeds and bookings.'
    }
  ];
}

async function ensureDemoUsers(appCtx: AppInstance): Promise<{ demoUser: PublicUser }> {
  const { userRepository, passwordHasher } = appCtx;

  if (!userRepository.findByEmail('admin@eventhub.local')) {
    userRepository.create({
      name: 'Maya Patel (Admin)',
      email: 'admin@eventhub.local',
      passwordHash: await passwordHasher.hash('Admin@123'),
      role: 'admin'
    });
  }

  let demoUser = userRepository.findByEmail('user@eventhub.local');
  if (!demoUser) {
    demoUser = userRepository.create({
      name: 'Ayush Demo User',
      email: 'user@eventhub.local',
      passwordHash: await passwordHasher.hash('User@123'),
      role: 'user'
    });
  }

  return { demoUser };
}

function hasSeedPack(appCtx: AppInstance, key: string): boolean {
  const row = appCtx.db
    .prepare('SELECT seed_key FROM schema_seeds WHERE seed_key = ? LIMIT 1')
    .get(key) as { seed_key: string } | undefined;
  return Boolean(row);
}

function markSeedPackApplied(appCtx: AppInstance, key: string, appliedAt: string): void {
  appCtx.db
    .prepare('INSERT OR IGNORE INTO schema_seeds (seed_key, applied_at) VALUES (?, ?)')
    .run(key, appliedAt);
}

function seedEventsIfMissing(
  appCtx: AppInstance,
  events: ValidatedCreateEvent[]
): void {
  for (const evt of events) {
    if (!appCtx.eventRepository.findByCode(evt.eventCode)) {
      appCtx.eventRepository.create(evt);
    }
  }
}

/**
 * Applies pending one-time seed packs on server startup. Ensures pre-existing databases
 * receive newly added Indian events without resurrecting events deleted by admins.
 */
export async function ensureSeedPacks(
  appCtx: AppInstance,
  referenceNow = new Date()
): Promise<void> {
  const nowIso = referenceNow.toISOString();

  if (!hasSeedPack(appCtx, 'initial_v1')) {
    if (appCtx.userRepository.countUsers() === 0) {
      const { demoUser } = await ensureDemoUsers(appCtx);
      seedEventsIfMissing(appCtx, buildInternationalEvents(referenceNow));

      const jazzEvent = appCtx.eventRepository.findByCode('CON-2026-05');
      if (jazzEvent && jazzEvent.seatsAvailable >= 2) {
        appCtx.bookingRepository.bookTicketsAtomically({
          userId: demoUser.id,
          eventId: jazzEvent.id,
          tickets: 2,
          nowIso
        });
      }
    }
    markSeedPackApplied(appCtx, 'initial_v1', nowIso);
  }

  if (!hasSeedPack(appCtx, 'india_events_v1')) {
    seedEventsIfMissing(appCtx, buildIndiaEvents(referenceNow));
    markSeedPackApplied(appCtx, 'india_events_v1', nowIso);
  }
}

/**
 * Idempotently seeds demo admin/user accounts, curated Indian & international events,
 * and sample bookings for immediate local exploration.
 */
export async function seedDatabase(appCtx: AppInstance, referenceNow = new Date()): Promise<void> {
  const nowIso = referenceNow.toISOString();
  const { demoUser } = await ensureDemoUsers(appCtx);

  seedEventsIfMissing(appCtx, [
    ...buildIndiaEvents(referenceNow),
    ...buildInternationalEvents(referenceNow)
  ]);

  if (appCtx.bookingRepository.findByUserId(demoUser.id).length === 0) {
    const jazzEvent = appCtx.eventRepository.findByCode('CON-2026-05');
    if (jazzEvent && jazzEvent.seatsAvailable >= 2) {
      appCtx.bookingRepository.bookTicketsAtomically({
        userId: demoUser.id,
        eventId: jazzEvent.id,
        tickets: 2,
        nowIso
      });
    }
  }

  markSeedPackApplied(appCtx, 'initial_v1', nowIso);
  markSeedPackApplied(appCtx, 'india_events_v1', nowIso);
}

const isDirectRun =
  process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) {
  dotenv.config();
  const appCtx = createApp({
    databasePath: process.env.DATABASE_PATH ?? './data/eventhub.db',
    jwtSecret: process.env.JWT_SECRET ?? 'dev-eventhub-secret-change-in-production'
  });

  seedDatabase(appCtx)
    .then(() => {
      console.log('Database seeded successfully with demo accounts and Indian + international events.');
      appCtx.db.close();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      appCtx.db.close();
      process.exit(1);
    });
}
