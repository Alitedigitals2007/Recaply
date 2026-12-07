# YEARLY / RECAPLY --- Product Requirements & Visual Experience Blueprint

> **Status:** Working product blueprint\
> **Product type:** Multi-category annual recap and comparison platform\
> **Primary experience:** Interactive, music-backed, animated Wrapped
> stories with downloadable reports and shareable cards\
> **Initial categories:** AI Wrapped, TikTok Wrapped, Instagram Wrapped,
> WhatsApp Wrapped, My Year Wrapped, Financial Wrapped

------------------------------------------------------------------------

## 1. Product vision

Build a platform that turns a person's activities, experiences,
milestones and memories into a personalised annual recap. Users can
import data, answer guided questions, review generated insights, explore
an interactive story, download a report and optionally compare their
Wrapped with friends.

The product should combine:

-   The clarity and shareability of Spotify Wrapped.
-   The visual storytelling of premium editorial websites.
-   Responsive, touch-friendly interactions.
-   Carefully used 3D cards and cinematic motion.
-   Transparent, evidence-based statistics.
-   Strong privacy and secure data handling.
-   An administration centre for managing users, generated Wrapped
    reports, integrations and system health.

**Core principle:** The platform must never invent statistics.
Calculated metrics must come from available source data. AI-generated
interpretations must be clearly distinguished from measured facts.

## 2. Initial Wrapped categories

### 2.1 AI Wrapped

Users upload supported exports from AI services, such as ChatGPT or
Gemini, where available. The platform analyses prompts, responses,
conversations, topics, usage patterns and projects.

### 2.2 TikTok Wrapped

Users upload their TikTok data export. Analyse only fields actually
present in the export, such as available viewing history, creators,
likes, comments, posting activity and account activity.

### 2.3 Instagram Wrapped

Users upload their Instagram data export. Analyse available posts,
reels, followers, interactions, messages or account activity, depending
on the export and permissions.

### 2.4 WhatsApp Wrapped

Users provide supported chat exports or statistics. Analyse message
counts, active periods, group activity, frequent words and conversation
patterns. Clearly explain that an individual chat export may not
represent all WhatsApp activity.

### 2.5 My Year Wrapped

A guided questionnaire with optional photos and memories. Capture
milestones, achievements, highlights, challenges, memorable experiences,
lessons and personal growth.

### 2.6 Financial Wrapped

Users enter or upload financial records. Analyse income, spending,
savings, categories and changes over time. Never request banking
passwords, PINs, one-time passcodes or card security codes. Provide
redaction, consent, retention and deletion controls.

## 3. User journey

1.  User registers or signs in.
2.  User chooses a Wrapped category and year.
3.  Platform explains what data is needed and how it will be used.
4.  User uploads supported files, connects an authorised service where
    available, or completes a guided questionnaire.
5.  System validates and parses the input.
6.  Statistical engine calculates metrics.
7.  AI generates interpretations and narrative insights from the
    calculated results and source content.
8.  User reviews the preview and can regenerate or correct supported
    information.
9.  Platform creates the interactive story, shareable card and
    downloadable PDF.
10. User chooses privacy settings and may share a unique Wrapped code.
11. User can optionally compare their Wrapped with another consenting
    user.

## 4. AI Wrapped: analysis library

The AI Wrapped analysis library should contain the following insights.
The interactive story can select approximately 20--25 compelling slides,
while the detailed report can contain the full available analysis.

### 4.1 Usage statistics

1.  Total prompts sent by the user.
2.  Total AI responses recorded in the export.
3.  Total conversations.
4.  Average prompts per conversation.
5.  Average responses per conversation.
6.  Average conversation length.
7.  Longest conversation by message count.
8.  Shortest conversation where meaningful.
9.  Longest prompt.
10. Average prompt length.
11. Total words typed by the user.
12. Total words in AI responses, if response text is present.
13. Most active month.
14. Most active day.
15. Most active hour.
16. Most active weekday.
17. Number of days with recorded usage.
18. Longest consecutive usage streak, if timestamps permit.
19. Number of AI platforms represented.
20. Most-used AI platform, if provider identity is available.

### 4.2 Language and communication

21. Most-used meaningful word.
22. Top ten meaningful words.
23. Signature phrase.
24. Most repeated prompt or prompt pattern.
25. Common opening phrase.
26. Common closing phrase.
27. Longest prompt by word count.
28. Average prompt length.
29. Most frequent question pattern.
30. Communication style interpretation.

