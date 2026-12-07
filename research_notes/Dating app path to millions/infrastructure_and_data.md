# Infrastructure and data behind top dating apps, and how Kismet can build the equivalent on Postgres/Supabase (2025–2026)

Research date: 2026-12-05. **How this was researched, and its limits.** Every finding below comes from web-search result summaries. Direct page fetches were blocked in this session for nearly every primary host (supabase.com, posthog.com, arxiv.org, webkit.org, elastic.co, help.tinder.com), so no page could be opened and read in full. The shared web-search budget also ran out partway through. As a result, Amplitude, Mixpanel, GrowthBook, OneSignal, Stripe Billing/Tax and Apple guideline-text pricing were **not verified**. Where these notes give figures for them, the figures are labeled as model background knowledge in the Gaps sections. Anything under "Cited Findings" has a URL. Anything under "Inferences" is reasoning or engineering design by the researcher, not a sourced fact. One finding comes from Kismet's own code: `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000700_discovery_matching.sql` (function `public.discover_profiles`, lines 196–297), plus `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000400_profiles.sql` (indexes, lines 81–93).

---

## 1. Two-sided (reciprocal) recommendation: how Tinder, Hinge and Bumble rank candidates, what academia says, and how to balance attention

### Takeaway
The big apps have moved from one global "desirability" score (Tinder's Elo, retired in 2019) to multi-stage pipelines. Each pipeline first filters by hard constraints to roughly a thousand candidates, then ranks them with machine learning on swipe data and embeddings. Hinge adds a daily "Most Compatible" pick produced by a modified Gale–Shapley stable matching. The academic consensus since 2010 is to score *both directions* (P(u likes v) and P(v likes u)), multiply or fuse them, and then explicitly control exposure. Without exposure control, ranking by predicted match probability floods a small set of highly responsive users and starves everyone else.

### Cited Findings

**Tinder**
- Tinder's Elo score, inspired by chess rankings, was described by its CEO in 2016 as based on "desirability." A profile's score rose with each right swipe it received, and users were shown people with comparable scores. — [Engadget, 2019](https://www.engadget.com/2019-03-18-tinder-dumps-desirability-scores.html)
- In March 2019 Tinder said Elo was "an outdated measure" that its newer technology no longer relies on. — [Engadget, 2019-03-18](https://www.engadget.com/2019-03-18-tinder-dumps-desirability-scores.html)
- Tinder's help center now says it does not rely on Elo. It describes a dynamic system that factors in Likes, Nopes and profile content. This comes from a search-result summary; the page could not be fetched. — [Tinder Help Center](https://www.help.tinder.com/hc/en-us/articles/7606685697037)
- **TinVec.** At MLconf 2017, Tinder's Dr. Steve Liu presented TinVec. It embeds users' preferences into vectors learned from the very large volume of swipes, treating co-swiped profiles similarly to word2vec's co-occurring words. This is a 2017 talk; I found **no 2024–2026 source** confirming TinVec is still in production. — [MLconf](https://mlconf.com/?p=8768)
- **Retrieval stack.** Elastic's Tinder case study describes a multistage recommendation pipeline that narrows "tens of millions" of potential matches to roughly a thousand profiles. It says Tinder is exploring newer vector-search capabilities and additional ML models. It does not mention TinVec. This comes from a search-result summary; the page fetch was blocked. — [Elastic customer story: Tinder](https://www.elastic.co/customers/tinder)
- **"Chemistry" (2025–2026).** Match Group disclosed Chemistry on its Q3 2025 earnings call (November 2025). The feature learns about users through questions and, with permission, a "Camera Roll Scan" of the user's photos that produces "Photo Insights" on interests, lifestyle and personality. It was tested first in New Zealand and Australia. — [TechCrunch, 2025-11-05](https://techcrunch.com/2025/11/05/tinder-to-use-ai-to-get-to-know-users-tap-into-their-camera-roll-photos/); [Global Dating Insights](https://www.globaldatinginsights.com/featured/tinder-tests-camera-roll-ai-analysis-matching-feature/)
- **Chemistry rollout timing is contested.** One report says Chemistry expanded to the US and Canada on 2026-03-12, Tinder's product keynote. — [eWeek](https://www.eweek.com/news/tinder-ai-matchmaking-update/) Gizmodo instead said the camera-roll scan was "not yet available" and would begin testing later in 2026 in Australia, Canada and the US. — [Gizmodo](https://gizmodo.com/tinders-solution-to-dating-app-burnout-is-more-ai-2000732990)

**Hinge**
- **Most Compatible.** Hinge's "Most Compatible" (launched 2018) uses a modified Gale–Shapley stable-marriage algorithm combined with machine learning, and shows each user one daily Most Compatible pick. — [TechCrunch](https://techcrunch.com/?p=1668547); [The Hustle](https://thehustle.co/hinge-machine-learning-algorithm)
- **Reported lift.** Hinge's early tests found users were **8x more likely to go on dates**, signaled by exchanging phone numbers, with Most Compatible matches than with other Hinge recommendations. This is a company-reported figure. — [TechCrunch](https://techcrunch.com/?p=1668547)
- **Known limitations.** Commentators note two problems with standard Gale–Shapley. It is proposer-optimal, so the receiving side does worse. It also outputs only one matching, so it must be recomputed as preferences change to feed a multi-candidate deck. The way Hinge handles this is not publicly documented. — [Cornell INFO 2040 blog](https://blogs.cornell.edu/info2040/2021/09/30/hinge-and-its-implementation-of-the-gale-shapley-algorithm)
- **Your Turn.** Hinge has a "Your Turn" feature that reminds a user to keep a conversation going, as an anti-ghosting measure. — [Wikipedia: Hinge (app)](https://en.wikipedia.org/wiki/Hinge_(app))

**Bumble**
- Bumble has no public engineering write-up of its ranking. Its job postings describe a retrieval → ranking → serving stack that balances "relevance, marketplace health, reliability, and latency." The postings mention candidate generation, feature serving, experimentation and feedback loops. — [Bumble Staff SWE, Core Matching & ML (Lever)](https://jobs.lever.co/bumbleinc/bc469e38-2eed-43ff-91a7-ccce7fd5337e)
- Bumble's People Recommendations team lists graph neural networks, computer vision, NLP, representation learning and reinforcement learning. A Principal ML Engineer role covers "two-sided marketplace optimisation." — [Bumble Sr ML Scientist (Lever)](https://jobs.lever.co/bumbleinc/819cc6b8-70ff-4506-b576-b14d87170090); [Bumble Principal MLE (Lever)](https://jobs.lever.co/bumbleinc/8d6df401-7290-402a-9387-99e7f45fbc8e)
- A DEV Community post describes an Elo-style "Beehive score" and an activity multiplier at Bumble. The author says the details are **not officially confirmed**; treat them as speculation. — [DEV Community](https://dev.to/karim__sk/decoding-bumbles-algorithm-a-developers-guide-to-building-smart-matchmaking-systems-3ejh)

**Academic reciprocal recommender systems (RRS)**
- **Survey.** Palomares et al. is the main survey of RRS. RECON (Pizzato et al., built for an Australian online-dating site) is generally credited as the first reciprocal recommender. It was content-based on categorical profile attributes, scored compatibility in both directions, and beat non-reciprocal baselines offline. — [Palomares et al., arXiv 2007.16120](https://arxiv.org/pdf/2007.16120)
- **RCF.** RCF (Xia, Liu, Sun, Chen, 2015) is the earliest memory-based collaborative-filtering RRS for dating. For a pair (x, y), it measures how similar x is to the users who liked y, and vice versa. It improved on RECON and was considered best-in-class at the time. A journal version appeared in SNAM 2016. — [arXiv 1501.06247](https://arxiv.org/pdf/1501.06247); [SNAM 2016 PDF](https://web.cs.ucla.edu/~yzsun/papers/snam2016.pdf)
- **Reciprocal Weighted Score (RecSys 2018).** Kleinerman et al. combine the user's predicted interest in a candidate with the candidate's predicted probability of responding. They report online gains in successful interactions on a live dating app. — [Kleinerman et al., RecSys '18](https://u.cs.biu.ac.il/~krauss/data/articles/recsys18a-sub1173.pdf)
- **Reciprocal embedding (AAAI 2021).** Work from a Japanese dating app learns one unidirectional preference score per direction with latent-factor models, then fuses them into a single mutual-preference score. The training data is like/dislike interactions. — [AAAI 2021, "A Reciprocal Embedding Framework for Modelling Mutual Preferences"](https://ojs.aaai.org/index.php/AAAI/article/view/17807)
- **"Photos Are All You Need for Reciprocal Recommendation in Online Dating"** (2021) is an image-only RRS. Only the title was retrieved; no details were verified. — [arXiv 2108.11714](https://arxiv.org/pdf/2108.11714)
- **Dating-probability decomposition (2026 preprint, large Japanese dating platform).** The authors predict a "dating rate" as proposer login rate × proposer like rate × receiver login rate × receiver *relike* rate. Ranking by this dating rate beats ranking by like rate alone. — [arXiv 2602.19689](https://arxiv.org/html/2602.19689v1)

**Fairness and exposure control (stopping popular profiles getting flooded)**
- **The congestion problem.** The same 2026 preprint argues that naive ranking by predicted dating probability concentrates exposure on a small set of highly responsive users. That creates congestion and overstates efficiency. The authors propose an "effective dates" metric that discounts matches involving overloaded receivers.
  - Their fix is **exposure-constrained deferred acceptance (ECDA)**, which caps each receiver's exposure based on expected likes or dates rather than raw headcount.
  - In calibrated simulations, ECDA raised effective dates and receiver-side dating probability even though total dates fell. A regional field experiment reportedly supported this. It is a single preprint and has not been independently replicated.
  - [arXiv 2602.19689](https://arxiv.org/html/2602.19689v1)
- **Envy-freeness (RecSys 2024).** Tomita (CyberAgent) and Yokoyama (University of Tokyo) model each user's probability of being recommended as a resource. They apply envy-freeness from fair division and use Nash social welfare to find near-envy-free policies. They report relatively high expected matches plus fairness of opportunity for both sides. — [arXiv 2409.00720 (RecSys 2024)](https://arxiv.org/abs/2409.00720v1)
- **Follow-up (2026-01-20).** It adds Pareto optimality and the Gini index for the fairness/match-rate trade-off. — [arXiv 2601.13609](https://arxiv.org/html/2601.13609v1)
- **Logging bias.** Logged dating data over-represents popular profiles because of past exposure policies, which creates feedback loops that skew learning and fairness. The paper proposes counterfactual (debiased) training. — [arXiv 2508.01867](https://arxiv.org/html/2508.01867v1)
- **Popularity bias.** A 2025 analysis summarizes popularity-bias literature: popular users get exponentially more exposure while less popular users are increasingly marginalized. It attributes this to Hutson et al. — [arXiv 2507.01063](https://arxiv.org/html/2507.01063v1)

### Inferences
- **The 2025–2026 industry pattern.** All three companies point to the same shape. First come hard filters (geo, age, gender/orientation, blocks, already-seen). Next, candidate generation to about 1,000 profiles. Then an ML ranker trained on swipe outcomes, followed by marketplace-health re-ranking (exposure, activity, fairness). Kismet's current function already does steps 1 and 3 in a primitive form.
- **A good reciprocal objective for Kismet**, combining the 2602.19689 decomposition and RWS:
  `score(u→v) = P(v active soon) × P(u likes v) × P(v likes u | v sees u) × capacity_penalty(v)`.
  The capacity penalty down-weights candidates who already have a large backlog of unanswered inbound likes or chats. It is a cheap, Postgres-friendly approximation of ECDA.
- **Gale–Shapley is a batch job, not a request-time ranker.** A practical Kismet version of Hinge's daily pick works like this:
  1. Nightly, per metro, with pg_cron, take each user's top-K list (K ≈ 30–50) from the reciprocal scorer.
  2. Run deferred acceptance on those truncated lists. This is O(n·K), so it is cheap even for 100k users in one metro.
  3. Alternate or randomize which side proposes, to avoid always favoring one side.
  4. Store the result in a `daily_picks` table.
- **Do not reintroduce a single global Elo tier.** Tinder publicly backed away from it and fairness research penalizes it. A smoothed per-segment "appeal" estimate is still a useful *feature* and *exposure-control input*; see section 2.

### Gaps
- No primary 2024–2026 engineering source from Tinder, Hinge or Bumble describes current model architectures (for example, whether Tinder still uses TinVec, or what Hinge's ML ranker looks like). The Tinder Tech Blog and Hinge engineering posts could not be fetched.
- RECON's original paper (Pizzato et al., RecSys 2010) was not opened directly; its description comes via the survey.
- Hinge "Your Turn Limits" (believed, from background knowledge, to be a 2025 feature that caps how many conversations can be awaiting your reply) could **not be verified**. Search returned only the general "Your Turn" feature.

---

## 2. A practical learning path for Kismet: rules first, then like/match/reply learning, two-tower embeddings with pgvector/HNSW, desirability scores, cold start and logging

### Takeaway
Kismet's current discovery function has a structural ranking flaw: it truncates to 400 *unordered* candidates **before** scoring. It also logs no impressions, so it cannot learn. Fixing those two things comes first. After that, the path is:
1. Rules plus smoothed reciprocal heuristics (now).
2. A logistic/GBDT ranker trained on logged impressions → like → match → reply (around 10k–100k MAU).
3. Two-tower "preference" and "appeal" embeddings stored in pgvector. Because the geo/age/gender prefilter usually leaves only hundreds to a few thousand candidates, exact dot products are often cheaper and more accurate than an HNSW index until pools get large.

### Cited Findings
- **Kismet code finding: the 400-row truncation.** `public.discover_profiles` filters by status, gender (both directions), age (both directions), `st_dwithin` distance, swipe history, blocks, approved photo and free/premium preference filters. It then does `limit 400` inside the `candidates` CTE **with no ORDER BY**, and only afterwards scores with `private.compat` and ranks.
  - The rank is: `compat_total*0.6 + 25 if they liked me + activity bonus (+15 if active in the last day, +8 if the last week, -25 if over 30 days) + random()*20`. Boosted profiles sort first.
  - The 400 candidates that get scored are an arbitrary subset (planner/heap order), not the best 400.
  - Source: `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000700_discovery_matching.sql` lines 196–297.
- **Kismet indexes.** Partial GiST index on `profiles.location` (a PostGIS `geography(point,4326)`), plus partial B-trees on birthdate and gender, all `where status='active' and not hidden_pending_review`. GIN index on `interests`. — `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000400_profiles.sql` lines 81–93
- **Kismet swipe indexes.** `swipes` is indexed on `(target_id, created_at desc)` for likes and on `(swiper_id, created_at desc)`. — `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000500_social.sql`
- **pgvector HNSW on Supabase, build test.** At pgvector 0.5.0 launch, Supabase tested HNSW on 1M OpenAI vectors (1536 dimensions) on a 4XL add-on (16 cores, 64 GB RAM). It reported HNSW at 0.99 accuracy@10 outperforming Qdrant on equivalent compute. — [Supabase blog: pgvector v0.5.0 HNSW](https://supabase.com/blog/pgvector-v0-5-0-hnsw)
- **pgvector HNSW on Supabase, scaling test.** A separate test on a 2XL (8-core, 32 GB) with m=24, ef_construction=56 found HNSW performance "scales predictably with the size of the database." — [Supabase blog: increase performance pgvector HNSW](https://supabase.com/blog/increase-performance-pgvector-hnsw)
- **Build time.** Supabase's pgvector 0.6.0 post says building an HNSW index on 1M × 1536-dimension vectors (m=16, ef_construction=200) took about 1 h 27 min before parallel builds. Parallel builds were reported as up to 30x faster for unlogged tables. — [Supabase blog: pgvector fast builds](https://supabase.com/blog/pgvector-fast-builds.md)
- **Small compute.** Supabase's compute-sizing doc shows a Micro (1 GB) instance at 580 QPS while using swap. The vector count in that row is ambiguous (100k vs 1M). — [Supabase docs: Choosing your compute add-on](https://supabase.com/docs/guides/ai/choosing-compute-addon)
- **Dimensions.** Supabase has published guidance that fewer dimensions are better for pgvector performance. — [Supabase blog: pgvector, fewer dimensions are better](https://supabase.com/blog/pgvector)
- **Memory rule of thumb (AWS, not Supabase).** A 100M-vector, 768-dimension HNSW index needs about 367 GB, and binary quantization shrinks it to about 38 GB. — [AWS Database Blog](https://aws.amazon.com/blogs/database/scale-pgvector-with-binary-quantization-on-amazon-aurora-postgresql/)
- **Cold start.** RECON's content-based approach was reported to help with user cold start. — [Palomares et al. survey](https://arxiv.org/pdf/2007.16120)
- **Selection bias.** Logged exposure data creates selection bias, so training should account for the exposure policy (counterfactual or inverse-propensity methods). — [arXiv 2508.01867](https://arxiv.org/html/2508.01867v1)
- **Outcome labels.** Hinge measured recommendation quality with a downstream signal (phone-number exchange as a proxy for dates), not just likes. — [TechCrunch](https://techcrunch.com/?p=1668547)

### Inferences

**Phase 0 (now, before about 10k MAU). Fix and instrument.**
1. **Fix the truncation.** Inside `candidates`, either order by a cheap prior before `limit` (for example `last_active_at desc`, or a precomputed `prior_score`), or raise the limit to about 1,500 and score everything. Better: precompute a per-user **candidate pool table** (`discovery_pool(viewer_id, candidate_id, score, computed_at)`) every N minutes with pg_cron for active users, and have the request path page through it.
2. **Add an impressions log.** This is the single most important missing data source:
   `impressions(id, viewer_id, candidate_id, deck_id, position, model_version, score, features jsonb, served_at)`
   Join swipes to it. Without impressions there are no negatives for "shown but not swiped" and no propensities for debiasing.
3. **Smoothed appeal and pickiness, per segment.**
   - Appeal: `appeal_v = (likes_received_v + α·p0) / (impressions_v + α)`, using a Beta prior (α ≈ 20) and 30-day decay, computed per viewer segment (for example men→women, women→men, same-gender).
   - Pickiness: `pickiness_u = 1 − outbound like rate`, smoothed the same way.
   - Then estimate `P(v likes u) ≈ σ(β0 + β1·logit(appeal_u) + β2·logit(1−pickiness_v) + β3·compat(u,v) + …)`. Fit the βs offline with logistic regression; the weights are trivial to run in SQL.
4. **Reciprocal rank.** Replace `compat*0.6 + liked_me + activity + random` with
   `P(u likes v) × P(v likes u) × activity_v × capacity_penalty_v`, keeping roughly 10% of slots for exploration.
   - `capacity_penalty_v = 1 / (1 + pending_inbound_likes_v / k)` is a cheap version of exposure-constrained deferred acceptance.
   - Also add a per-day impression cap per candidate (for example, stop showing a profile once its unanswered inbound likes exceed about 50, until it clears the queue).
5. **Cold start.** For new users' first 48–72 hours:
   - Guarantee a floor of impressions: insert new profiles into a fixed share of slots (for example 1 in 8) in nearby, compatible decks.
   - Use onboarding answers (goal, lifestyle, interests, prompts) for the content-based term, as RECON does.
   - Shrink appeal estimates toward the segment prior (the Beta prior above), so there is no penalty for zero data.
   - Treat these slots as an explicitly randomized exploration policy and log the propensity. That also gives clean data for later debiasing.

**Phase 1 (about 10k–100k MAU). A learned ranker.**
- **Labels**, as a multi-task or cascade: like (from impression), match, first message within 24 h, reply within 72 h, conversation of 10 or more messages, "we met"/number-exchange proxy, and negatives (report, block, unmatch within 24 h).
- **Features:**
  - Pairwise: distance, age gap versus stated preference, goal match, lifestyle compatibility, interest Jaccard, prompt-embedding cosine.
  - Each side: appeal and pickiness by segment, activity recency, photo count, verified flag, reply rate, response latency, inbound backlog.
  - Context: hour, deck position.
- **Model and serving:**
  - Train LightGBM or logistic regression nightly (GitHub Actions, Modal, or a small VM) from a Postgres read replica or a nightly export.
  - Serve either as SQL (logistic weights stored in a `model_weights` table), or by having a Vercel/Edge function fetch about 1,000 candidate feature rows and score them in TypeScript. GBDT trees can be exported to JSON for that.
  - Write `model_version` into impressions.

**Phase 2 (about 100k–1M MAU). Two-tower embeddings.**
- **Two vectors per user**, because preference is asymmetric:
  - `pref_vec_u` is the "who I like" tower: inputs are the user's features plus a pooled history of liked profiles.
  - `appeal_vec_v` is the "who likes me" tower: inputs are the candidate's features and content embeddings.
  - `P(u likes v) ≈ σ(pref_u · appeal_v)`, and the mutual score is the product of both directions. This mirrors the AAAI 2021 two-direction fusion.
  - Store them as `vector(64)` or `vector(128)`, or `halfvec`.
- **Content embeddings for cold start:** prompt answers through a text embedding model. That replaces the "prompt text overlap" 10% term. Optionally add photo embeddings for non-sensitive content signals (activities, pets, outdoors). Do **not** derive race, ethnicity or attractiveness features from faces; that creates legal (biometric) and discrimination risk.
- **Exact scoring versus HNSW:**
  - The hard prefilter (25–100 km radius, an age band, mutual gender preference, not seen) typically leaves hundreds to a few thousand candidates per viewer, even in big cities, until well past 1M MAU. Exact `<#>` dot products on those rows in SQL take milliseconds and avoid HNSW's well-known problem with selective filters.
  - Use HNSW only for (a) "global/travel mode" or wide-radius queries where pools are large, and (b) "more like this" lookups.
  - If HNSW is used with filters, check the pgvector version on Supabase for iterative index scans; see Gaps.
- **Training** happens offline in PyTorch, with nightly re-embedding of changed users. Writing 1M × 2 × 128-dimension vectors nightly is a few GB, which fits a 2XL/4XL instance comfortably.

**What to log (minimum event schema for recommendation and trust and safety)**
- `impression_served` (deck_id, position, score, model_version, exploration flag)
- `profile_viewed` (dwell ms, photos viewed, prompt expanded)
- `swipe` (action, latency since impression)
- `match_created`
- `message_sent` (with is_first, length, has_link/phone flags; no content into analytics)
- `reply_received`
- `unmatch`, `block`, `report` (reason)
- `date_confirmed` (self-report)
- `notification_sent`, `notification_opened`
- `paywall_viewed`, `purchase`
- `verification_started`, `verification_completed`

### Gaps
- No public 2024–2026 benchmark was found for *filtered* HNSW queries (geo plus age plus gender filters) on Supabase.
- Unverified background knowledge, not checked this session:
  - pgvector 0.7 added `halfvec`/`sparsevec`/binary quantization.
  - pgvector 0.8 (late 2024) added iterative index scans (`hnsw.iterative_scan`) to fix "overfiltering," where filtered HNSW queries return too few rows.
  - Confirm what pgvector version Supabase's Postgres 17 images ship.
- No published dating-specific data gives typical candidate-pool sizes per viewer; the "hundreds to a few thousand" estimate above is inferred.

---

## 3. Event analytics and experimentation: PostHog vs Amplitude vs Mixpanel vs Statsig vs GrowthBook, which funnels matter for dating, and feature flags

### Takeaway
For a two- to five-person team on Next.js and Supabase, **PostHog** (analytics plus flags plus experiments plus session replay in one tool, with generous free tiers) or **Statsig** (stronger statistics, 2M free events) are the cheapest credible options. GrowthBook is the warehouse-native option that can run directly on a Postgres replica. Amplitude and Mixpanel pricing could not be verified this session. Separately from any vendor, Kismet should keep its own canonical event table in Postgres for the ranking model (section 2).

### Cited Findings
- **PostHog, free tier.** 1 million free product/web analytics events per month and 1 million free feature-flag requests per month. Experiments are billed with feature flags and share the free tier. There are no per-seat charges, and unused allowance does not roll over. — [PostHog FAQ](https://posthog.com/faq); [PostHog feature flag pricing](https://posthog.com/feature-flags/pricing); [PostHog pricing](https://posthog.com/pricing)
- **PostHog, conflicting figures.** A PostHog trial page shows "first 100k events free," and per-event overage rates differ across sources ($0.005 down to $0.0015 tiers on one page; $0.000198/event after 1M per a third party). **Treat PostHog overage rates as unverified.** — [PostHog trial](https://posthog.com/trial/); [Orb pricing atlas](https://www.withorb.com/pricing-atlas/posthog)
- **PostHog, billing limits.** If a billing limit is hit, extra events are permanently dropped and feature flags return a default "quota limited" response. — [PostHog pricing](https://posthog.com/pricing)
- **Statsig, free tier.** The Developer tier includes 2M metered events per month (raised from 1M from July 1, 2024), unlimited flag and config checks, and 50k session replays per month. — [Statsig FAQ](https://statsig.com/faq/billing-usage-limits-statsig-free-tier); [Dupple](https://dupple.com/learn/statsig-pricing)
- **Statsig, Pro.** $150/month including 5M events and 100k replays, then **$0.05 per 1,000 events**. These tiers were reportedly unchanged between archived pages dated 2025-01-20 and 2025-11-03. Enterprise is quote-based. — [Dupple](https://dupple.com/learn/statsig-pricing)
- **Statsig, startups.** The startup program offers 1B events plus Enterprise features for 12 months. — [Statsig for Startups](https://statsig.com/startups)
- **Hinge's quality metric.** Hinge evaluated recommendation quality with a downstream "date" proxy (phone-number exchange), not likes. — [TechCrunch](https://techcrunch.com/?p=1668547)

### Inferences
- **Recommended stack.**
  - Use PostHog Cloud (US or EU) for product analytics, funnels, session replay on web, and feature flags.
  - Use PostHog experiments or GrowthBook for A/B tests.
  - Keep ranking experiments assigned **server-side in Postgres**, with a deterministic hash: `assignment = hash(user_id || experiment_salt) mod 100`, stored in an `experiment_assignments` table. Discovery SQL can then read the variant and `model_version` without a network call to a flag service.
- **Cost at about 150 events/MAU/month:**
  - 10k MAU ≈ 1.5M events: inside Statsig's free tier and near PostHog's free tier.
  - 100k MAU ≈ 15M events: Statsig ≈ $150 + 10,000k × $0.05/1k = **about $650/month**.
  - 1M MAU ≈ 150M events: Statsig list ≈ **about $7,400/month**, negotiable.
  - Arithmetic is from Statsig's published rate; event volume is an assumption.
- **Core dating funnel and health metrics:**
  1. **Activation:** signup → profile complete (3 or more approved photos, 1 or more prompt, location) → first 20 swipes → first match within 72 h. Kismet should treat "first match within 72 h" as its north-star activation metric.
  2. **Liquidity:** matches per DAU; percentage of active users receiving at least 1 like/day; inbound-like Gini coefficient (a fairness KPI, per the fairness literature); like→match rate by segment.
  3. **Conversation:** percentage of matches with a first message within 24 h; reply rate (the second party responds); percentage of conversations reaching 10 or more messages; ghosting rate; unmatch-within-24h rate.
  4. **Outcome:** self-reported "we met" or number exchange (Hinge's proxy).
  5. **Safety:** reports per 1k matches, percentage of reported accounts actioned, time-to-action, scam-report rate in first-week accounts.
  6. **Retention and revenue:** D1/D7/D30 retention, weekly resurrection, paywall view → purchase, subscription churn, involuntary churn (failed payments).
- **Guardrail metrics for ranking experiments:** reports per match, inbound-like concentration (Gini), and receiver-side reply rate. These are the congestion effects the 2602.19689 paper says naive optimization hides.
- **Feature flags:** wrap every ranking change, notification change and paywall change in a flag with a kill switch. Use percentage rollouts by `user_id` hash, and keep flags evaluated server-side so RLS-protected SQL stays deterministic.

### Gaps
- **Amplitude and Mixpanel pricing could not be verified** (search budget exhausted). Unverified background knowledge:
  - Mixpanel's free plan covers about 1M events per month, with Growth being pay-as-you-go beyond that.
  - Amplitude's Starter is free up to a monthly tracked-user cap, with a "Plus" tier starting at roughly $49/month.
  - Both should be checked on the vendor pricing pages.
- **GrowthBook pricing** (open-source self-host free; cloud per-seat Pro) was not verified. It supports warehouse-native analysis against Postgres; this is also background knowledge.
- **Statsig ownership.** Background knowledge, unverified this session: Statsig was acquired by OpenAI in September 2025. Check for roadmap or pricing changes before committing.
- No public benchmark data on dating-app funnel rates (match rate, reply rate) from Tinder, Hinge or Bumble was found.

---

## 4. Fraud, scam and bot detection: signals, vendors (Fingerprint, SEON, Sift, Arkose), romance-scam and pig-butchering patterns, and messaging rules

### Takeaway
Romance and investment scams are among the costliest fraud categories in the US, and dating apps are now under a federal duty: the Romance Scam Prevention Act, signed 2026-10-20, requires notifying users who interacted with accounts banned for fraud. Tinder made liveness "Face Check" mandatory for new US users in late 2025 and stores facial geometry to catch duplicates.

A small team should layer controls in this order:
1. Cheap device and IP signals (Fingerprint, from $99/month).
2. Mandatory selfie liveness.
3. In-database velocity and content rules.
4. A clean ban/notify pipeline.

Enterprise fraud suites (SEON from about $599–699/month; Sift and Arkose quote-only) can come later.

### Cited Findings
- **FTC 2024 fraud data.** Reported US fraud losses were more than **$12.5B** in 2024. Bank transfer/payment was the costliest payment method ($2B), then cryptocurrency ($1.4B). Investment-scam losses were **$5.7B**, up about $1B. — [FTC press release, March 2025](https://www.ftc.gov/news-events/news/press-releases/2025/03/new-ftc-data-show-big-jump-reported-losses-fraud-125-billion-2024)
- **Romance scams.** More than 64,000 romance-scam reports were made to the FTC in 2023, with **$1.14B** in losses. This is a secondary report of FTC data. — [Popular Science](https://www.popsci.com/technology/ftc-romance-scams-report/)
- **Crypto romance losses.** Per the FBI IC3, romance scams accounted for **$215.8M** in cryptocurrency-related losses in 2023. — [Invezz, 2025-02-14](https://invezz.com/news/2025/02/14/romance-scams-surge-as-fraudsters-exploit-love-and-cryptocurrency/)
- **CFTC guidance.** The CFTC publishes consumer guidance on romance frauds involving crypto and forex "investment" pitches; content was not retrieved. — [CFTC: Romance Frauds](https://www.cftc.gov/LearnAndProtect/RomanceFrauds)
- **Romance Scam Prevention Act (H.R. 2481): what it requires.** Signed 2026-10-20. Dating services must notify users who contacted an account banned for fraud. It is enforced by the FTC and state AGs, and complying services get a safe harbor from suits over the notices. It sets "one national standard" that pre-empts state laws on the subject. — [American Banker](https://www.americanbanker.com/news/new-law-requires-dating-apps-to-help-block-romance-scams); [ICIJ, 2026-10](https://www.icij.org/inside-icij/2026/10/new-us-law-requires-dating-apps-to-include-warnings-on-romance-scams/); [Global Dating Insights](https://www.globaldatinginsights.com/featured/trump-signs-romance-scam-prevention-act/)
- **Romance Scam Prevention Act: effective date and codification.** One tracker gives **20 October 2027** as the entry-into-force date, not independently confirmed. The provision is codified at 15 U.S.C. §45g. — [Digital Policy Alert](https://digitalpolicyalert.org/event/44862-president-signed-romance-scam-prevention-act-hb-2481); [15 U.S.C. §45g](https://uscode.house.gov/us/usc/t15/s45g/); [H.R. 2481 text](https://www.govinfo.gov/content/pkg/BILLS-119hr2481eh/html/BILLS-119hr2481eh.htm)
- **Romance Scam Prevention Act: limits.** Critics note it places no obligation on apps to remove fraudsters or prevent them joining. Match Group supports it. — [ICIJ](https://www.icij.org/inside-icij/2026/10/new-us-law-requires-dating-apps-to-include-warnings-on-romance-scams/); [American Banker](https://www.americanbanker.com/news/new-law-requires-dating-apps-to-help-block-romance-scams)
- **Tinder Face Check, rollout.** Mandatory for new users in California from mid-2025. — [Axios, 2025-06-30](https://www.axios.com/2025/06/30/tinder-face-check-safety) In October 2025 Match announced a US-wide rollout for new users, with Face Check then required in seven countries plus California. — [TechCrunch, 2025-10-22](https://techcrunch.com/2025/10/22/tinder-will-require-new-users-in-the-us-to-verify-their-identity-with-a-selfie); [9to5Mac, 2025-10-23](https://9to5mac.com/2025/10/23/mandatory-tinder-face-verification-starts-today-as-dating-apps-battle-scambots/)
- **Tinder Face Check, data handling.** Video selfies are deleted shortly after review. Facial geometry is stored to check profile photos and **detect duplicate accounts**. Users in required regions cannot delete verification data without deleting their account. — [Tinder Face Check FAQ](https://policies.tinder.com/faq-mandatory-liveness-check/intl/en)
- **Fingerprint, pricing.** The Pro Plus entry plan starts at **$99/month for 20,000 web+iOS identification requests** (plus 500k Android), with overage at **$4 per 1,000**. The free tier is 1,000 web+iOS calls/month. Only Identification API calls are billed; Server API calls are free. — [Fingerprint pricing](https://fingerprint.com/pricing/)
- **Fingerprint, legacy plans.** A third party lists a legacy Pro plan (500k calls, $2/1k overage). An older Fingerprint support article cites $200/month for 100k calls; it conflicts with the current page and is likely outdated. — [usagepricing.com](https://www.usagepricing.com/blueprint/fingerprint); [Fingerprint support](https://support.fingerprint.com/hc/en-us/articles/20691283117325-What-is-your-smallest-plan)
- **SEON.** Hybrid platform fee plus usage. The Starter plan is listed at **$699/month** (2,500 fraud checks, 10 users, 50 custom rules) by one aggregator and **$599/month** by another; the sources conflict. Premium is custom. The 2022 "forever free" 2,000-call plan has been replaced by a qualified trial. — [usagepricing.com](https://www.usagepricing.com/blueprint/seon); [HyperVerge](https://hyperverge.co/blog/seon-pricing/); [SEON pricing](https://seon.io/pricing/)
- **Existing Kismet controls.** Kismet already has a swipe burst rate limit ("bots swipe faster than thumbs"), daily like/superlike quotas, a signup rate limit, and a hashed banned-email list. — `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000700_discovery_matching.sql` (around lines 478–502); `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000400_profiles.sql` (around lines 8, 303–312)

### Inferences
- **Signals to compute, mostly in Postgres with pg_cron:**
  - **Account:** age of account; disposable or free-mail domain; phone carrier type (VoIP); signup IP is datacenter, VPN or Tor; IP country ≠ profile city country; timezone mismatch.
  - **Device:** Fingerprint `visitorId` shared with any banned account (strongest cheap signal); count of accounts per device or IP per 24 h.
  - **Behavioral:** right-swipe ratio above about 95% over the first 200 swipes; swipe inter-arrival time variance (bots are too regular); likes sent per hour; time from match to first message under 5 s; identical or near-identical first messages across many matches (use `pg_trgm` similarity over a hashed or normalized first-message table).
  - **Profile:** photo perceptual-hash collisions with other or banned accounts (and stock or celebrity images); face from liveness ≠ profile-photo faces; bio contains handles or links; very short "too good to be true" bios with model-grade photos.
- **Romance-scam and pig-butchering messaging patterns.** These are well known from consumer-protection guidance, but no single dating-specific primary source was retrieved:
  - Quick push off-platform ("add me on WhatsApp/Telegram/Line/Signal").
  - Claims of overseas work (military, oil rig, doctor abroad).
  - Talk of crypto, USDT, trading platforms, "my uncle's investment app," or gold/forex.
  - Requests for gift cards, money or a "small test deposit."
  - Love-bombing early.
  - Refusal to video-call.
- **Messaging rules for Kismet, to enforce server-side in a `messages` BEFORE INSERT trigger or an Edge Function:**
  1. In the first N messages of a match (or for unverified accounts), detect phone numbers, emails, URLs and messaging-app names. Soft-block with a user-facing warning ("Kismet will never ask you to move to another app…"), like Tinder's and Bumble's in-chat warnings, and record a `risk_event`.
  2. Run a keyword/regex lexicon for crypto and investment terms. On a hit, show an interstitial safety tip to the *recipient* and raise the sender's risk score.
  3. Rate-limit the number of new conversations started per hour for accounts under 7 days old.
  4. Score each account with a weighted rules score (risk_events over 7 days) and auto-shadow-restrict above a threshold, pending human review.
  5. Above a hard threshold, or on confirmed scam, ban. Then write a `fraud_bans` row and, per H.R. 2481, queue notices to every user who messaged or matched the banned account.
  - Note: messages are DMs. Keep the scanning server-side and minimal (regex plus a classifier score), and keep content out of analytics vendors.
- **Vendor sequencing.**
  - Under 10k MAU: Fingerprint ($99) plus mandatory liveness plus home-grown rules.
  - 10k–100k: add an LLM or classifier pass on reported conversations only.
  - Beyond that: consider SEON, Sift or Arkose (bot and credential-stuffing protection) once fraud losses or ops load justify $7k+ per year.
- **Ban evasion** relies on device ID, face template (if Kismet stores one, as Tinder does; that triggers biometric-privacy law, see section 6), payment fingerprint (Stripe card fingerprint), and phone number.

### Gaps
- **Sift** and **Arkose Labs** pricing was not found; both are believed, from background knowledge, to be quote-only enterprise contracts.
- No 2024 or 2025 FTC romance-scam-specific figure was retrieved; only 2023 FTC and 2023 IC3 crypto figures. Infosecurity Magazine and Comparitech cite "$697.3M lost by ~59,000 Americans" to romance scams, but **the year and agency could not be confirmed**. — [Infosecurity Magazine](https://www.infosecurity-magazine.com/news/romance-scams-cost-americans/); [Comparitech](https://comparitech.com/blog/vpn-privacy/romance-scams)
- The exact notice content, timing and record-keeping duties of 15 U.S.C. §45g were not read from statute text.

---

## 5. Content moderation: image APIs (Hive, Sightengine, AWS Rekognition, Google SafeSearch) with prices, text moderation (OpenAI, Perspective), review tooling and legal duties (CSAM/PhotoDNA/NCMEC, UK OSA, EU DSA)

### Takeaway
- **Images:** AWS Rekognition ($0.001/image for the first 1M) and Google SafeSearch ($1.50 per 1,000) are the cheapest pay-as-you-go options. Sightengine is the simplest flat-rate option ($29–399/month). Hive is the most dating-specific vendor but has no public price; third parties quote $3–6 per 1,000 images.
- **Text:** OpenAI's omni-moderation endpoint is **free**. **Do not adopt Perspective API**: it stopped accepting new requests after February 2026 and shuts down 2026-12-31.
- **CSAM:** PhotoDNA is free for vetted organizations. The REPORT Act (2024) widened mandatory NCMEC reporting and extended report preservation to 1 year.
- **UK:** dating services fall squarely in the Online Safety Act's scope.
- **EU:** micro and small enterprises are exempt from the DSA's transparency-database and transparency-report duties, but **not** from Article 17 statements of reasons.

### Cited Findings

**Image moderation**
- **Amazon Rekognition.** `DetectModerationLabels` is a "Group 2" image API at **$0.0010 per image for the first 1M images/month**, with lower tiers above that. The 2021 price cut set the lowest Group 2 tier at **$0.00025/image above 35M images/month**; current rates may differ. — [AWS Rekognition pricing](https://aws.amazon.com/rekognition/pricing/); [AWS What's New, 2021-11](https://aws.amazon.com/about-aws/whats-new/2021/11/amazon-rekognition-pricing-apis)
- **Google Cloud Vision SafeSearch.** First 1,000 units/month free; **$1.50 per 1,000** from 1,001 to 5M; **$0.60 per 1,000** above 5M. SafeSearch is **free when billed together with Label Detection** on the same image. — [Google Cloud Vision pricing](https://cloud.google.com/vision/pricing)
- **Sightengine** (official page plus aggregators; tier names vary):
  - Free: 2,000 operations/month (max 500/day).
  - **$29/month for 10,000 operations**.
  - **$99/month for 40,000**.
  - **$399/month for 200,000**.
  - Overage $0.002/operation ($0.0015 on the $399 tier).
  - Enterprise custom.
  - [Sightengine pricing](https://sightengine.com/pricing); [TrustRadius](https://www.trustradius.com/compare-products/sightengine)
- **Hive.** Hive's own page says "custom pricing." Third-party quotes conflict:
  - $6.00 per 1,000 image requests ($0.50 per 1,000 text). — [Fast.io review](https://fast.io/resources/hive-moderation-ai-detector-review-2026/)
  - $3.00 per 1,000 image requests ($1.50 per 1,000 text). — [Eden AI](https://www.edenai.co/post/content-moderation-apis-text-image-and-video-compared)
  - [Hive pricing](https://thehive.ai/pricing)

**Text moderation**
- **OpenAI moderation: price and inputs.** `omni-moderation-latest` accepts text and images (up to 20 MB), **the moderation endpoint is free**, and the default snapshot is `omni-moderation-2024-09-26`. — [OpenAI moderation guide](https://developers.openai.com/api/docs/guides/moderation); [model page](https://developers.openai.com/api/docs/models/omni-moderation-latest)
- **OpenAI moderation: image categories.** Images are scored only for violence, self-harm and sexual content (not sexual/minors). Hate, harassment, illicit and sexual/minors are text-only. Do not send suspected CSAM to it; approved organizations can use a separate OpenAI CSAM image classifier. — [OpenAI community announcement](https://community.openai.com/t/upgrading-the-moderation-api-with-a-new-multimodal-moderation-model/958187); [OpenAI moderation guide](https://developers.openai.com/api/docs/guides/moderation)
- **Perspective API (Google Jigsaw)** shuts down **2026-12-31** and stopped accepting new requests after February 2026. Jigsaw is offering no migration support. — [Perspective API](https://perspectiveapi.com/); [Stream blog](https://getstream.io/blog/perspective-api-alternative/)

**CSAM tooling and US law**
- **PhotoDNA Cloud Service.** Free for qualified organizations, subject to third-party vetting. Access is at Microsoft's discretion and can be throttled. There is no SLA or support. It is image-only. — [Microsoft PhotoDNA Cloud Service](https://www.microsoft.com/en-us/photodna/cloudservice); [PhotoDNA terms](https://www.microsoft.com/en-us/photodna/termsofuse)
- **Thorn Safer.** Pricing is contract-based and not public. — [AWS Marketplace: Safer](https://aws.amazon.com/marketplace/pp/prodview-dfwekn4bx4ake)
- **REPORT Act** (Pub. L. 118-59, signed 2024-05-07):
  - Extends the 18 U.S.C. §2258A(h) preservation period for CyberTipline report contents **from 90 days to 1 year**, with voluntary longer retention allowed.
  - Requires a preservation method within 1 year of enactment.
  - Adds **child sex trafficking and online enticement** to the crimes providers must report.
  - [Public Law 118-59](https://www.congress.gov/118/plaws/publ59/PLAW-118publ59.htm); [Thorn explainer](https://www.thorn.org/blog/the-report-act-explained/); [WSGR alert](https://wsgr.com/en/insights/new-minor-safety-obligations-for-online-services-report-act-expands-child-sexual-exploitation-reporting-requirements.html)

**UK Online Safety Act**
- Ofcom has a dedicated "Dating and social discovery" compliance page.
- From **25 July 2025**, all services that allow pornography, explicitly including **dating** services, must use **highly effective age assurance** so children cannot normally encounter it.
- The riskiest services must use highly effective age assurance to identify child users and protect them from other harmful content (suicide, self-harm, eating disorders).
- [Ofcom: Dating and social discovery](https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/dating-and-social-discovery-know-the-online-safety-risks-rules-and-how-to-comply); [Ofcom: age checks in force](https://www.ofcom.org.uk/online-safety/protecting-children/online-age-checks-must-be-in-force-from-tomorrow)

**EU Digital Services Act**
- **Transparency database:** online platforms must submit statements of reasons to the DSA Transparency Database, **except micro and small enterprises** (fewer than 50 staff, under the turnover/balance-sheet limits). — [DSA Transparency DB onboarding](https://transparency.dsa.ec.europa.eu/page/onboarding-documentation)
- **Article 17:** the duty to give users a statement of reasons when content is removed or restricted applies to **all hosting providers**. — [EC DSA Transparency DB FAQ](https://digital-strategy.ec.europa.eu/en/faqs/dsa-transparency-database-questions-and-answers)
- **Article 15:** annual transparency reports do not apply to micro and small enterprises that are not VLOPs. — [CRC Bulgaria](https://crc.bg/en/rubrics/826/exclusion-of-micro-and-small-enterprises); [Prighter](https://prighter.com/resources/dsa-reporting-obligations)

### Inferences
- **Pipeline for Kismet, which already has `photos.status='pending'` and an admin area.** On a Storage upload event (DB webhook via pg_net or an Edge Function):
  1. **Hash-match** against CSAM hash lists (PhotoDNA, once approved). On a match: quarantine, preserve, and report to NCMEC. Never show the image to moderators casually.
  2. **Nudity/violence classifier** (Rekognition or SafeSearch, about $0.001–0.0015/image). Auto-reject above a high threshold, auto-approve below a low one, and send the middle band to a human queue.
  3. **Face present plus face-match** against the liveness selfie (section 6). Require at least one photo whose face matches.
  4. Run OCR or text detection on images to catch handles and phone numbers in photos, a scam vector.
  5. Text (bio, prompts, reported messages) goes through OpenAI omni-moderation (free) plus the scam lexicon from section 4.
- **Cost of image moderation**, assuming 6 photos per new user and new users at 25% of MAU per month:
  - 10k MAU ≈ 15k images ≈ $15 (Rekognition) / $21 (SafeSearch) / $29–39 (Sightengine).
  - 100k MAU ≈ 150k images ≈ $150 / $225 / $399.
  - 1M MAU ≈ 1.5M images ≈ $1.3–1.5k (Rekognition) / $2.25k (SafeSearch).
- **Human review tooling: build it in-house first.** A `moderation_queue` table holds (item_type, item_id, model_scores, priority, assigned_to, decision, reason_code, decided_at). Priority ordering puts reports with scam keywords and accounts under 7 days first. Keep blur-by-default for nudity, keyboard shortcuts, and a "statement of reasons" template per reason code, because DSA Article 17 requires one even for small enterprises. Store decision logs; they double as training labels.
- **Legal to-do list:**
  - **US.** Register with NCMEC's CyberTipline before launch. Implement 1-year preservation of reported material. Apply for PhotoDNA. Add the H.R. 2481 fraud-ban notification flow (before about October 2027). Add state-law safety notices (section 6).
  - **UK (if launching).** Do an illegal-content risk assessment and a children's-access assessment. Use highly effective age assurance, since dating is high-risk and some users share explicit images. Provide user reporting and complaints routes.
  - **EU (if launching).** Article 16 notice-and-action, Article 17 statements of reasons, a single point of contact, and terms that explain moderation. Small-enterprise exemptions cover the transparency DB and reports only.

### Gaps
- Hive's actual list price and its dating-specific models (for example, unsolicited-nudity detection in chat) were not verified.
- Cloudflare's free CSAM Scanning Tool (background knowledge: free for Cloudflare customers, fuzzy-hash matching on cached images) was **not verified**. It would only apply if images are served through Cloudflare.
- Dedicated trust-and-safety review tooling vendors (for example Cinder, Checkstep, Tremau, Hive's moderation dashboard) were not researched (search budget exhausted).
- No NCMEC-published registration or reporting procedure page was retrieved.
- The exact UK OSA risk category Ofcom assigns dating services, and fees or thresholds, were not retrieved.

---

## 6. Identity and age verification: vendors and prices (Persona, Veriff, Yoti, AWS Face Liveness, Incode) and age-assurance laws for dating apps in 2025–2026

### Takeaway
The market has converged on **mandatory selfie liveness** for every user (Tinder Face Check). Document ID checks are reserved for flagged users or regulated jurisdictions.

- **Published ID-verification prices** run from about $0.80–1.89 per check (Veriff self-serve, $49–209/month minimums). Persona starts at about $250/month with a reported median spend of about $30k/year. Yoti does not publish prices.
- **Doing a full ID check on every new user is expensive at scale:** at 100k MAU it costs tens of thousands of dollars a month. Liveness-only for everyone, plus ID-doc checks for risk-flagged users, is the economical design.
- **Law:** UK OSA (from 2025-07-25) requires highly effective age assurance for dating services that allow porn or are high-risk, and Ofcom says age inference does not qualify. In the US, app-store age-signal laws (Texas enforceable since a 2026-05-28 stay; Utah and Louisiana amended in 2026; Alabama from 2027-01-01) create developer duties for native apps. Several states impose dating-specific safety-notice laws.

### Cited Findings
- **Persona.** "Essential" is about **$250/month on a 12-month term**. Per-verification rates are volume-based and not published; Growth and Enterprise are sales-quoted. Vendr reports a **median of $30,000/year** (54 purchases). A competitor says Persona bills only successful verifications; this was not confirmed on Persona's site. — [Persona pricing](https://withpersona.com/pricing); [Vendr: Persona](https://www.vendr.com/marketplace/persona); [Didit vs Persona](https://didit.me/blog/didit-vs-persona-differences/)
- **Veriff, official.** Self-serve plans start at **$0.80 per verification**. At 5,000+ verifications/month an Enterprise plan gives lower prices. Only decisions are billed, not retries. There is a 15-day free trial. — [Veriff self-serve plans](https://www.veriff.com/plans/self-serve)
- **Veriff, third-party tier detail.** Essential **$0.80** (minimum $49/month), Plus **$1.39** (minimum $99), Premium **$1.89** (minimum $209). An older press release shows flat $49/$199/$299 plans and appears outdated. — [usagepricing.com: Veriff](https://www.usagepricing.com/blueprint/veriff)
- **Yoti.** Does not publish per-check prices for age verification or facial age estimation; pricing is set in an order form. — [FitGap](https://us.fitgap.com/products/006203/yoti-age-verification); [Didit vs Yoti](https://didit.me/blog/didit-vs-yoti/) Yoti publishes accuracy white papers on facial age estimation (latest July 2025). — [Yoti Age Estimation White Paper, July 2025](https://www.yoti.com/wp-content/uploads/2025/07/Yoti-Age-Estimation-White-Paper-July-2025-PUBLIC-v1.pdf)
- **Didit (a competitor, so a vendor claim).** Lists **$0.33 per full ID check** and **$0.10 per age estimation** with passive liveness. It notes that a model age estimate is not legal proof of age and borderline faces need a document fallback. — [Didit: age assurance vs verification](https://didit.me/blog/age-assurance-vs-age-verification/); [Didit vs Persona](https://didit.me/blog/didit-vs-persona-differences/)
- **AWS Rekognition Face Liveness** is a streaming, session-based API (`StartFaceLivenessSession`). It is billed per session, and each retry counts as a new session. **The per-session dollar price was not confirmed** in this session. — [AWS Rekognition pricing](https://aws.amazon.com/rekognition/pricing/); [ActivePieces: Rekognition pricing 2026](https://www.activepieces.com/blog/aws-rekognition-pricing-cost-per-feature-2026)
- **Tinder Face Check** (liveness video selfie plus face match to profile photos plus duplicate detection):
  - Mandatory for new users in California from mid-2025, then across the US from October 2025.
  - Phased "where local regulations permit."
  - Early markets were reported as Colombia and Canada, with Australia, India and parts of Southeast Asia also mentioned. Country counts differ across reports.
  - [Axios](https://www.axios.com/2025/06/30/tinder-face-check-safety); [TechCrunch](https://techcrunch.com/2025/10/22/tinder-will-require-new-users-in-the-us-to-verify-their-identity-with-a-selfie); [Tinder FAQ](https://policies.tinder.com/faq-mandatory-liveness-check/intl/en)
- **UK OSA.** From 2025-07-25, age assurance (verification, estimation or both) must be "highly effective" at determining whether a user is under 18. Ofcom has ruled out **age inference** as highly effective. — [Ofcom](https://www.ofcom.org.uk/online-safety/protecting-children/online-age-checks-must-be-in-force-from-tomorrow); [Ofcom dating guidance](https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/dating-and-social-discovery-know-the-online-safety-risks-rules-and-how-to-comply)
- **Ofcom enforcement data.** Ofcom reported that **over one in ten 15–17-year-olds** were still using three of the most-used dating apps in December 2025 despite age checks, and that many dating services have since improved their age assurance. — [Ofcom: Use of Age Assurance Report 2026](https://www.ofcom.org.uk/online-safety/protecting-children/use-of-age-assurance-report-2026); [Ofcom: "job not done"](https://www.ofcom.org.uk/online-safety/protecting-children/age-checks-helping-make-online-experiences-safer-for-uk-children-but-job-not-done-and-tech-industry-must-act-to-strengthen-protections)
- **US App Store Accountability Acts:**
  - **Developer duties:** request and receive age-band and consent signals from app stores, use them to manage minors' access, and restrict use of that data (Texas: compliance use only, then delete; Utah's 2026 amendments bar commercial use).
  - **Texas status:** a Fifth Circuit stay on **2026-05-28** lifted the injunction, so Texas is enforceable.
  - **Safe harbor:** Texas and Utah offer a reliance safe harbor; Louisiana rejects one. Utah and Louisiana let developers ask stores to block minors entirely.
  - **Penalties:** Texas and Louisiana $10,000 per violation; Utah up to $2,000.
  - **Alabama:** a similar law takes effect **2027-01-01**.
  - **COPPA:** "under 13" signals may trigger COPPA duties.
  - [Wiley alert](https://www.wiley.law/alert-Key-Developments-With-State-App-Store-Accountability-Acts-as-Texas-Act-Takes-Effect); [FPF comparison](https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/); [Venable, 2025-12](https://www.venable.com/insights/publications/2025/12/new-app-developer-compliance-requirements)
- **US state dating-specific laws:**
  - **Utah Online Dating Safety Act:** safety-awareness notification to members. — [Utah Code 13-67](https://le.utah.gov/xcode/Title13/Chapter67/C13-67_2023050320240101.pdf)
  - **Texas Bus. & Com. Code ch. 106:** providers that don't run criminal background checks must say so in bold capitals of at least 12-point type. — [Texas BC ch. 106](https://statutes.capitol.texas.gov/Docs/BC/htm/BC.106.htm)
  - **Connecticut (from 2024-01-01):** safety advice including romance-scam alerts and reporting procedures. — [The Star / Reuters, 2024-01-08](https://www.thestar.com.my/tech/tech-news/2024/01/08/new-us-state-law-seeks-to-curb-dating-site-dangers-after-murder-of-woman)
  - **Colorado Online Dating Services Safety Act:** safety policy required by 2025-01-01; AG rules were proposed 2025-10-09, with a February 2026 final-draft document. — [Colorado AG](https://coag.gov/dating-safety/); [CO AG final draft rules, 2026-02-04](https://coag.gov/app/uploads/2026/02/2026.2.4-Online-Dating-Safety-Rules-FINAL-DRAFT.pdf)
  - **California SB 1390** (mandatory background checks) appears stalled. — [CalMatters Digital Democracy](https://calmatters.digitaldemocracy.org/bills/ca_202520260sb1390)
  - **Pre-emption:** the federal Romance Scam Prevention Act pre-empts state laws on the *same subject* (fraud-ban notices). — [American Banker](https://www.americanbanker.com/news/new-law-requires-dating-apps-to-help-block-romance-scams)

### Inferences
- **Verification design for Kismet:**
  - **Tier 1, all users:** a selfie liveness check at onboarding, matched to profile photos, giving a "Verified" badge. Make it required to send messages, mirroring Tinder Face Check's direction.
  - **Tier 2, risk-flagged users, UK users (OSA), and users whose estimated age is under 25:** document ID check plus face match (Veriff self-serve at about $0.80–1.39, or a quote from Persona or Incode).
- **Per-user cost of full ID checks for every new user** (new users = 25% of MAU per month): at 10k MAU, 2.5k × $0.80 ≈ $2,000/month. At 100k MAU, about **$20k/month**. At 1M MAU, about **$200k/month** at list price. Liveness-only is likely one to two orders of magnitude cheaper per check (see the AWS gap below).
- **Biometric-privacy exposure.** Storing face templates for duplicate detection, as Tinder does, brings in biometric laws: Illinois BIPA (written consent, retention schedule) and Texas CUBI, plus GDPR special-category data in the EU and UK. Use a vendor that keeps the templates, or store only vendor-side IDs, and publish a retention policy. This is background knowledge; the statutes were not retrieved this session.
- **App-store age signals** matter only if Kismet ships native iOS or Android apps. A web PWA does not receive them, but UK OSA and state dating laws still apply to the web app.
- **Compliance UI checklist:** a safety-awareness notice in Utah, Connecticut and Colorado style; the Texas background-check disclosure banner on the website; romance-scam warnings in chat; reporting procedures in-app.

### Gaps
- **AWS Face Liveness price** not verified. Unverified background knowledge: about **$0.015 per check** for the first tier. Check the AWS pricing page.
- **Incode** pricing not found; believed to be quote-only.
- No source was retrieved on whether any US state law (as opposed to app-store laws) specifically mandates age *verification* for dating apps. The 2025–2026 laws found are app-store-level or porn-specific.
- Australia's Online Dating Industry Code and Australia's under-16 social media minimum age (believed from background knowledge to exclude dating apps, which are 18+) were **not researched** for lack of search budget.

---

## 7. Push and email notifications: web push on iOS PWAs (since iOS 16.4) and its limits, OneSignal vs native VAPID, and notification strategies that lift retention without spam

### Takeaway
On iOS, web push works **only for Home Screen-installed web apps** (iOS/iPadOS 16.4+). The permission prompt must follow a user gesture, and a "Don't Allow" cannot be re-prompted. iOS 18.4 added Declarative Web Push, which removes the service-worker dependency for showing notifications, and iOS 26 opens every Home Screen site as a web app by default.

Given these limits, Kismet should treat push as a bonus channel on iOS and use **email as the reliable fallback**. Native VAPID web push from Supabase/Vercel is free and sufficient. OneSignal is mainly worth it for segmentation and analytics UI; its price was not verified.

### Cited Findings
- **iOS 16.4 web push.** WebKit's announcement says Home Screen web apps can request push permission **only in response to direct user interaction**. — [WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/?p=13878)
- **Install requirement and missing APIs.** Web push only works if the web app is installed to the Home Screen; it is not available in Safari or other browsers. iOS does not support Background Sync, Periodic Background Sync or Background Fetch. — [firt.dev iOS PWA compatibility notes](https://firt.dev/notes/pwa-ios/)
- **Denied permission is permanent.** If the user taps "Don't Allow," iOS does not show the system prompt again for that web app. — [OneSignal: Web push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios)
- **iOS 26.** Every site added to the Home Screen opens as a web app by default. — [OneSignal: Web push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios)
- **Declarative Web Push.** Lets developers subscribe and show user-visible notifications **without requiring an installed service worker**; the only JavaScript needed is to get the subscription. — [WebKit: Meet Declarative Web Push](https://webkit.org/?p=16535); [WWDC25 session 235](https://developer.apple.com/videos/play/wwdc2025/235)
- **Declarative Web Push availability.** Shipped in iOS 18.4 (March 2025) and works in installed Home Screen web apps on iOS/iPadOS 18.4+. — [Progressier](https://progressier.com/pwa-capabilities/declarative-web-push)
- **Analyst view.** Forrester argues installed web apps are "still second class" relative to native apps. — [Forrester](https://www.forrester.com/blogs/web-push-comes-to-ios-but-web-apps-are-still-second-class/)

### Inferences
- **Native VAPID architecture (cost about $0):**
  1. Store subscriptions in `push_subscriptions(user_id, endpoint, p256dh, auth, ua, created_at, last_success_at)`.
  2. Send from a Supabase Edge Function or a Vercel route using the `web-push` library and VAPID keys.
  3. Trigger on `notifications` inserts (Kismet already has a `notifications` table plus email queue) via a pg_net webhook. Batch with a pg_cron job every minute.
  4. Delete subscriptions on 404/410 responses.
  5. Use a Declarative-Web-Push-compatible JSON payload for iOS 18.4+, keeping the service-worker path for Android and desktop.
- **Choosing OneSignal versus native:** OneSignal adds cross-channel segmentation, A/B testing of copy, a delivery dashboard, and native SDKs if Kismet later ships Capacitor or React Native apps. With native VAPID, Kismet owns the data and pays nothing.
- **Permission UX for iOS:**
  1. Show an install prompt (custom "Add to Home Screen" sheet with instructions) after the user's first match, not at signup.
  2. Inside the installed app, use a soft pre-prompt ("Get notified when Sam replies?"). Only after the user taps yes, call the system prompt, because a denial is permanent.
- **Notifications that lift retention without spam:**
  - **Transactional, always on:** new match, new message (collapsed per conversation), and "your turn" reminder after 24 h if the user owes a reply (like Hinge's "Your Turn").
  - **Aggregated:** "You have 5 new likes", sent at most once per day at the user's local peak time, never per like. Free users' likes are blurred, which is the upsell (Kismet already returns blur data URLs for likes).
  - **Fresh profiles:** a weekly or daily "Most Compatible"-style pick, at most one per day.
  - **Lapsed users:** email at D3, D7, D14 with real content (new profiles nearby, a pending like count). Stop after 3 unopened.
  - **Global caps:** at most 3 non-message pushes per day, quiet hours 22:00–08:00 local time, and frequency capping and holdout groups via feature flags. Measure lift against a 5–10% holdout and track push disable rate and uninstall/unsubscribe as guardrails.
- **Email is the dependable channel for iOS users who never install the PWA.** Kismet already queues email notifications (`notifications_email_queue_idx`).

### Gaps
- **OneSignal pricing** not verified. Unverified background knowledge: free plan with unlimited mobile push and a large free web-push allowance; paid Growth plan starting at about $19/month plus per-subscriber or per-MAU fees.
- No source was retrieved on iOS web push delivery reliability, payload limits, or whether the EU (DMA) treatment of Home Screen web apps still differs. Background knowledge: Apple reversed its plan to remove EU Home Screen web apps in iOS 17.4 (March 2024); unverified here.
- Email provider pricing (Resend, Postmark, SES) was not researched.

---

## 8. Scaling Supabase/Postgres for discovery: query patterns, indexes (GiST/PostGIS), candidate-pool caching, Realtime limits, Supavisor pooling, read replicas, when to move recommendation off Postgres, and costs at 10k / 100k / 1M MAU

### Takeaway
Postgres on Supabase can carry Kismet's discovery to roughly the low hundreds of thousands of MAU if three things change:
- discovery reads come from a **precomputed per-user candidate pool**, not a full query on every request;
- the `swipes` "seen" check is kept bounded (partitioning plus a recent-seen set);
- heavy reads go to a replica.

The hard ceilings are:
- **Realtime**: 500 concurrent connections on Pro with the spend cap on, 10,000 on Pro without the cap or on Team.
- **Auth MAU cost** at 1M MAU: about $2.9k/month in overage at $0.00325/MAU.
- **Photo egress**, which should go through a CDN.

Recommendation scoring should move off Postgres, to a separate service or vector or search engine, when per-request ML inference or very large candidate pools become the bottleneck. That is likely around 0.5–1M MAU or at multi-metro scale.

### Cited Findings
- **Supabase Pro plan quotas** (official billing docs):
  - **$25/month**, including **100,000 MAU** (then **$0.00325/MAU**), **8 GB** database (then **$0.125/GB**), and **250 GB egress** (then **$0.09/GB**).
  - Cached egress has its own allowance, with overage at $0.03/GB.
  - Egress is one org-wide pool covering Storage, Realtime, Auth, Functions, Supavisor and Database.
  - The spend cap is on by default.
  - Some older or third-party pages say 50k MAU; current docs say 100k.
  - [Supabase: About billing](https://supabase.com/docs/guides/platform/billing-on-supabase); [Supabase pricing](https://supabase.com/pricing)
- **Supabase compute credits.** Pro includes **$10/month of compute credit**, which covers one Micro instance. Compute is billed per project. Supabase's worked example: two Micro projects cost $25 + $10 + $10 − $10 = $35/month. — [Supabase: About billing](https://supabase.com/docs/guides/platform/billing-on-supabase)
- **Compute ladder (USD/month)** from third-party guides; the official table could not be fetched, and sources conflict for Medium and Large connection counts:

  | Size | Price | Memory / CPU | Direct / pooler connections |
  |---|---|---|---|
  | Micro | $10 | 1 GB | 60 / 200 |
  | Small | $15 | 2 GB | 90 / 400 |
  | Medium | $60 | 4 GB | 120 / 600 |
  | Large | $110 | 8 GB, 2 dedicated vCPU | 160 / 800 |
  | XL | $210 | 16 GB, 4 vCPU | 240 / 1,000 |
  | 2XL | $410 | 32 GB, 8 vCPU | 380 / 1,500 |
  | 4XL | $960 | 64 GB, 16 vCPU | 480 / 3,000 |

  Larger sizes are reported at 8XL ≈ $1,870, 12XL ≈ $2,800, up to about $3,730 for 64 vCPU. — [SupaHost compute guide](https://supahost.app/guides/supabase-compute-sizes); [PutThrough](https://www.putthrough.com/blog/supabase-pricing); [Supabase compute docs](https://supabase.com/docs/guides/platform/compute-and-disk)
- **Supabase Team plan** is listed at **$599/month**, from a third-party title; details unverified. — [Fastero](https://fastero.com/blog/supabase-pricing)
- **Supavisor limits.** Pooler client connections are capped by compute size. Direct connections plus pooler backend connections must stay under Postgres `max_connections`, and Supabase advises staying below the maximum. Supabase raised Supavisor client limits for Small through XL without changing prices. — [Supabase: Connection pooling and limits](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits); [Supabase changelog 22457](https://supabase.com/changelog/22457-increased-supavisor-client-connection-limits-across-paid-plans.md)
- **Supabase Realtime limits** (official):

  | Plan | Concurrent connections | Messages/s | Presence msgs/s | Channel joins/s |
  |---|---|---|---|---|
  | Free | 200 | 100 | 20 | 100 |
  | Pro | 500 | 500 | 50 | 500 |
  | Pro (no spend cap) / Team | 10,000 | 2,500 | 1,000 | 2,500 |
  | Enterprise | 10,000+ | 2,500+ | 1,000+ | 2,500+ |

  - Up to 100 channels per connection.
  - Clients that exceed message limits are disconnected, and supabase-js reconnects automatically.
  - Limits are editable only when the spend cap is disabled.
  - Peak-connection overage is billed per 1,000 above quota.
  - [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits); [Realtime pricing](https://supabase.com/docs/guides/realtime/pricing.md)
- **Read replicas** are listed among Supabase's scaling options for read operations and resiliency; pricing was not captured. — [Supabase: About billing](https://supabase.com/docs/guides/platform/billing-on-supabase)
- **Tinder's scale for comparison.** Its pipeline narrows "tens of millions" of potential matches to about 1,000 per request on Elasticsearch. — [Elastic: Tinder](https://www.elastic.co/customers/tinder)
- **Kismet's current query shape.** Per-request `st_dwithin` on a partial GiST index; correlated `not exists` anti-joins on `swipes` (two of them) and blocks per candidate; `exists` on photos; then `private.compat` and `profile_card` JSON building per candidate. — `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000700_discovery_matching.sql`

### Inferences

**Query and index plan, in order of impact**
1. **Precomputed candidate pools.**
   - A `discovery_pool(viewer_id, candidate_id, score, reason, computed_at)` table, refreshed by pg_cron in batches. Do active viewers every 15–60 minutes, and on demand when the pool drops below about 50.
   - The request path becomes `select … from discovery_pool where viewer_id = $1 and candidate_id not in (recent swipes) order by score desc limit 20`, which is O(1) per request.
   - This also gives a natural place to apply exposure caps and exploration slots globally, across viewers, instead of per request.
2. **Geo plus age prefilter.**
   - Add a composite partial index for the common filter, for example a GiST index on `(location)` with `btree_gist` including `gender` and `birthdate`, or bucket users by `geohash`/H3 cell plus age band and prefilter by `cell = any(neighbor_cells)`.
   - With city-centroid locations (as the brief says Kismet uses), many users share the identical point, so a simple `(city_id, gender, birthdate)` B-tree may beat GiST outright.
3. **Swipes growth.** At 1M MAU with about 35% DAU and about 60 swipes/day, that is about 21M swipe rows per day and about 630M per month.
   - Partition `swipes` by month (declarative partitioning; pg_partman if available).
   - Keep a compact "seen" structure for the anti-join: either a `seen_pairs` table only for the last 90 days, or a per-user roaring-bitmap or Bloom filter stored in a `bytea` column or Redis.
   - Archive older partitions to cold storage (Parquet in S3/R2) for model training.
4. **Read replica for analytics and model training.** Run nightly feature extraction and offline training queries on the replica. Never run them on the primary.
5. **Realtime.** Subscribe only on the open chat screen, use one channel per user (not per match), and send typing and presence via Broadcast rather than Postgres Changes.
   - Concurrent estimate: 1M MAU × 35% DAU × about 8% concurrent at peak ≈ **28k concurrent**, which exceeds the 10k Pro-no-cap/Team limit. Plan for Enterprise, or move chat transport to a dedicated provider (Ably, Pusher, Stream) at about 300k+ MAU.
   - At 10k MAU about 280 concurrent fits Pro (500). At 100k MAU about 2.8k needs the spend cap off.
6. **Connection pooling.** All serverless Next.js routes on Vercel must use the Supavisor transaction-mode pooler (port 6543) or the Supabase Data API. Long-running jobs (training, export) use direct connections to the replica.
7. **When to move recommendation off Postgres:**
   - p95 pool-refresh time per metro exceeds the refresh interval;
   - the model needs neural inference per pair (two-tower re-ranking with cross features or a transformer) that SQL can't run;
   - candidate pools in dense metros exceed about 10k per viewer, making exact scoring too slow;
   - write amplification from swipe-driven feature updates dominates primary CPU.
   - Next step: a small Python or Go "ranker" service (Fly.io, Railway, Modal) that reads features from a replica or a Redis feature cache and writes pools back. Later, a search or vector engine (OpenSearch/Elastic as Tinder uses, Vespa, or Qdrant) for retrieval.

**Monthly cost estimates (inference; list prices; assumptions: DAU/MAU 35%, 6 photos per user, 25% new users per month, about 150 analytics events/MAU)**

| Line item | 10k MAU | 100k MAU | 1M MAU |
|---|---|---|---|
| Supabase plan | Pro $25 | Pro $25 (or Team $599) | Team $599 or Enterprise |
| Auth MAU overage ($0.00325/MAU above 100k) | $0 | $0 | **≈ $2,925** |
| Primary compute | Small–Medium ≈ $15–60 (less $10 credit) | Large–XL ≈ $110–210 | 4XL ≈ $960 (or 8XL ≈ $1,870) |
| Read replica(s) | none | 1 × Large ≈ $110 (assumed priced like compute; unverified) | 2 × 4XL ≈ $1,900 (unverified) |
| Egress (photos via CDN recommended) | within 250 GB | ≈ 1–3 TB → ≈ $70–250 at $0.09/GB | ≈ 10–30 TB → move images to a CDN or R2; ≈ $900–2,700 if left on Supabase |
| Realtime | within Pro | spend cap off; peak overage | over 10k limit → Enterprise or a dedicated provider |
| Image moderation (Rekognition) | ≈ $15 | ≈ $150 | ≈ $1.3–1.5k |
| Text moderation (OpenAI) | $0 | $0 | $0 |
| Selfie liveness for new users (AWS, about $0.015 unverified) | ≈ $40 | ≈ $375 | ≈ $3,750 |
| Device fingerprinting (Fingerprint, about 1–2 calls per new or risky session) | $99 | ≈ $600–900 | ≈ $8k list (negotiate) |
| Analytics/experiments (Statsig list) | $0 | ≈ $650 | ≈ $7,400 list (negotiate or self-host) |
| Push (native VAPID) | $0 | $0 | $0 |
| **Rough total** | **≈ $200–300** | **≈ $2–3k** | **≈ $25–35k** (before negotiation) |

These are planning numbers, not quotes. The 1M-MAU total is dominated by fingerprinting, analytics and Auth MAU, all of which are negotiable or replaceable (self-hosted analytics, risk-based fingerprinting only on suspicious sessions).

### Gaps
- Supabase's official compute and replica pricing tables could not be fetched. The compute ladder comes from third-party guides that conflict on Medium and Large connection counts.
- **Read replica pricing**, Realtime per-1,000-peak-connection overage price, Realtime message overage, Storage per-GB price and image-transformation pricing were not verified. Unverified background knowledge: Realtime overage about $10 per 1,000 peak connections and about $2.50 per 1M messages; Storage includes 100 GB on Pro, then about $0.021/GB.
- No public benchmark was found for PostGIS `st_dwithin` plus multi-filter discovery queries at 1M+ profiles on Supabase.
- Whether `pg_partman` and `roaringbitmap` extensions are available on Supabase Postgres 17 was not verified.

---

## 9. Payments infrastructure: Stripe Billing for subscriptions plus consumables, dunning, Stripe Tax, and web-to-app after the 2025 anti-steering ruling

### Takeaway
Because Kismet is a web app (Next.js PWA) selling through Stripe, Apple's in-app purchase rules don't apply unless Kismet ships a native iOS app.

If it does ship one, the US situation in 2025–2026 is:
- **2025-04-30:** the district court barred Apple from charging its 27% fee on link-outs and from restricting external purchase links.
- **2025-12-11:** the Ninth Circuit modified that order. Apple may charge a "reasonable," court-determined commission on linked-out purchases and may stop external links being more prominent than IAP. The commission amount is still to be set on remand.

Stripe Billing and Stripe Tax pricing could not be verified this session.

### Cited Findings
- **April 2025 order.** On 2025-04-30 the court found Apple violated the 2021 anti-steering injunction. It enjoined Apple's 27% fee on external purchases and its restrictions on external links. — [MacRumors, 2025-04-30](https://www.macrumors.com/2025/04/30/apple-app-store-anti-steering-injunction-violation)
- **December 2025 appeal.** On 2025-12-11 the US Court of Appeals ruled that Apple may collect a reasonable commission on purchases made through external links in iOS apps. It may also restrict developers from making external links more prominent than IAP options. The appeals court suggested the district court calculate the commission from the costs of coordinating external links plus "some compensation" for Apple's intellectual property. — [MacRumors, 2025-12-11](https://www.macrumors.com/2025/12/11/APPLE-APP-STORE-FEES-EXTERNAL-PAYMENT-LINKS/); [9to5Mac, 2025-12-11](https://9to5mac.com/2025/12/11/apple-defeats-ban-on-charging-commission-on-linked-out-purchases-from-ios-apps/)
- **Kismet's current setup.** Kismet already has a `subscriptions` table and premium entitlements (daily like and superlike limits, boosts, premium dealbreaker filters) enforced in SQL. — `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000500_social.sql` (line 169); `/home/user/Drop-ship-/kismet/supabase/migrations/20261202000700_discovery_matching.sql` (`get_entitlements`, `activate_boost`)

### Inferences
- **Stripe architecture:**
  1. **Subscriptions** use Stripe Billing Products and Prices (monthly, 3-month, 6-month intervals; dating apps typically discount longer terms). Use Checkout in `subscription` mode and the Customer Portal for plan changes and cancellation.
  2. **Consumables** (boosts, superlike packs, "roses") use Checkout in `payment` mode with one-time Prices. On `checkout.session.completed`, the webhook inserts into a `credits_ledger(user_id, sku, delta, source_event_id unique)` table. Spends are decremented in SQL. Use idempotency through the unique Stripe event ID.
  3. **Entitlements** are the single source of truth in Postgres, written only by the webhook handler (Edge Function or Vercel route) with the service role and read through RLS. Never trust the client.
  4. **Dunning:** enable Smart Retries, card automatic updates, failed-payment emails and a grace period (for example, keep premium for 7 days in `past_due`). Track involuntary churn as a separate KPI.
  5. **Tax:** VAT and GST on B2C digital services apply from the first sale in the EU and UK for non-resident sellers (background knowledge). Stripe Tax automates calculation and collection. Registration and filing remain Kismet's responsibility, or use a merchant-of-record such as Paddle or Lemon Squeezy to offload them.
- **If Kismet ships native apps:**
  - The US storefront can link out to web checkout. The commission for now is pending a court-determined rate, so build so the link-out can be toggled per storefront.
  - Elsewhere, IAP is still required except under specific regimes (EU DMA alternative terms; Japan; the Netherlands dating-app order). All of these are background knowledge, unverified this session.
  - Web-purchased entitlements carry over via account login. Present "manage subscription" only on web.
- **Pricing and packaging** (premium filters as dealbreakers, see-who-liked-you, boosts) is already modeled in SQL. Paywall experiments should run through the flagging system in section 3.

### Gaps
- **Stripe Billing, Stripe Tax and Smart Retries pricing and performance were not verified** (search budget exhausted). Unverified background knowledge:
  - Stripe Billing pay-as-you-go about 0.7% of billing volume.
  - Stripe Tax about 0.5% per transaction where registered.
  - US card processing 2.9% + $0.30.
  - Stripe claims Smart Retries recovers a meaningful share of failed payments.
- Apple's post-April-2025 US App Review Guideline text (3.1.1/3.1.3 link-out wording), Google Play's US changes after Epic v. Google (effective late 2025), and Match Group's reported web-payment migration savings were **not verified**.
- No source was retrieved on chargeback and fraud patterns specific to dating subscriptions (for example, card testing via low-price consumables). Use Stripe Radar rules as the default mitigation; this is an inference.
