# Prumo

A browser extension that measures the time spent on chosen websites, lets the user set daily limits on it, and reports where the time went. It is local-only until Phase 2 adds accounts. Pt-BR interface labels appear in parentheses.

## Language

### Sites and grouping

**Monitoring rule** (Site monitorado):
A user-defined pattern that makes the hostnames it covers count toward the user's time. Carries the display name shown to the user.
_Avoid_: Filter, watchlist entry

**Monitored site**:
A hostname covered by at least one enabled Monitoring rule.
_Avoid_: Tracked site

**Unmonitored site** (Não monitorado):
A hostname covered by no enabled Monitoring rule. Under the default mode it is never recorded.
_Avoid_: Ignored site, blocked site

**Observed site** (Site observado):
An Unmonitored site that is recorded only because the user turned on "monitor everything". Never a Monitored site at the same time.
_Avoid_: Discovered site

**Category** (Categoria):
A user-defined group of Monitoring rules. A Limit can target a Category as a whole.
_Avoid_: Tag, folder

### Time

**Counted time**:
Time on a Monitored site while the browser window is focused, the tab is the active one and the system is active. Idle or locked never counts.
_Avoid_: Screen time, usage

**Interval** (Sessão):
One recorded continuous stretch of Counted time on a single hostname. This is what the interface calls a session.
_Avoid_: Visit, record

**Visit** (Visita):
A run of Intervals on the same site where each pause between them is shorter than five minutes.
_Avoid_: Session, page view

**Observed time** (Tempo observado):
Hourly totals per local day for Observed sites. It never has an address, title or individual stretches.
_Avoid_: Observed intervals

**Seven-day average** (Média 7 dias):
The Counted time on one site over the seven Local days before today, divided by seven; days without use count as zero and today is left out.
_Avoid_: Weekly average, daily average

**Local day**:
A calendar day in the user's own time zone; an Interval that crosses midnight belongs to both days.
_Avoid_: UTC day

### Limits

**Limit** (Limite):
A daily allowance of Counted time for one Monitoring rule or one Category, with a mode. Distinct from a Block.
_Avoid_: Quota, cap, timer

**Target**:
The Monitoring rule or Category a Limit applies to.
_Avoid_: Scope

**Soft limit** (Limite flexível):
A Limit that, once exhausted, lets the user continue through an Override.
_Avoid_: Warning limit

**Hard limit** (Limite rígido):
A Limit that, once exhausted, stops the site for the rest of the Local day with no way through.
_Avoid_: Strict limit

**Override** (Liberação do limite):
A soft-limit decision taken for one Local day: either a grant of the Limit's extra minutes or ignoring the Limit until midnight.
_Avoid_: Bypass, exception, temporary release

**Warning threshold** (Aviso antes do limite):
How close to being Exhausted a Limit must be before the product starts warning: the optional number of minutes left stored on the Limit, or 80% of the allowance when the Limit has none. It warns only; it never blocks.
_Avoid_: Soft limit (that is the Limit kind), warning limit

**Exhausted limit**:
A Limit whose Counted time for the Local day has reached its allowance. Enforcement starts here.
_Avoid_: Expired limit

**First-to-exhaust**:
Among several Limits covering one site, the one that will run out soonest. It drives the remaining-time counter and the enforcement.
_Avoid_: Primary limit

**Limit block page** (Página bloqueada):
The page the user lands on when an Exhausted limit is enforced.
_Avoid_: Error page

## Planned, not yet in the product

**Block** (Bloqueio):
A direct prohibition of a site, category or kind of content that has nothing to do with time used, protected by a PIN. Distinct from a Limit.
_Avoid_: Limit, restriction

**Temporary release** (Liberar temporariamente):
A PIN-gated suspension of a Block for a chosen duration. Distinct from an Override, which belongs to Soft limits.
_Avoid_: Override, unblock
