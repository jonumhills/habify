# Habify — Design Audit & Improvement Plan

> Last updated: June 2026  
> Research sources: Mobbin patterns, Gentler Streak (2024 Apple Design Award), Habitify UX case study, Apple HIG, Material Design 3, WCAG 2.1 AA

---

## 1. Current Feature Inventory

### 1.1 Practice Tab (index.tsx)
**What it does:** Nightly 1–10 score across 6 built-in practices (Mindful, Clarity, Gratitude, Patience, Overthinking, Decision Making) + custom practices.

**Current flow:**
1. Open app → Practice tab (default)
2. See header "Evening Check-in" + date
3. Progress bar showing X/N scored today
4. Scroll through practice cards
5. Tap card → ScoreModal (slider 0–10) → Save → modal closes
6. Tap 📅 → CalendarView opens → tap a past date → DayEditSheet → tap practice → ScoreModal on top → Save → back to sheet → tap Done

**Issues identified:**
- "Evening Check-in" label is hardcoded — feels wrong in the morning
- Progress bar is small and easy to miss
- No completion celebration / reward after all practices scored
- Practice cards don't show a color bar or visual indicator of score level
- Score slider (0–10) has no labels at extremes — users don't know what 1 or 10 means
- Custom practice description field is required but adds friction
- No streak count visible on the screen
- Sign-out is hidden behind 👤 — users may not find it

---

### 1.2 Focus Tab (focus.tsx)
**What it does:** Pomodoro timer with preset (15/25/45/60min) and custom durations. Saves completed sessions. Calendar to view/add past sessions.

**Current flow:**
1. Enter tab → see big timer circle
2. Tap "▶ Start" → timer counts down
3. Timer completes → vibrate + notification → session saved → alert
4. Tap 📅 → calendar → tap past date → list of sessions + "Log past session"
5. "Log past session" → modal with minute input → save

**Issues identified:**
- No rest/break timer — Pomodoro requires a break phase (5 min after 25, 15 min after 4 sessions)
- No session counter showing how many rounds done today
- Alert popup ("Session Complete!") blocks the UI — feels abrupt
- Duration buttons (15m / 25m / 45m / 60m / Custom) are small and hard to distinguish which is active
- No motivational copy ("3 sessions today — you're on fire! 🔥")
- Tips card at bottom is static — users stop reading it after day 1

---

### 1.3 Challenges Tab (challenges.tsx)
**What it does:** Create recurring challenges (drink water, stretch, etc.) with 3 schedule types: interval (every N min), set times (specific HH:MM slots), or daily. Track each slot as complete/incomplete.

**Current flow:**
1. Enter tab → see list of challenges or empty state
2. Tap "+ New" → AddChallengeModal
   - Enter name, pick emoji, pick color
   - Pick schedule type: Interval / Times / Daily
   - Configure schedule
   - Toggle enable
   - Tap Save
3. Challenge cards show: colored left border, name/emoji, progress bar, slot chips
4. Tap a slot chip to toggle complete/incomplete
5. Tap 📅 → calendar → select past date → slot chips show that day's state
6. Tap Edit icon → re-open AddChallengeModal pre-filled

**Issues identified:**
- Slot chips are tiny — hard to tap accurately on mobile
- No visual distinction between "completed" and "not yet due" slots (both look inactive if not tapped)
- Creating a challenge has too many steps — emoji + color + schedule type + schedule config = overwhelming
- "Interval" schedule type is confusing — users must set start/end hour AND interval in minutes
- No quick-complete button on card — you have to find and tap the right slot chip
- Empty state button says "Create my first challenge" — but no template suggestions to inspire the user
- Paused challenges section appears even when there are none (empty section header with no content)

---

### 1.4 Exercise Tab (exercise.tsx)
**What it does:** List of exercises (default + custom) with muscle group tags. Hourly reminder system (configurable). "Mark Done" increments a counter per day per exercise. Calendar for past-day editing.

