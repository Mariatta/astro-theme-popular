---
# A cancelled event must not publish its joinUrl or RSVP link anywhere: the
# output guard greps all of smoke/dist for both URLs.
title: "Cancelled join fixture"
date: 2099-04-06
online: true
cancelled: true
joinUrl: "https://example.com/meet/withheld-when-cancelled"
rsvp: "https://example.com/rsvp-withheld-when-cancelled"
---
A cancelled smoke fixture whose join link stays unpublished.
