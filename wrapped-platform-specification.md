# Wrapped Platform: Product Requirements & Technical Specification

**Working title:** Your Year, Decoded  
**Product:** A multi-category personal data Wrapped platform  
**Initial categories:** WhatsApp Wrapped, OPay Wrapped, AI Wrapped  
**Document purpose:** Product, UX, engineering, analytics, privacy and admin-dashboard requirements.

---

## 1. Product vision

Build a platform where users upload an export of their own data, the system analyses it, and the user receives a personalised, visually engaging year-in-review.

The first three experiences are:

1. **WhatsApp Wrapped** — conversations, communication habits, people, memorable moments and messaging personality.
2. **OPay Wrapped** — money received, money spent, transaction patterns, financial habits and financial milestones.
3. **AI Wrapped** — AI usage, interests, projects, learning patterns, achievements and AI personality.

The experiences should feel entertaining without inventing facts or presenting uncertain interpretations as proven truths. Every statistic must be calculated from the uploaded data. AI may explain and narrate verified findings, but it must not fabricate counts, transactions, quotes, relationships or achievements.

### Product principles

- Accurate before entertaining.
- Personal and shareable, but private by default.
- Clear about what data is collected and why.
- Users control sharing and deletion.
- Admins can monitor platform operations without covertly reading private user data.
- Raw exports should not be retained longer than necessary.
- Design the three analysis engines independently, while reusing the same Wrapped presentation system.

---

## 2. User journey

1. User visits the platform.
2. User selects WhatsApp, OPay or AI Wrapped.
3. The platform explains the file format, what will be analysed, what may be stored, and who can see the resulting report.
4. User confirms ownership/authorisation to upload the data and accepts the relevant privacy notice.
5. User uploads an export file.
6. Backend validates file type, size, structure and date coverage.
7. The relevant parser extracts and normalises records.
8. Deterministic analytics calculate statistics.
9. AI receives only the minimum necessary, appropriately redacted information to generate interpretations and narrative.
10. The system creates a Wrapped report and story cards.
11. User previews the Wrapped.
12. User can download the report, share selected cards, or opt into comparisons.
13. User can request deletion of the report and associated uploaded data.

Show progress states such as **Uploading**, **Validating**, **Analysing**, **Creating your stories**, and **Ready**. Provide clear errors for unsupported, incomplete, corrupted or password-protected files.

---

# 3. WhatsApp Wrapped

## 3.1 Data source and accepted files

Initial supported input:

- WhatsApp exported chat `.txt` file.
- `.zip` file containing one or more exported `.txt` chat files.

Media should be optional and excluded from the first release. Do not require photos, videos or voice notes to produce a useful report.

The parser must support common WhatsApp export formats, including variations in date order, 12/24-hour time, separators, multiline messages, system messages, group chats and different device/locale formats. Unknown formats should be flagged rather than silently misparsed.

## 3.2 General statistics

Calculate where supported by the export:

- Total messages in analysed chats.
- Messages sent by the uploader.
- Messages received.
- Number of individual and group chats uploaded.
- Number of unique participants.
- Average messages per day and per active day.
- Average messages per conversation.
- Longest conversation by message count.
- Most active month.
- Most active date.
- Most active weekday.
- Most active hour.
- First and last message dates in the export.
- Number of days with messaging activity.
- Text messages versus attachment placeholders, if distinguishable.

Clearly label the report's coverage period. An export of selected chats is not the user's entire WhatsApp history.

## 3.3 People and conversations

For each analysed chat, calculate:

- Message count by participant.
- User-to-contact message ratio.
- Most active contact.
- Top five contacts by message count.
- Most active group.
- Longest conversation.
- Contact with the most messages received from the user.
- Contact with the most messages sent to the user.
- Most active shared day or month.
- Conversation with the longest continuous active period, if the definition is documented.

Do not infer who is the user's best friend, partner, enemy or closest person from message volume alone.

Avoid labels such as "the person who ignores you" unless the system has a defensible definition and enough context. Prefer neutral descriptions such as "fewest replies in this export" and clearly explain the measurement.

## 3.4 Communication style

Possible measurable insights:

- Average message length.
- Long-message frequency.
- Short-reply frequency, using a documented threshold.
- Emoji count and most-used emojis.
- Most-used words and phrases after filtering common stop words.
- Questions sent, where reliably detected.
- Voice-note or media placeholder frequency, if the export records it.
- Double-text frequency, using a documented time window.
- Messages sent late at night.
- User's most active messaging hour.
- User's most-used greeting or sign-off, if confidently detected.

Possible personality labels include **The Chatterbox**, **The Quiet Observer**, **The Night Owl**, **The Voice-Note Person**, and **The Double Texter**. Labels must be based on transparent thresholds and presented as playful descriptions, not psychological assessments.

## 3.5 Funny moments

Create a dedicated **Funny Moments** section. Potential outputs:

- Funny exchanges identified from the text.
- Unexpected or amusing replies.
- Repeated jokes or running gags.
- Funny misunderstandings.
- The most unexpected topic switch.
- The most dramatic-looking exchange, only when the text clearly supports that description.
- The funniest group-chat moment.
- The most repeated funny phrase.
- The most amusing short reply.
- A playful "out-of-context" moment.

Requirements:

- Do not invent a funny exchange.
- Keep quotations short and faithful to the export.
- Show enough surrounding context to avoid misleading interpretation.
- Let the user hide or remove any suggested moment.
- Do not expose a private message in a public share card by default.
- Do not label sensitive, distressing or intimate content as funny.
- Do not make fun of a third party's vulnerabilities.
- If confidence is low, omit the moment rather than force a result.

## 3.6 Achievements and milestones

Create a **Your WhatsApp Achievements** section. Examples:

- **Conversation Starter:** initiated a high share of conversations.
- **Consistency Champion:** active across many days or months.
- **Group Connector:** participated in several active groups.
- **Emoji Enthusiast:** used a high volume or variety of emojis.
- **Night Owl:** a large share of messages were sent at night.
- **Long-Form Thinker:** regularly sent detailed messages.
- **Community Presence:** participated consistently in group conversations.
- **Streak Keeper:** maintained activity across a defined consecutive-day period, if timestamps support it.

Each achievement needs:
- A clear eligibility rule.
- A calculated evidence value.
- A display title and explanation.
- A confidence/availability state.
- No award if the evidence threshold is not met.

Avoid rewarding sheer message volume alone. Include consistency, variety and participation achievements.

## 3.7 WhatsApp Wrapped ending

Generate:
- One-sentence year summary.
- Messaging personality.
- Top contact or top group, if the user chooses to reveal it.
- Most memorable verified moment.
- Best achievement.
- A playful closing line.

---

# 4. OPay Wrapped

## 4.1 Data source and accepted files

Support, subject to actual availability and tested formats:

- PDF transaction statements.
- CSV transaction exports.
- XLSX transaction exports.

Do not assume every OPay account or app version offers every format. Provide a sample format guide and a validation step. Do not ask users for banking passwords, PINs, OTPs, card details or login credentials.

## 4.2 Transaction normalisation

Extract, where present:

- Transaction date and time.
- Description/narration.
- Debit amount.
- Credit amount.
- Balance.
- Transaction reference.
- Transaction type.
- Status.
- Counterparty/merchant details, where present.

Normalise currency and amount formats. Preserve the original transaction reference only when necessary, and mask it in the admin interface and report.

Classify transactions into:
- Successful.
- Failed.
- Pending.
- Reversed/refunded.
- Unknown status.

Do not include failed, pending or reversed transactions in successful spending totals. Report them separately.

## 4.3 Financial overview

Calculate:

- Total incoming funds.
- Total outgoing funds.
- Net transaction flow (incoming minus outgoing).
- Total successful debits.
- Total successful credits.
- Total transaction count.
- Successful transaction count.
- Failed/reversed transaction count.
- Average debit.
- Average credit.
- Largest debit.
- Largest credit.
- Highest-spending month.
- Lowest-spending month.
- Most active transaction day.
- Average daily and monthly spending, with the denominator clearly defined.

**Important:** Total credits are not necessarily salary or income. Total money moved is not the same as earnings. Transfers between a user's own accounts, refunds, reversals and loans should not be described as earned income unless the source data proves that classification.

## 4.4 Spending and money movement