**Current flow:**
1. Enter tab → see exercise cards
2. Each card shows: name, muscle tags (colored chips), done count badge
3. Tap "Mark Done" → counter increments
4. Tap ⚙️ → ExerciseSettingsModal (enable toggle, interval, start/end hour)
5. Tap 📅 → calendar → past date → mark done for that day
6. Tap "+ Add" → AddExerciseModal → name + muscle selection
7. Tap "Edit" on custom exercise → same modal with delete option

**Issues identified:**
- "Mark Done" increments infinitely with no visual limit or goal — what does 5 sets of push-ups look like vs 20?
- No target/goal per exercise — users don't know when they're done
- Done count badge is small — easily overlooked
- Default exercises can't be hidden or reordered — clutters the list for users who don't do them
- Muscle tag chips on cards are decorative but don't serve navigation/filtering
- No visual progress ring or completion indicator per exercise
- Exercise settings affects ALL exercises — no per-exercise reminder config

---

### 1.5 Medicine Tab (medicine.tsx)
**What it does:** Add medicines with dose, unit, and reminder times. Log taken/not-taken per day. Calendar for past dates.

**Current flow:**
1. Enter tab → summary card (X/N taken today) + list of medicine cards
2. Tap medicine card (or toggle) → toggles taken/not-taken for selected date
3. Tap 📅 → calendar → select past date → toggle medicines for that day
4. Tap "+ Add" → AddMedicineModal (name, dose, unit, reminder times)
5. Tap Edit icon → same modal pre-filled
6. Long-press or Edit → delete option with confirmation alert

**Issues identified:**
- Tap target for toggling taken is the whole card — accidental toggles are possible
- No time-of-day context — if user has morning + evening medicine, the list doesn't separate them
- No "taken late" vs "taken on time" distinction
- Summary bar shows X/N but no encouragement for streaks (e.g. "7 days in a row!")
- Reminder times list in the add modal is compact and hard to add/remove
- No way to mark multiple medicines taken at once ("Mark all taken")

---

### 1.6 Analytics Tab (analytics.tsx)
**What it does:** KPI strip (avg score, streak, sessions, sets), practice heatmap (4–10wk), practice trend line chart, topic averages grid, focus bar chart, exercise bar chart + rankings, medicine adherence bars.

**Current flow:**
1. Enter tab → scroll through sections top to bottom
2. KPI strip → heatmap (toggle 4wk/10wk) → practice line chart → topic grid → focus bars → exercise bars + ranking → medicine adherence

**Issues identified:**
- All sections are collapsed into one scrolling page — hard to navigate between categories
- KPI numbers are small and low contrast relative to their labels
- Heatmap has no weekday labels (M T W T F S S) — hard to interpret
- Topic average grid uses small numbers — not emotionally impactful
- No weekly/monthly summary narrative ("This week you focused 3h 20m — your best week yet!")
- Charts have no zero-state illustration — just show "no data" text in a flat box
- No date range filter — always shows last 7 days (except heatmap)
- Medicine adherence section at the bottom gets no views in normal scroll

---

### 1.7 Sign-In (sign-in.tsx)
**What it does:** Email magic link auth. Two steps: enter email → check email → tap link → app opens.

**Current flow:**
1. App opens → loading → sign-in screen
2. Enter email → "Send link →"
3. Step 2 card: "Check your email", instruction text, Resend button
4. User taps link in email → app deep-links open → navigates to tabs