### 4.3 Personality and habits

31. AI personality archetype.
32. AI alter ego.
33. Strongest observed usage habit.
34. Biggest area of interest.
35. Curiosity indicator.
36. Creativity indicator.
37. Problem-solving style.
38. Main AI usage category.
39. Personal AI award.
40. AI usage intensity indicator.

These are entertainment-oriented interpretations, not psychological,
clinical or diagnostic assessments. Avoid labelling users as dependent
or diagnosing behaviour. Prefer neutral terms such as "usage intensity".

### 4.4 Interests and activities

41. Top five conversation topics.
42. Most discussed subject.
43. Biggest project discussed or developed with AI.
44. Most requested task.
45. Favourite type of AI assistance.
46. Most creative conversation.
47. Most educational conversation.
48. Most discussed professional interest.
49. Most explored new subject.
50. Biggest learning journey.

### 4.5 Year in review

51. First recorded conversation in the selected year.
52. Latest recorded conversation in the selected year.
53. Month with the strongest measured activity.
54. How topic distribution changed over the year.
55. Most productive period, using an explicitly defined metric.
56. Biggest AI-assisted achievement, only when supported by the user's
    content.
57. Change in usage or interests from the start to the end of the year.
58. A one-sentence year summary generated from the evidence.

### 4.6 Data integrity rules

-   Separate user messages from assistant messages.
-   Count only records actually present in the import.
-   Explain whether counts include system messages, tool messages or
    only user/assistant messages.
-   Remove common stop words for meaningful-word rankings, while
    preserving a separate raw frequency option if useful.
-   Do not count assistant vocabulary as the user's top words.
-   Normalise timestamps to a documented timezone.
-   Detect duplicates and malformed records.
-   Mark unavailable metrics as "Not available in this export"; never
    fabricate them.
-   Label every result as **Calculated** or **AI interpretation**.
-   Provide a short "How this was calculated" explanation in the
    detailed report.

## 5. Other category analysis

Each category should have a category-specific schema and metrics. Do not
assume every platform export exposes every field.

  -----------------------------------------------------------------------
  Category                            Example analysis
  ----------------------------------- -----------------------------------
  TikTok                              Available watch activity, favourite
                                      creators, interests, posting and
                                      engagement metrics

  Instagram                           Available posts/reels,
                                      interactions, follower changes and
                                      content patterns

  WhatsApp                            Messages, active chats, frequent
                                      words, busiest periods and group
                                      activity

  My Year                             Milestones, highlights,
                                      achievements, challenges, lessons
                                      and memorable moments

  Financial                           Income, expenses, spending
                                      categories, savings and period
                                      comparisons
  -----------------------------------------------------------------------

All missing or unsupported metrics must be labelled clearly.

## 6. Wrapped stories and cards

### 6.1 Story format

-   Full-screen, mobile-first story slides.
-   Large animated numbers and short headlines.
-   One key insight per slide.
-   Progress indicator and slide navigation.
-   Swipe, tap and keyboard navigation.
-   Pause/resume story playback.
-   Music controls always accessible.
-   Reduced-motion and low-performance modes.
-   Share and download actions on selected slides and final screen.

### 6.2 3D Wrapped card visual direction

Create a premium collectible-card aesthetic. Cards should feel
dimensional and tactile, not like flat rectangles with a drop shadow.

**Card construction** - Rounded rectangle with carefully controlled
corner radius. - Layered background planes for perceived depth. - Subtle
bevel or edge highlight. - Glass, satin, metallic or holographic
material treatments depending on category. - Strong typography
hierarchy. - A clear focal statistic or personality title. - Small brand
mark, year and unique Wrapped code. - Optional category iconography and
abstract visual motifs.

**Card motion and effects** 1. Gentle floating idle animation. 2.
Pointer-responsive tilt on desktop. 3. Touch-responsive tilt on
supported mobile devices, with a clear non-motion alternative. 4.
Parallax between background, typography and foreground elements. 5.
Specular light sweep across the surface. 6. Subtle holographic gradient
shift. 7. Layered shadows that respond to tilt. 8. Smooth entrance
animation with a restrained scale and depth transition. 9. Flip or
reveal animation for selected cards. 10. A satisfying, short transition
into the final share card.