Where the description supports classification, analyse:

- Transfers sent.
- Transfers received.
- Airtime.
- Data.
- Bills and utilities.
- Subscriptions.
- Merchant payments.
- Cash withdrawals.
- Other/uncategorised transactions.

Show:
- Top spending categories.
- Largest category by value.
- Most frequent category.
- Top recipients by amount and count, where identifiable.
- Top senders by amount and count, where identifiable.
- Most frequent merchant.
- Monthly inflow/outflow chart.
- Category spending chart.
- Average transaction value.

Do not guess categories from ambiguous narration. Use **Uncategorised** when uncertain.

## 4.5 Funny moments

A financial report can include light, respectful observations, for example:

- A surprisingly high number of small transactions.
- The month with the most transaction activity.
- A repeated small purchase pattern.
- A very active airtime or data month.
- A "small-small spending added up" observation, if the calculations support it.
- A playful "your wallet was busy" card.

Do not ridicule financial hardship, low balances, debt, failed transactions or personal circumstances. Do not expose recipient names or transaction descriptions on share cards without explicit user approval.

## 4.6 Financial achievements

Potential evidence-based achievements:

- **Transaction Tracker:** maintained records across the full selected period.
- **Bill Manager:** completed multiple bill payments.
- **Consistent Giver:** made transfers on many separate days.
- **Digital Lifestyle:** regularly used digital payments.
- **Budget Watcher:** spending stayed within a user-provided budget, if one was supplied.
- **Spending Reducer:** spending decreased between comparable periods.
- **Savings Milestone:** only if savings transactions or a user-provided savings goal can be verified.
- **Low-Fee Explorer:** only if fees can be reliably identified and compared.

Never claim a user saved money merely because their outgoing transactions were low. Do not infer financial health, wealth or creditworthiness.

## 4.7 OPay Wrapped ending

Generate:
- Financial activity summary.
- Biggest verified transaction milestone.
- Top spending category.
- Most active month.
- One positive financial achievement.
- One practical, non-judgmental observation.
- A clear note that the report reflects only the uploaded statement period and may not represent all accounts or cash activity.

---

# 5. AI Wrapped

## 5.1 Data source and accepted files

Initial support:
- ChatGPT data export ZIP.
- Extracted `conversations.json`, where supported.

The parser should handle conversation trees, message roles, timestamps, edited/regenerated branches and different export structures. Count actual user messages separately from assistant messages. Avoid double-counting alternative branches or repeated versions of a message.

Future versions may support other AI platforms only after their export formats have been implemented and tested.

## 5.2 Usage statistics

Calculate:

- Total conversations.
- Total user prompts.
- Total assistant responses.
- Average user prompts per conversation.
- Longest conversation.
- Average prompt length.
- Total words sent by the user.
- Total words in assistant responses, if reliably extractable.
- Most active month.
- Most active date.
- Most active weekday.
- Most active hour.
- Days with activity.
- First and last conversation dates in the export.

Do not claim exact time spent using AI unless the data contains reliable session-duration information.

## 5.3 Topics and interests

Classify topics using a consistent taxonomy, for example:

- Programming and software development.
- Education and academics.
- Business and entrepreneurship.
- Writing and communication.
- Science and research.
- Leadership and public affairs.
- Career and professional development.
- Personal productivity.
- Entertainment and creative work.
- Other.

Show:
- Top five topics.
- Most frequent topic.
- Most explored new topic.
- Topic with the longest conversations.
- Topic distribution by month.
- How topic interests changed over the year.

The system should distinguish explicit topics from uncertain model interpretations.

## 5.4 AI personality

Possible labels:

- **The Builder:** frequently creates and improves projects.
- **The Researcher:** explores questions and seeks explanations.
- **The Strategist:** plans, compares and makes decisions.
- **The Academic:** focuses on learning and study.
- **The Creative:** develops writing, designs and ideas.
- **The Entrepreneur:** explores products and business opportunities.
- **The All-Rounder:** uses AI across many categories.

Provide one primary and, if appropriate, one secondary label. Explain the evidence behind the classification. Do not present it as a psychological or clinical assessment.

## 5.5 Funny moments

Create a dedicated **AI Moments That Deserve an Award** section:

