---
# A planning event must not publish its joinUrl anywhere: the output guard
# greps all of smoke/dist for this URL.
title: "Planning join fixture"
date: 2099-03-06
online: true
planning: true
# Its RSVP link must stay out of the JSON-LD too, so the same guard catches it.
rsvp: "https://example.com/rsvp-withheld-while-planning"
joinUrl: "https://example.com/meet/withheld-while-planning"
---
A planning smoke fixture whose join link stays unpublished.