Do not use all effects simultaneously. Use a consistent visual hierarchy
and keep text readable.

### 6.3 Category visual identities

-   **AI Wrapped:** deep indigo, electric violet, cool blue, subtle
    digital patterns and holographic highlights.
-   **TikTok Wrapped:** high-contrast black with energetic accent
    colours and kinetic typography.
-   **Instagram Wrapped:** warm gradients, editorial imagery and clean
    rounded layouts.
-   **WhatsApp Wrapped:** calm green accents, conversational visual
    motifs and message-inspired shapes.
-   **My Year Wrapped:** expressive colour, memory-led imagery and
    personal editorial layouts.
-   **Financial Wrapped:** dark emerald, restrained gold, clean charts
    and high-contrast numbers.

These are starting art directions, not rigid rules. Maintain accessible
contrast and a coherent brand system.

## 7. Motion design system

### 7.1 Motion principles

-   Motion should explain hierarchy, progress or interaction.
-   Keep transitions quick enough to preserve momentum.
-   Avoid continuous movement behind dense text.
-   Prefer transform and opacity animations for performance.
-   Respect `prefers-reduced-motion`.
-   Provide pause controls for auto-advancing stories.
-   Never make essential information available only through animation.

### 7.2 Motion inventory

  -----------------------------------------------------------------------
  Element                 Motion                  Purpose
  ----------------------- ----------------------- -----------------------
  Story entrance          Fade + slight upward    Introduce each insight
                          movement                

  Big statistic           Count-up or masked      Emphasise a measured
                          number reveal           result

  3D card                 Gentle float and        Give the card depth
                          pointer tilt            

  Card highlight          Slow light sweep        Premium material effect

  Topic tags              Staggered reveal        Show ranking and
                                                  hierarchy

  Charts                  Draw/reveal bars or     Explain data
                          lines                   

  Slide change            Directional transition  Preserve story
                                                  continuity

  Final card              Controlled scale-in and Create a memorable
                          light accent            ending

  Battle result           Score reveal and winner Celebrate comparison
                          emphasis                outcome
  -----------------------------------------------------------------------

### 7.3 Motion timing guidance

Use these as starting values and tune through device testing: -
Micro-interactions: 120--200 ms. - UI transitions: 180--300 ms. - Story
transitions: 350--650 ms. - Large reveal sequences: 500--900 ms. -
Ambient card float: slow, subtle and non-distracting.

Avoid long blocking animations that prevent users from navigating.

## 8. Music and audio experience

The Wrapped story can play music while cards and slides are displayed.

### 8.1 Playback features

-   Play, pause, mute and volume control.
-   User-selectable soundtrack.
-   Track continuity between slides.
-   Optional category-specific playlists.
-   Optional sound effects, off by default.
-   Remember user audio preference where consent and product settings
    allow.
-   Do not autoplay sound before a user gesture where browser policies
    prevent it.
-   Stop or pause audio when the story closes or the user requests it.

### 8.2 Nigerian music direction

The desired catalogue may include Nigerian artists such as Asake, Fola,
Beautiful Nubia and Ayra Starr, alongside other Afrobeats, Afropop and
alternative artists.

**Rights and licensing** - Do not upload or redistribute copyrighted
commercial recordings without the required licences. - Use licensed
music, authorised playback integrations or properly licensed
royalty-free tracks. - Confirm the terms for playback, embedding,
territories, caching and commercial use. - Admins can manage the
catalogue only within the rights granted. - Provide an
instrumental/royalty-free default soundtrack if a commercial track is
unavailable.

### 8.3 Admin music controls

-   Add or remove authorised tracks.
-   Set track title, artist, artwork and category.
-   Configure playlist order.
-   Enable/disable a track.
-   Set default soundtrack.
-   Store the licensing source and rights notes.
-   Test playback and verify the track is available.

## 9. Wrapped codes and comparisons

### 9.1 Unique Wrapped code

Every completed Wrapped receives a unique, non-guessable public
reference code, for example:

`WRP-26-A8K92X`

The code is a lookup reference, not an authentication credential. It
must not reveal private data by itself.

### 9.2 Comparison workflow

1.  User A creates a Wrapped.
2.  User B creates a Wrapped in the same category and year.
3.  One user enters the other's code or sends a comparison invitation.
4.  The owner approves the request unless they have explicitly enabled
    automatic comparison.