- Funniest prompt.
- Most unexpected request.
- Most specific instruction.
- Most ambitious idea.
- Most unusual topic switch.
- Most repeated correction.
- Most memorable follow-up.
- Most detailed request.
- Most chaotic conversation, only when clearly supported.
- Most iconic phrase.
- Most "make it better" moment.
- Most creative prompt.

Rules:
- Use actual prompts or short excerpts from the export.
- Never fabricate a quote.
- Do not reveal sensitive prompts by default.
- Allow the user to remove any moment.
- Do not turn serious disclosures or distressing conversations into jokes.
- Avoid presenting AI-generated interpretations as direct quotes.

## 5.6 Achievements and progress

Create a dedicated **Your AI Achievements** section:

- **Project Starter:** explored or initiated multiple distinct projects.
- **Builder in Motion:** repeatedly worked on software or product development.
- **Knowledge Seeker:** explored a broad range of topics.
- **Learning Streak:** used AI across many separate days.
- **Creative Mind:** developed multiple creative concepts.
- **Problem Solver:** repeatedly used AI to troubleshoot or refine solutions.
- **Document Creator:** worked on multiple documents or written deliverables.
- **Prompt Engineer:** used detailed, structured instructions consistently.
- **Consistency Champion:** maintained activity across several months.
- **Idea Machine:** explored many distinct ideas.

Only award achievements when the evidence meets a documented threshold. Distinguish ideas discussed, projects started, projects progressed and projects completed. A conversation about completing a project is not proof that the project was actually completed.

## 5.7 AI Wrapped ending

Generate:
- Total prompt count.
- Top topic.
- Primary AI personality.
- Most memorable prompt or moment.
- Most significant project discussed.
- Strongest evidence-based achievement.
- A short year-in-review narrative.
- A forward-looking reflection clearly labelled as an AI-generated suggestion, not a prediction.

---

# 6. Shared Wrapped experience

All categories should use a common presentation system.

## 6.1 Story sequence

Recommended flow:

1. **Opening:** personalised title and year.
2. **Your year at a glance:** headline statistics.
3. **The numbers:** key metrics.
4. **Your top people/topics/categories:** category-specific ranking.
5. **The funny moments:** memorable, user-approved highlights.
6. **Your achievements:** earned badges with evidence.
7. **Your personality:** playful classification and explanation.
8. **Your biggest highlight:** a verified standout.
9. **Your year in one paragraph:** AI-generated summary.
10. **Closing card:** shareable identity card and report link/code.

The story should adapt to available data. Do not show empty cards or invent values to fill a fixed number of slides.

## 6.2 Design and interaction

- Mobile-first responsive design.
- Smooth card transitions and progress indicator.
- Animated numbers and charts.
- Category-specific visual themes.
- 3D or layered cover card, used carefully to avoid slowing mobile devices.
- Downloadable PDF report.
- Shareable image cards.
- Optional complete story link with access controls.
- Accessible text contrast and readable typography.
- Reduced-motion option.
- Loading, error, empty and success states.

## 6.3 Share and compare

Each completed Wrapped may receive a random, non-guessable share code.

Users can:
- Share a selected card.
- Share a public summary with private fields removed.
- Generate a share link.
- Opt in to comparison with another user.
- Revoke a share link.

Comparison examples:
- More messages sent.
- More active days.
- More prompts.
- More conversations.
- Higher transaction count.
- Category differences.

Financial comparisons should be opt-in and should default to percentages or anonymised comparisons rather than exposing raw monetary amounts. Never allow one user to inspect another user's raw file or private report.

---

# 7. Admin dashboard and database

## 7.1 Admin dashboard purpose

The backend should give authorised administrators visibility into platform activity, processing health, user-submitted Wrapped jobs and generated report records.

**Privacy boundary:** The dashboard must not operate as a covert surveillance tool. Admins should not silently browse users' private WhatsApp messages, banking transactions or AI conversations. Raw exports and sensitive content should be inaccessible to ordinary admins. Any exceptional support access must be explicitly authorised, purpose-limited, audited and disclosed in the privacy notice.

## 7.2 Admin dashboard pages

### A. Overview

