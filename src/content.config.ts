import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** Front-matter schemas: kept 1:1 compatible with the Hugo theme (see PARITY.md). */

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false), // drafts are excluded from builds, matching Hugo
    author: z.string().optional(), // simple byline fallback
    authors: z.array(z.string()).default([]), // slugs of entries in the authors collection
    guestAuthors: z
      .array(
        z.object({
          name: z.string(),
          title: z.string().optional(),
          photo: z.string().optional(),
          bio: z.string().optional(),
          website: z.string().optional(),
          social: z.array(z.object({ label: z.string(), icon: z.string(), url: z.string() })).default([]),
        })
      )
      .default([]),
    description: z.string().optional(),
    image: z.string().optional(),
    tags: z.array(z.string()).default([]),
    speaker: z
      .object({
        name: z.string(),
        title: z.string().optional(),
        photo: z.string().optional(),
        bio: z.string().optional(),
      })
      .optional(),
  }),
});

/* An optional calendar day. A bare key or an empty string reads as unset, as
   it does on the Hugo side; anything else must be a date. */
const optionalDay = z.preprocess((v) => (v === '' ? undefined : v), z.coerce.date().nullish());

const events = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(), // the event's start day; upcoming vs past is decided by its last day
    // Last day of a multi-day event (inclusive); omit for one-day events.
    // A bare `endDate:` or an empty string left in a template reads as unset.
    endDate: optionalDay,
    draft: z.boolean().default(false), // drafts are excluded from builds, matching Hugo
    description: z.string().optional(),
    image: z.string().optional(),
    tags: z.array(z.string()).default([]),
    time: z.string().optional(),
    venue: z.string().optional(),
    venueWanted: z.boolean().default(false),
    planning: z.boolean().default(false), // "Planning" badge instead of "Confirmed", and no RSVP button
    address: z.string().optional(),
    speaker: z.string().optional(), // one-liner fallback when no speaker profiles are referenced
    speakers: z.array(z.string()).default([]), // slugs of entries in the speakers collection
    venueRef: z.string().optional(), // slug of a venues-collection entry; wins over the flat venue fields
    checkin: z.string().optional(), // e.g. "Bring your registration email (print or phone) and photo ID."
    venueNotes: z.string().optional(), // e.g. "Buzz 204 at the side door."; overrides the venue page's notes
    rsvp: z.string().optional(),
    // Online meeting link: page button + calendar feed; PUBLIC (PARITY.md,
    // "Join links"). Same checks as Hugo's published-join-url.html, run while
    // planning too: one line (a line break would inject lines into the feed),
    // no spaces or invisible characters (a pasted "link (passcode 456)" is
    // not a link), no backslash (browsers read /\host as //host), a full link (a
    // scheme with no dot, so meet.example.com:8443 is not one, or //) or a
    // path on the site, and no javascript:/data:/vbscript:. A bare `joinUrl:`
    // reads as null and, like an empty value, means no link.
    joinUrl: z.string().trim()
      // An empty value (a blank to fill in later) means no link, as in Hugo.
      .refine((url) => url === '' || !/[\r\n]/.test(url), 'joinUrl has a line break; write the link on one line')
      .refine((url) => url === '' || /[\r\n]/.test(url) || !/[\s\u200B-\u200F\u2060\u00AD]/.test(url), 'joinUrl has a space or an invisible character; copy just the link')
      .refine((url) => url === '' || !/\\/.test(url), 'joinUrl has a backslash; copy the link exactly as your meeting app gives it')
      .refine((url) => url === '' || !/^(javascript|data|vbscript):/i.test(url), 'joinUrl uses a scheme that is not allowed for a link')
      .refine((url) => url === '' || /^[a-z][a-z0-9+-]*:/i.test(url) || url.startsWith('/'), 'joinUrl is not a full link; copy the whole link from your meeting app, starting with https://')
      .nullish(),
    meetupUrl: z.string().optional(), // metadata convention; the theme renders no external links on event rows
    cancelled: z.boolean().default(false), // EventCancelled JSON-LD + visible badge
    online: z.boolean().default(false), // OnlineEventAttendanceMode + VirtualLocation
    price: z.union([z.number(), z.string()]).optional(), // machine price for Offer
    currency: z.string().optional(), // ISO currency for price
    cost: z.string().optional(), // free-text displayed cost (e.g. "15 CAD")
    // §3 talk archive (all optional). Simple case: event-level recording/slides
    // (single-talk meetups). Multi-talk case: a talks[] array, which wins over
    // the event-level recording/slides when present.
    recording: z.string().optional(),
    slides: z.string().optional(),
    talks: z.array(z.object({
      title: z.string(),
      speaker: z.string().optional(), // speaker-collection slug, same resolution as `speakers`
      date: optionalDay, // the day of a multi-day event this talk is on
      time: z.string().optional(), // free text, e.g. "9:30 AM"
      recording: z.string().optional(),
      slides: z.string().optional(),
    })).optional(),
  }),
});

const organizers = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/organizers' }),
  schema: z.object({
    title: z.string(),
    weight: z.number().default(100),
    role: z.string().optional(),
    photo: z.string().optional(),
    description: z.string().optional(),
    social: z
      .array(z.object({ label: z.string(), icon: z.string(), url: z.string() }))
      .default([]),
  }),
});

/** Author profiles: referenced from blog posts via `authors: [slug]`. */
const authors = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/authors' }),
  schema: z.object({
    title: z.string(), // the author's name
    role: z.string().optional(),
    photo: z.string().optional(),
    bio: z.string().optional(),
    website: z.string().optional(),
    social: z.array(z.object({ label: z.string(), icon: z.string(), url: z.string() })).default([]),
  }),
});

/** Speaker profiles: referenced from events via `speakers: [slug]`. */
const speakers = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/speakers' }),
  schema: z.object({
    title: z.string(), // the speaker's name
    role: z.string().optional(),
    photo: z.string().optional(),
    bio: z.string().optional(),
    website: z.string().optional(),
    social: z.array(z.object({ label: z.string(), icon: z.string(), url: z.string() })).default([]),
  }),
});

/** Venue pages: referenced from events via `venueRef: slug`. */
const venues = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/venues' }),
  schema: z.object({
    title: z.string(), // the venue's name
    address: z.string().optional(),
    photo: z.string().optional(),
    notes: z.string().optional(), // arrival notes inherited by events held here
    accessibility: z.string().optional(),
    wheelchair: z.boolean().default(false), // step-free access badge
    transit: z.string().optional(),
    parking: z.string().optional(),
    access: z.string().optional(), // freeform markdown: washrooms, quiet space, childcare, scent policy
    website: z.string().optional(),
  }),
});

/** Long-form docs (handbook, runbooks), MDX with Callout/Checklist components. */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    eyebrow: z.string().optional(),
    lead: z.string().optional(),
    weight: z.number().default(100), // sidebar order, matching Hugo's weight
  }),
});

/** Simple prose pages (about, code of conduct, get involved). */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    eyebrow: z.string().optional(),
    lead: z.string().optional(),
    // Short label used by a child page's back link (Hugo parity: shortTitle).
    shortTitle: z.string().optional(),
  }),
});

export const collections = { blog, events, organizers, authors, speakers, venues, docs, pages };