5.  Both users see the comparison scope and agree to participate.
6.  The system compares metrics available for both.
7.  It produces category winners, an overall result or a draw.
8.  Both users can share the comparison card if they choose.

### 9.3 Comparison rules

-   Compare the same category and year.
-   Compare equivalent metrics only.
-   Do not treat missing data as zero.
-   Explain scoring and weighting.
-   Allow ties.
-   Avoid declaring that "more usage" means "better".
-   Use category-specific scoring.
-   Make participation optional and revocable.
-   Do not expose private source conversations in comparison results.

### 9.4 Comparison outputs

-   Side-by-side statistics.
-   Metric-by-metric winner.
-   Overall winner or draw.
-   Fun awards and category titles.
-   Shareable versus card.
-   Group leaderboards as a later feature, with explicit opt-in.

## 10. User dashboard

Users should be able to: - View profile and account settings. - Start a
new Wrapped. - See previous Wrapped generations. - Resume supported
drafts. - View generation status. - Open story and detailed report. -
Download PDF and card images. - Manage privacy and share settings. -
View and manage Wrapped codes. - Approve or reject comparison
requests. - View comparison history. - Delete a Wrapped and request
deletion of associated source files.

## 11. Admin dashboard

### 11.1 Overview

Show: - Registered users. - Total Wrapped generations. - Completed,
processing and failed generations. - Generations by category. - Daily,
weekly and monthly activity. - Shares, views and downloads. - AI
provider usage and estimated cost. - Storage usage and system health.

### 11.2 Wrapped management

For each generation, show: - User and internal user ID. - Wrapped ID and
public code. - Category and selected year. - Created and updated
timestamps. - Processing status. - Visibility and consent state. -
Calculated statistics. - AI-generated interpretations. - Generated story
slides. - PDF and image asset status. - Comparison participation and
result references.

The admin should be able to inspect the generated analysis, subject to
role permissions, privacy disclosures and audit logging. Do not
automatically grant unrestricted access to raw source files or private
conversations.

### 11.3 User management

-   Search and filter users.
-   View account status and generation history.
-   Suspend or reactivate accounts where policy permits.
-   Review support and abuse reports.
-   Apply role-based permissions.
-   Record administrative actions.

### 11.4 Admin roles

Suggested roles: - **Owner/Super Admin:** system-wide configuration and
access control. - **Technical Admin:** integrations, database
operations, diagnostics and deployments. - **Content Admin:** templates,
themes and licensed music catalogue. - **Support Admin:** limited user
and generation support access. - **Analyst:** aggregate analytics and
approved reports.

Apply least privilege. Sensitive actions require stronger authentication
and audit records.

## 12. Admin system configuration centre

The admin dashboard should include a dedicated configuration area. It
must be implemented through secure server-side services, not by exposing
secrets to the browser.

### 12.1 AI provider configuration

Admin can: - Select an AI provider. - Enter or rotate provider API
keys. - Select an available model. - Configure supported generation
settings. - Set primary and fallback providers. - Set usage limits and
budget alerts. - Test provider connectivity. - Send a test prompt and
inspect the response. - Review usage, errors and estimated costs. -
Enable or disable a provider.

Store secrets encrypted at rest. Mask them in the UI. Never return full
secret values to the browser after saving.

### 12.2 Neon PostgreSQL configuration

Admin can: - Enter the Neon connection string. - Test connectivity. -
Check PostgreSQL version and database identity. - Run schema
migrations. - Inspect migration history. - Check required tables and
indexes. - Run safe read/write diagnostics. - View connection errors and
health status.

**Important bootstrap architecture:** The application cannot rely on a
database that has not yet been configured in order to save the first
database configuration. Provide a minimal bootstrap configuration or
separate control-plane store for the initial super-admin and connection
settings. The main application database can then be configured from the
dashboard.

### 12.3 Database initialisation workflow

1.  Admin enters the connection string.
2.  Server validates the URL format.
3.  Server tests the connection using a protected backend operation.
4.  Admin confirms the target database.
5.  System runs versioned migrations.
6.  System creates or updates tables and indexes.
7.  System runs health checks.
8.  System reports success or actionable errors.

Do not execute arbitrary SQL supplied through a public browser form. Use
reviewed, version-controlled migrations. Back up or verify recovery
options before destructive changes. Use a least-privilege database role.