Show:
- Total registered users.
- Total Wrapped reports generated.
- Reports by category.
- Uploads today, this week and this month.
- Successful processing rate.
- Failed processing jobs.
- Average processing time.
- Storage used.
- Recent system events.
- Queue status.

### B. Wrapped records

List every generated Wrapped with:
- Wrapped ID.
- User ID or masked user identifier.
- Category.
- Selected year/date range.
- Upload date.
- Processing completion date.
- Status.
- Report creation date.
- Share status.
- Deletion status.

Admin may open a report's operational metadata and the user-approved public summary. Do not expose raw private content by default.

### C. User management

Show:
- User account ID.
- Display name or masked identifier.
- Registration date.
- Number of Wrapped reports.
- Account status.
- Consent status and consent version.
- User deletion requests.

Do not display passwords, authentication tokens, banking credentials or unnecessary personal identifiers.

### D. Processing and upload logs

Show:
- Job ID.
- Category.
- File format.
- File size.
- Validation outcome.
- Parser version.
- Processing duration.
- Error code and safe error message.
- Retry count.
- Completion status.

Do not put message contents, transaction narration, prompts or sensitive data into application logs.

### E. Analytics

Show aggregated statistics:
- Most-used Wrapped category.
- Monthly report generation trend.
- Completion and failure rates.
- Most common file formats.
- Average report generation time.
- Share-link usage.
- User retention and repeat usage.

Use aggregation and minimum group sizes where necessary to prevent identifying individual users through statistics.

### F. Admin settings

Allow authorised admins to:
- Enable or disable Wrapped categories.
- Configure supported file-size limits.
- Configure upload retention periods.
- Configure story templates.
- Configure achievement thresholds.
- Configure AI model/provider settings.
- Configure report branding.
- Manage roles and permissions.
- View audit logs.

Sensitive configuration values must be stored in server-side environment variables or a secrets manager, not exposed to the browser.

## 7.3 Suggested database schema

Use PostgreSQL, for example Neon, with migrations and foreign keys.

### `users`
- `id` UUID primary key
- `email` unique, nullable if not required
- `display_name`
- `created_at`
- `account_status`

### `wrapped_jobs`
- `id` UUID primary key
- `user_id` foreign key
- `category` enum: `whatsapp`, `opay`, `ai`
- `period_start`
- `period_end`
- `status` enum: `uploaded`, `validating`, `processing`, `generating`, `completed`, `failed`, `deleted`
- `parser_version`
- `created_at`
- `completed_at`
- `error_code` nullable
- `error_message_safe` nullable

### `uploads`
- `id` UUID primary key
- `job_id` foreign key
- `file_type`
- `file_size_bytes`
- `storage_key` nullable
- `checksum`
- `uploaded_at`
- `deleted_at`
- `retention_expires_at`

Never store uploaded files as public URLs. Prefer private object storage with short-lived signed access only when strictly necessary.

### `wrapped_reports`
- `id` UUID primary key
- `job_id` unique foreign key
- `user_id` foreign key
- `category`
- `period_start`
- `period_end`
- `headline`
- `personality_label` nullable
- `summary`
- `metrics_json`
- `charts_json`
- `created_at`
- `updated_at`
- `visibility` enum: `private`, `unlisted`, `public`
- `deleted_at`

### `wrapped_cards`
- `id` UUID primary key
- `report_id` foreign key
- `card_type`
- `title`
- `body`
- `metric_json` nullable
- `display_order`
- `is_shareable`
- `user_approved_at` nullable

### `wrapped_moments`
- `id` UUID primary key
- `report_id` foreign key
- `moment_type`
- `description`
- `source_reference` nullable
- `quoted_text_redacted` nullable
- `confidence`
- `user_approved_at` nullable
- `hidden_at` nullable

Store only the minimum excerpt needed. Prefer a source reference and derived description over copying entire conversations or transaction records.

### `wrapped_achievements`
- `id` UUID primary key
- `report_id` foreign key
- `achievement_key`
- `title`
- `description`
- `evidence_json`
- `awarded_at`

### `share_links`
- `id` UUID primary key
- `report_id` foreign key
- `share_token_hash`
- `visibility`
- `expires_at` nullable
- `revoked_at` nullable
- `created_at`

