import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildIcs } from '../../lib/ical';
import { absoluteUrl } from '../../lib/url';
import { eventLastDay } from '../../lib/eventdates';
import { publishedJoinUrl, joinLabel, absoluteJoinUrl } from '../../lib/eventld';
import { SITE, STRINGS } from 'popular:config';

/* iCalendar feed: upcoming events plus the last 90 days. Mirrors the Hugo
   events/list.calendar.ics template. */
export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://example.com');
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const events = (await getCollection('events'))
    .filter((e) => !e.data.draft && +eventLastDay(e.data) >= cutoff)
    .sort((a, b) => +a.data.date - +b.data.date);
  const venues = await getCollection('venues');
  const duration = (SITE as Record<string, any>).events?.defaultDurationMinutes ?? 120;
  const dtstamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const body = buildIcs(
    events.map((e) => {
      const joinUrl = publishedJoinUrl(e.data);
      const v = e.data.venueRef ? venues.find((x) => x.id === e.data.venueRef) : undefined;
      return {
        title: e.data.title,
        date: e.data.date,
        endDate: e.data.endDate,
        time: e.data.time,
        description: (e.data.description ?? '').trim(),
        checkin: e.data.checkin,
        cancelled: e.data.cancelled,
        // A join link on the site itself goes absolute, to work from a calendar app.
        joinUrl: joinUrl ? absoluteJoinUrl(joinUrl, origin) : undefined,
        venue: v ? { name: v.data.title, address: v.data.address } : (e.data.venue ? { name: e.data.venue, address: e.data.address } : e.data.address ? { name: e.data.address } : undefined),
        permalink: absoluteUrl(`/events/${e.id}/`, origin),
      };
    }),
    { siteTitle: SITE.title, dtstamp, durationMinutes: duration, joinLabel: joinLabel(STRINGS as Record<string, string>) },
  );
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