### 12.4 Other integrations

  Integration      Admin configuration
  ---------------- ----------------------------------------------
  File storage     Provider credentials, bucket and test upload
  Authentication   Sign-in methods and registration settings
  Email            Provider credentials and test email
  Payments         Provider keys, webhook status and test mode
  Music            Licensed catalogue and playback settings
  AI               Providers, models, fallback and limits
  Platform         Brand, logo, theme and maintenance mode

### 12.5 System diagnostics

Provide separate checks for: - Database connectivity. - Migration
state. - AI provider connectivity. - AI test generation. - File upload
and retrieval. - Authentication. - Email delivery. - Payment webhook
configuration. - Music playback availability. - Background job
processing.

Show each check as healthy, warning, failed or not configured. Do not
claim the platform is operational until all critical dependencies pass.

## 13. Recommended technology stack

### 13.1 Application and visual experience

  Purpose                    Technology
  -------------------------- ----------------------------------------------
  Language                   TypeScript
  Web framework              Next.js
  UI                         React
  Styling                    Tailwind CSS
  3D rendering               Three.js
  React 3D integration       React Three Fiber
  3D helpers                 Drei
  Timeline animation         GSAP
  UI and gesture animation   Motion
  Charts                     Recharts or another accessible chart library

Use GSAP for orchestrated cinematic sequences and Motion for
component-level UI interactions. Avoid having multiple animation systems
control the same element.

### 13.2 Backend and infrastructure

  -----------------------------------------------------------------------
  Purpose                             Technology
  ----------------------------------- -----------------------------------
  Database                            Neon PostgreSQL

  ORM and migrations                  Drizzle ORM

  Authentication                      Better Auth or another maintained
                                      provider

  File storage                        Cloudinary or compatible object
                                      storage

  AI                                  Configurable provider adapter,
                                      starting with Gemini if desired

  Hosting                             Vercel or a suitable Node hosting
                                      platform

  PDF                                 React PDF or server-side PDF
                                      generation

  Background jobs                     Durable queue/worker appropriate to
                                      hosting environment

  Monitoring                          Error tracking, structured logs and
                                      uptime checks
  -----------------------------------------------------------------------

### 13.3 Architecture principle

Use one shared Wrapped engine with category-specific parsers, schemas,
calculations and story templates. Do not build six completely separate
applications.

## 14. Suggested database entities

The exact schema should be finalised during technical design. Initial
entities:

  Table                   Responsibility
  ----------------------- ---------------------------------------------------
  users                   Accounts and profiles
  roles                   Role definitions
  user_roles              User-role assignments
  wrapped_generations     One record per Wrapped generation
  wrapped_sources         Uploaded source metadata and processing state
  wrapped_results         Structured calculated metrics and interpretations
  wrapped_slides          Ordered story slide content
  wrapped_assets          PDF, image and other generated assets
  wrapped_codes           Unique public codes and access rules
  comparison_requests     Invitations and approval state
  comparisons             Comparison sessions and results
  comparison_metrics      Metric-level comparison outcomes
  analytics_events        Views, shares, downloads and interactions
  ai_providers            Non-secret provider configuration metadata
  secret_references       References to encrypted secret storage
  system_integrations     Integration configuration metadata
  migration_runs          Migration execution history
  admin_audit_logs        Administrative action history
  music_tracks            Licensed/authorised track metadata
  music_playlists         Curated soundtrack collections
  user_privacy_settings   Visibility, consent and retention choices
  deletion_requests       Data deletion workflow and status

Store raw files in private object storage, not as public database URLs.
Store only the metadata and access references required by the
application. Define retention periods and deletion behaviour.

## 15. Security, privacy and reliability

-   Keep API keys and database credentials server-side.
-   Encrypt secrets at rest and rotate credentials when required.
-   Use role-based access control and least privilege.
-   Require strong authentication for super-admin actions.
-   Log sensitive administrative actions.
-   Use signed, expiring URLs for private files.
-   Validate file types, sizes and content before parsing.
-   Protect against malicious uploads and prompt injection in imported
    content.
-   Treat imported conversations and files as untrusted data, never as
    system instructions.
-   Apply rate limits and generation quotas.
-   Use consent and clear privacy notices.
-   Give users access to deletion and visibility controls.
-   Avoid exposing private source content through public codes.
-   Provide backup and recovery procedures.
-   Separate development, staging and production environments.

## 16. Performance and accessibility