### `consents`
- `id` UUID primary key
- `user_id` foreign key
- `job_id` foreign key
- `consent_type`
- `notice_version`
- `accepted_at`
- `withdrawn_at` nullable

### `admin_users`
- `id` UUID primary key
- `user_id` foreign key
- `role`
- `created_at`

### `audit_logs`
- `id` UUID primary key
- `admin_user_id` foreign key
- `action`
- `resource_type`
- `resource_id`
- `reason` nullable
- `created_at`
- `ip_hash` nullable

### `deletion_requests`
- `id` UUID primary key
- `user_id` foreign key
- `job_id` nullable
- `status`
- `requested_at`
- `completed_at` nullable

Use JSONB for flexible metrics and chart data, but keep important searchable fields in typed columns. Add indexes on user IDs, category, status, created dates and report IDs.

## 7.4 Admin roles and permissions

Suggested roles:

- **Super Admin:** platform configuration, user and admin management, retention settings.
- **Operations Admin:** upload/job status, processing errors and operational metrics.
- **Analytics Admin:** aggregated, anonymised platform analytics.
- **Support Admin:** limited account and report metadata for resolving user requests.

Use least-privilege access. Require strong authentication and preferably MFA for admin accounts. Log sensitive admin actions. Do not allow role escalation from the client side.

---

# 8. Privacy, security and data retention

This platform handles highly sensitive personal information. Privacy must be designed into the product rather than added later.

## Required safeguards

1. Obtain informed consent before upload and processing.
2. Explain the exact categories of information analysed.
3. Explain what is saved to the database and what admins can see.
4. Keep raw files in private storage, never public buckets.
5. Encrypt data in transit and at rest.
6. Restrict database access with server-side permissions.
7. Do not expose service-role keys or database credentials in frontend code.
8. Redact account numbers, phone numbers, email addresses and other identifiers where not needed.
9. Do not log raw messages, prompts or transaction descriptions.
10. Provide a user-facing delete function.
11. Delete raw exports after processing unless the user explicitly chooses a clearly explained retention option.
12. Define retention for derived reports and allow users to delete them.
13. Revoke associated share links when a report is deleted.
14. Keep admin audit logs, without recording private source content.
15. Test file uploads for malware, malformed archives, path traversal and decompression bombs.
16. Enforce upload size, row count and processing limits.
17. Use rate limits and abuse protection.
18. Ensure backups and derived copies follow the deletion policy.
19. Review applicable Nigerian data protection requirements before launch.

### Recommended default retention

- Raw uploaded file: delete after successful processing, or within a short disclosed maximum period if temporary retention is needed for retries.
- Temporary extracted files: delete at the end of processing.
- Derived report: retain while the user account/report remains active, subject to user deletion.
- Operational logs: retain only for a defined security/operations period and never include private content.
- Backups: document their expiry and deletion cycle.

The user should be able to see a clear privacy summary before uploading.

---

# 9. Technical architecture

A practical implementation can use:

- **Frontend:** Next.js.
- **Backend:** Next.js server routes or a separate worker service.
- **Database:** PostgreSQL, such as Neon.
- **ORM:** Prisma or Drizzle.
- **File storage:** private object storage.
- **Background processing:** queue/worker system for large exports.
- **AI analysis:** server-side AI provider integration.
- **Charts:** a client-side chart library.
- **PDF generation:** server-side PDF generation.
- **Authentication:** secure session-based authentication.
- **Hosting:** deployment platform with private environment variables.

### Processing architecture

```text
User
  |
  v
Upload Page
  |
  v
Consent + File Validation
  |
  v
Private Temporary Storage
  |
  v
Category Parser
  |
  v
Normalised Records
  |
  v
Deterministic Analytics
  |
  v
Redaction + Minimum Necessary AI Context
  |
  v
AI Narrative and Insight Generation
  |
  v
Report + Cards + Achievements
  |
  +------> PostgreSQL
  |
  +------> User Wrapped Experience
  |
  +------> Permission-controlled Admin Dashboard
```

### Important implementation rule

The AI should never be the source of truth for numeric statistics. Calculate all counts, sums, rankings, dates and percentages in code. Pass verified metrics to AI for explanation and storytelling. Validate the AI response against a schema before saving it.