**Issues identified:**
- Step 2 has nothing to do while waiting — no spinner or animation
- "Resend link" is a primary button but should be secondary (most users won't need it)
- No "first time here?" framing — new users don't know what Habify is before signing in
- The sign-in screen appears every cold start until session is restored — can flash briefly

---

## 2. Typography System (Current vs Proposed)

### Current (inconsistent)
Various hardcoded `fontSize` values scattered across screens with no token system:
- Titles: 28px weight 800
- Section titles: 13px uppercase letter-spaced
- Body: 14–15px
- Stats: 22–26px bold
- Labels: 11–12px

### Proposed Type Scale
Based on **4px grid** with **Major Third (1.25×) ratio**:

| Token | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `display` | 40px | 900 | 1.1 | Hero numbers (streak count, big KPIs) |
| `h1` | 32px | 800 | 1.15 | Screen titles |
| `h2` | 24px | 700 | 1.2 | Section headers, card titles |
| `h3` | 20px | 700 | 1.25 | Modal titles, subsection headers |
| `body1` | 16px | 400 | 1.5 | Primary body text, card descriptions |
| `body2` | 14px | 400 | 1.45 | Secondary descriptions, subtitles |
| `label` | 12px | 600 | 1.3 | Uppercase labels, tags, chips |
| `caption` | 11px | 500 | 1.3 | Timestamps, metadata, hints |

**Rules:**
- Minimum body text: **16px** (WCAG AA)
- Uppercase labels max 2 words, always `letterSpacing: 1`
- Never more than 3 font sizes on one screen
- Stat/KPI numbers: `display` or `h1` size, always colored with tab accent

---

## 3. Color System (Current vs Proposed)

### Current Palette
```
background:       #0C0C17   ← very dark navy
surface:          #171727   ← slightly lighter
surfaceElevated:  #1F1F35   ← modals, inputs
border:           #2A2A45
primary:          #7B68EE   ← purple (Practice tab)
```

### Issues
- `background` (#0C0C17) is near-black — OLED-friendly but can feel cold
- `border` (#2A2A45) has < 3:1 contrast vs `surface` — borders are nearly invisible
- `textMuted` (#8888AA) on `surface` (#171727) = 4.2:1 — passes AA barely
- `textDisabled` (#44445A) on `surface` = 2.1:1 — **fails WCAG AA**
- Elevation is only 2 levels (surface → surfaceElevated) — needs a third for overlays

### Proposed Additions
```
surface2:         #1C1C2E   ← between surface and surfaceElevated (card backgrounds)
borderSubtle:     #232338   ← very subtle separator
borderStrong:     #3A3A58   ← visible card borders
textDisabled:     #5A5A7A   ← fix: raise to 3:1 contrast
```

### Accent Color Usage Rules
Each tab has its accent color. Use it for:
- Active state borders
- Filled primary buttons
- KPI numbers
- Progress fills
- Active icon in tab bar

Never use full accent on large background fills — use `accent + '15'` (9% opacity) for tinted backgrounds.

---

## 4. Component Patterns to Standardise

### Cards
```
backgroundColor: Colors.surface2    ← not surface (too dark)
borderRadius: 20
padding: 16 (inner) / 20 (section cards)
borderWidth: 1
borderColor: Colors.borderSubtle
marginBottom: 12
```

### Primary Button
```
height: 56
borderRadius: 16
fontSize: 16, fontWeight: '700'
backgroundColor: accent color (solid)
```

### Secondary Button / Ghost
```
height: 48
borderRadius: 14
borderWidth: 1.5, borderColor: accent
backgroundColor: accent + '15'
```

### Input Fields
```
backgroundColor: Colors.surfaceElevated
borderRadius: 14
padding: 16
fontSize: 16   ← never smaller
borderWidth: 1, borderColor: Colors.borderSubtle
```

### Tab Bar
- Height: 64px + safe area
- Active icon: accent color, slightly larger (28px)
- Inactive icon: Colors.textDisabled
- No labels visible by default (icons only — cleaner)
- Active tab: small colored dot below icon

### Section Headers
```
fontSize: 11, fontWeight: '700'
textTransform: 'uppercase'
letterSpacing: 1.2
color: Colors.textMuted
marginBottom: 12
```

---

## 5. Per-Screen Improvement Priorities

### Practice (Priority: High)
- [ ] Rename "Evening Check-in" → dynamic: "Morning Check-in" / "Afternoon Check-in" / "Evening Check-in" based on time
- [ ] After all practices scored → show a celebration card ("All done! 🎉 Keep the streak going")
- [ ] Streak count shown in header ("🔥 5 day streak")
- [ ] Practice card: add a thin colored left bar whose height reflects the score (0% = empty, 100% = full height) — instant visual scan of session quality
- [ ] **Replace score slider with tappable 1–10 number row** — NN/Group research shows sliders are imprecise on touch screens; a row of 10 large tappable numbers is faster and more accurate
- [ ] Score input: show yesterday's score as a reference above the number row
- [ ] Score input: add emoji anchor labels (1 = 😔 Rough, 5 = 😐 Okay, 10 = 🌟 Exceptional)
- [ ] Remove mandatory description from custom practices — make it optional

### Focus (Priority: High)
- [ ] Add a 5-min break timer that auto-starts after session completes — replace the Alert popup
- [ ] Session counter rings in header: ●●●○ showing progress toward a 4-session block
- [ ] Replace static tips card with rotating "Did you know?" fact that changes daily
- [ ] Duration selector: make it a horizontal scrollable pill row with larger tap targets (min 44×44)
- [ ] End-of-session: inline celebration in the screen, not an Alert (show total sessions + total focus time for today)

### Challenges (Priority: High)
- [ ] Slot chips → full-width rows with large tap targets: emoji + time label + checkmark toggle
- [ ] Challenge card: show time-of-day context ("Next: 2:00 PM" or "All done for today ✓")
- [ ] "Next slot" highlighted differently from past/future slots
- [ ] Simplify creation: Step 1 = name + emoji. Step 2 = schedule (on separate screen/step). Step 3 = preview
- [ ] Add 5 quick-start templates: "Drink water", "Stretch", "Breathe", "Check posture", "Journal"
- [ ] Remove "Paused" section header if no paused challenges exist

### Exercise (Priority: Medium)
- [ ] Add target sets per exercise (e.g. "Goal: 3 sets") — progress ring fills as user marks done
- [ ] Progress ring replaces the counter badge — more visual
- [ ] Allow hiding/reordering default exercises (long-press to reorder, swipe to hide)
- [ ] Filter exercises by muscle group (row of muscle chips at top)
- [ ] "Mark all as 1 set done" batch action at top for quick morning routines

### Medicine (Priority: Medium)
- [ ] Separate medicines by time-of-day: "Morning", "Afternoon", "Evening", "Night" sections
- [ ] "Mark all taken" button in the header for one-tap full compliance
- [ ] Streak badge per medicine ("💊 Lisinopril — 14 day streak")
- [ ] Taken state: show checkmark + green background — currently the toggle is unclear
- [ ] Reminder times: pill UI (time + ✕ to remove) instead of a list view

### Analytics (Priority: Medium)
- [ ] Tab the analytics screen: "Practice", "Focus", "Exercise", "Medicine" — each a sub-tab
- [ ] Weekly narrative card at the top: auto-generated one-liner summary
- [ ] Heatmap: add Mon–Sun labels on top row
- [ ] KPI cards: larger numbers (`display` size), smaller label below
- [ ] Practice topic grid: add sparkline (mini 7-day trend) inside each topic card
- [ ] Date range filter: "7 days / 30 days / 90 days" toggle above charts
- [ ] Zero states: illustration + actionable CTA ("Start your first session →")

### Sign-In (Priority: Low)
- [ ] Add 3-slide onboarding carousel before sign-in for first-time users (stored in AsyncStorage `hasSeenOnboarding`)
- [ ] Show a pulsing animation on step 2 while waiting for the link to be tapped
- [ ] Make "Resend link" a text link (not a button) — it's rarely needed

---

## 6. Navigation

### Current: 6 Tabs
`Practice | Focus | Challenges | Exercise | Medicine | Analytics`

### Issue
6 tabs is the iOS/Android maximum and feels crowded. Cognitive load is high on first use.

### Proposed: 5 Tabs with grouping
```
Today | Focus | Habits | Body | Analytics
```
- **Today**: Combined view of Practice scores + Challenges due today + Medicine status + Exercise summary — a "daily dashboard"
- **Focus**: Pomodoro timer (unchanged)
- **Habits**: Challenges tab (renamed — more intuitive)
- **Body**: Exercise + Medicine combined (both are body-care activities)
- **Analytics**: All analytics (tabbed internally per feature)

> ⚠️ This is a significant restructure. Implement after all other improvements.

---

## 7. Micro-interactions & Feedback

| Action | Current | Proposed |
|---|---|---|
| Complete a session | Alert popup | Inline animated card, auto-dismisses in 3s |
| Mark medicine taken | Tap whole card | Dedicated checkmark button, green flash animation |
| Score a practice | Modal closes | Modal closes, card animates score in |
| Mark done (exercise) | Counter +1 | Progress ring fills, haptic tick |
| Toggle challenge slot | Chip turns colored | Chip pulses + checkmark appears |
| All practices scored | Nothing | Confetti or subtle particle burst |

---

## 8. Empty States

Every empty state should have:
1. A large emoji or illustration (56px+)
2. A specific, friendly title (not just "No X yet")
3. One sentence explaining the value, not the action
4. A single clear CTA button

| Screen | Current empty state | Proposed |
|---|---|---|
| Practice | Shows cards even with no scores | No change needed |
| Focus | Just shows the timer | No change needed |
| Challenges | "Start a challenge" + description | Add template suggestions below CTA |
| Exercise | Shows default exercises | No change needed |
| Medicine | "No medicines yet" + add button | Add subtitle: "Set reminders so you never miss a dose" |
| Analytics | "No data" text in grey box | Illustration + "Track your first day to see trends" |

---

## 9. Implementation Order (Recommended)

### Phase 1 — Quick wins (1–2 days)
- [ ] Fix `textDisabled` contrast
- [ ] Add type scale constants file
- [ ] Dynamic greeting in Practice header
- [ ] Streak count in Practice header
- [ ] Practice card score bar indicator
- [ ] Score modal: add 1/10 labels
- [ ] Challenge slot chips → full-width rows
- [ ] Remove empty "Paused" section header
- [ ] Focus: replace Alert with inline completion card
- [ ] Medicine: add clear checkmark button distinct from card tap

### Phase 2 — Feature improvements (2–3 days)
- [ ] Focus: break timer after session
- [ ] Focus: session progress rings (●●●○)
- [ ] Exercise: target sets + progress ring
- [ ] Challenges: quick-start templates
- [ ] Medicine: time-of-day sections
- [ ] Analytics: sub-tabs per feature
- [ ] Analytics: heatmap weekday labels
- [ ] Analytics: date range filter

### Phase 3 — Big changes (1 week)
- [ ] Onboarding (3 slides for first-time users)
- [ ] Navigation restructure to 5 tabs with "Today" dashboard
- [ ] Practice card redesign with color score bar
- [ ] Challenge creation: multi-step flow with templates

---

## 10. Design References

- [Gentler Streak — Apple Design Award 2024](https://developer.apple.com/news/?id=3m0ht22s) — humanity-first design, contextual data
- [Habitify UX Case Study](https://medium.com/design-bootcamp/build-better-habits-with-habitify-a-ui-ux-case-study-e2ed563f97a4) — frequency grouping, progressive disclosure
- [Mobile App Design Best Practices 2025](https://getnerdify.com/blog/mobile-app-design-best-practices/) — tap targets, type scale, contrast
- [Apple HIG — Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Material Design 3 — Color](https://m3.material.io/styles/color/overview)
- [WCAG 2.1 — Contrast](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