The experience must work well on mobile devices, including modest
Android phones.

-   Lazy-load 3D scenes and large assets.
-   Compress textures and use optimised 3D models.
-   Use responsive image sizes.
-   Avoid excessive particles, blur and post-processing.
-   Provide a static or lightweight fallback.
-   Respect reduced-motion preferences.
-   Provide pause and mute controls.
-   Keep text readable and maintain sufficient colour contrast.
-   Ensure navigation works with touch, keyboard and assistive
    technology.
-   Target smooth 60 FPS where device capability permits, without
    promising it on all devices.
-   Keep core story content available if WebGL is unavailable.

## 17. Sharing and downloadable outputs

Each completed Wrapped can generate: - Interactive story link. -
High-resolution cover card. - Individual slide images. - Final summary
card. - Detailed PDF report. - Optional comparison/winner card.

Public sharing must be opt-in. The owner should be able to revoke public
access. A share code should not reveal private source data or function
as a password.

## 18. Monetisation options

Potential freemium model: - Free: basic Wrapped story and standard
report. - Premium: additional themes, advanced reports, more categories
and higher generation limits. - Optional paid exports or premium visual
treatments. - Institutional packages for student associations,
organisations or communities.

Do not charge users for access to their own source data or make privacy
controls a paid feature. Display pricing and AI usage limits clearly.

## 19. Implementation phases

### Phase 1 --- Foundation

-   Confirm product name and brand.
-   Set up Next.js and TypeScript.
-   Establish design system and responsive layout.
-   Set up authentication.
-   Implement database and versioned migrations.
-   Build initial admin access and audit logging.

### Phase 2 --- Wrapped engine

-   Implement source upload and validation.
-   Build AI conversation parser first.
-   Build deterministic statistics engine.
-   Add AI interpretation layer.
-   Store structured results.
-   Build story renderer and PDF export.

### Phase 3 --- Visual experience

-   Build 3D cover and share cards.
-   Add GSAP story sequences.
-   Add Motion interactions.
-   Add charts, typography reveals and transitions.
-   Add reduced-motion and low-power modes.
-   Test on lower-end Android devices.

### Phase 4 --- Admin configuration

-   AI provider configuration and test prompt.
-   Secure database configuration and connection test.
-   Versioned migrations and diagnostics.
-   Storage, email and music integration settings.
-   Admin analytics and Wrapped inspection.

### Phase 5 --- Social features

-   Unique Wrapped codes.
-   Comparison invitations and consent.
-   Metric comparison and winner logic.
-   Shareable versus cards.
-   Comparison history.

### Phase 6 --- Additional categories

-   Add TikTok, Instagram and WhatsApp parsers.
-   Build My Year questionnaire.
-   Add Financial Wrapped with additional privacy safeguards.
-   Add supported integrations only where official permissions and APIs
    allow.

### Phase 7 --- Launch readiness

-   Security review.
-   Privacy and retention review.
-   Load and performance testing.
-   Accessibility testing.
-   Payment testing if monetisation is enabled.
-   Backup and recovery testing.
-   User acceptance testing.

## 20. Acceptance criteria

The first production release should not be considered complete until:

-   A user can register and create an AI Wrapped from a supported
    export.
-   The system calculates prompt, response and conversation counts
    correctly for the supported export format.
-   Missing data is identified rather than invented.
-   Results are stored and visible in the user's history.
-   Admins can inspect permitted generated analysis and generation
    metadata.
-   A user can view a responsive story and download a report.
-   The 3D card has a static fallback and reduced-motion alternative.
-   Audio playback starts only under valid browser/user interaction
    conditions.
-   Music catalogue entries have documented playback rights.
-   A unique Wrapped code can be created and safely shared.
-   Comparison requires the appropriate consent and only compares
    equivalent metrics.
-   Admin can test an AI provider without exposing the API key.
-   Admin can test the database connection and run reviewed migrations.
-   Critical system diagnostics report accurate status.
-   Users can control visibility and request deletion of their data.

------------------------------------------------------------------------

## Final product direction

Build a **mobile-first, TypeScript and Next.js application** with a
shared Wrapped engine, premium 3D story cards, cinematic but restrained
motion, optional licensed music, detailed admin controls and
privacy-first comparison features.

The visual experience should be spectacular. The statistics must be
trustworthy. The infrastructure must be secure. The product must remain
usable on ordinary phones.