---

# 10. API route suggestions

Example routes; adapt to the chosen framework:

- `POST /api/wrapped/upload`
- `POST /api/wrapped/:jobId/process`
- `GET /api/wrapped/:jobId/status`
- `GET /api/wrapped/:reportId`
- `GET /api/wrapped/:reportId/cards`
- `POST /api/wrapped/:reportId/approve-moments`
- `POST /api/wrapped/:reportId/share`
- `DELETE /api/wrapped/:reportId/share`
- `DELETE /api/wrapped/:reportId`
- `GET /api/admin/overview`
- `GET /api/admin/wrapped`
- `GET /api/admin/jobs`
- `GET /api/admin/analytics`
- `GET /api/admin/audit-logs`
- `PATCH /api/admin/settings`

Every route must enforce authentication, ownership and role-based access on the server. Never rely only on hiding buttons in the frontend.

---

# 11. Admin dashboard layout

Suggested navigation:

1. Overview
2. Wrapped Reports
3. Users
4. Uploads & Processing
5. Platform Analytics
6. Story Templates
7. Achievement Rules
8. Category Settings
9. Admin Management
10. Audit Logs
11. Privacy & Retention Settings

The reports table should support filters for category, date, status and period. Admins should be able to inspect operational metadata and user-approved report content, not silently browse raw personal exports.

---

# 12. Quality assurance and acceptance criteria

## WhatsApp

- Correctly parses supported export formats.
- Handles multiline messages and group participants.
- Does not count system events as ordinary messages.
- Separates sender and receiver counts correctly.
- Does not fabricate quotes or funny moments.
- Reports selected-chat coverage honestly.

## OPay

- Correctly separates debit and credit.
- Handles failed, pending, reversed and refunded transactions.
- Does not count reversals as spending.
- Does not call all credits earnings.
- Shows uncategorised transactions rather than guessing.
- Masks sensitive identifiers.

## AI

- Correctly identifies user and assistant messages.
- Avoids duplicate counting from alternate message branches.
- Counts prompts separately from assistant responses.
- Does not claim exact time spent without reliable data.
- Distinguishes ideas, started projects and completed projects.
- Uses actual source material for funny moments and achievements.

## Platform and admin

- Users can only access their own private reports.
- Admin roles enforce least privilege.
- Admin actions are audited.
- Raw files are private and deleted according to policy.
- Share links can be revoked.
- Deleting a report removes or schedules deletion of its related records and files according to the documented retention policy.
- AI output is validated before display.
- Failed jobs show safe, actionable errors.
- Mobile story experience works on common screen sizes.

---

# 13. Recommended build phases

### Phase 1: Foundation
- Authentication.
- Database schema and migrations.
- User dashboard.
- Upload interface.
- Consent and privacy notice.
- Private temporary file storage.
- Job status system.

### Phase 2: AI Wrapped
Start with AI Wrapped because structured conversation exports provide a useful basis for building the common analytics and story-generation pipeline.

### Phase 3: WhatsApp Wrapped
- TXT and ZIP parsing.
- Participant and timestamp extraction.
- Communication statistics.
- Funny moments and achievements.
- Story cards.

### Phase 4: OPay Wrapped
- PDF and CSV/XLSX parsing.
- Transaction classification.
- Financial metrics.
- Financial achievements.
- Strong validation and redaction.

### Phase 5: Shared experience
- Animated stories.
- PDF reports.
- Share links.
- User-approved moments.
- Comparison features.

### Phase 6: Admin and operations
- Admin dashboard.
- Report and job management.
- Aggregated analytics.
- Audit logs.
- Retention and deletion controls.
- Admin roles and permissions.

---

# 14. Final product direction

The platform should not merely tell users how many messages they sent, how much money moved or how many prompts they entered. It should help them understand the patterns, milestones, funny moments and achievements hidden in their own data.

The three experiences should have distinct identities:

- **WhatsApp Wrapped:** Your people, conversations and moments.
- **OPay Wrapped:** Your money, movement and financial habits.
- **AI Wrapped:** Your ideas, curiosity, projects and growth.

The shared promise:

> **Your data tells a story. Let's unwrap yours.**
