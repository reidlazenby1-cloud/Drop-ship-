# Dating app features that drive retention, match quality and willingness to pay (2024–2026)

Research date: 2026-12-05. Scope: an evidence catalog for Kismet (Next.js + Supabase + Stripe web/PWA; intention-first profiles, 0–100 "Same Page" score, swipe and grid views, likes with comments, realtime chat, Kismet Plus, report/block, photo moderation, filtered first messages).

**How to read the evidence labels in these notes**
- **[Measured, company]**: a number from a company's own test, filing or press release. These are not independently audited. Match Group numbers from earnings materials carry more weight than newsroom numbers, because they are filed with the SEC.
- **[Measured, independent]**: a peer-reviewed or randomized study run outside the company's marketing.
- **[Survey]**: self-reported opinion.
- **[Claim / secondary]**: a number repeated by blogs or trade sites that I could not trace to a primary source. Treat it as unverified.

**Method limits:** I could not open SEC.gov or tinderpressroom.com directly because the session's network blocked them. Figures from Match Group filings come from search-engine extracts of those filings, which quote them. The web-search budget ran out before I reached Yoti and FaceTec pricing, video-call usage, Hinge Labs 2025 reports, and Tinder's premium-tier tests. Those are listed under Gaps.

---

## 1. AI matchmaking and curated daily picks: does curation raise match and date rates?

### Takeaway
The strongest evidence comes from Hinge. Match Group says Hinge's AI recommendation algorithm, launched in March 2025, drove about a 15% increase in matches and contact exchanges. Hinge has also kept growing payers above 20% a year. Tinder's "Chemistry" curated daily picks have no published outcome data yet, and they cost Tinder revenue while in testing. Curation with a small daily set and a "most compatible" pick is industry-standard and backed by company data. No independent study shows that curation alone raises date rates.

### Cited Findings
**Hinge: recommendation algorithm and Most Compatible**
- [Measured, company] Match Group's Q2 2025 shareholder materials say Hinge's "new AI-powered Recommendation Algorithm launched in March is driving a 15% increase in matches and contact exchanges." The May 2025 letter put it at "greater than 15%." — [Q2 2025 Match Group Prepared Remarks (Aug 2025)](https://s203.q4cdn.com/993464185/files/doc_financials/2025/q2/Match-Group-2Q-2025-Prepared-Remarks.pdf); [Match Group 8-K ex.99.1, Aug 5 2025](https://www.sec.gov/Archives/edgar/data/891103/000089110325000122/mtch8-k20250805ex991.htm)
- Caveat: a third-party explainer notes the 15% measures on-platform activity, not real-world date quality or relationship success. — [iris Dating explainer](https://eq.irisdating.com/how-does-the-hinge-algorithm-work-iris-dating-vs-hinge/)
- [Claim / secondary] Several blogs say Hinge rolled out a deep-learning recommendation update in November 2025 with a "double-digit increase" in matches. I could not confirm this against Hinge or Match Group materials. — [SwipeStats, "How Does Hinge Determine Most Compatible?" (2026)](https://www.swipestats.io/blog/hinge-most-compatible); [Cupid Code Journal](https://cupidcodejournal.com/hinge-ai-matching/)
- [Claim / secondary] Hinge's Most Compatible is one daily pick that expires after 24 hours. At its 2018 launch it was reported to be built on the Gale-Shapley stable-matching algorithm plus machine learning. The often repeated "Most Compatible matches are 8x more likely to exchange numbers / go on a date" is Hinge's own older claim, repeated by blogs. — [SwipeStats](https://www.swipestats.io/blog/hinge-most-compatible); [Wikipedia: Hinge](https://en.wikipedia.org/wiki/Hinge_(app))
- [Measured, company] Hinge's business has kept growing alongside these product changes. In Q3 2026, Hinge direct revenue was $221M (+19% year over year), payers rose 23% to 2.3M, and revenue per payer fell 3% to $31.81 because a lower-priced tier drove conversion. Match Group still expects Hinge to reach $1B in revenue in 2027. — [GuruFocus Q3 2026 call highlights](https://www.gurufocus.com/news/9164066/match-group-inc-mtch-q3-2026-earnings-call-highlights-tinder-dau-inflection-hinge-momentum-and-strong-free-cash-flow); [Motley Fool Q3 2026 transcript (Nov 2, 2026)](https://www.fool.com/earnings/call-transcripts/2026/11/02/match-mtch-q3-2026-earnings-call-transcript/)

**Tinder Chemistry**
- Chemistry is an AI layer that serves a curated daily set of matches. It is built from an onboarding Q&A and an optional "Camera Roll Scan" that reads interests from the user's photos. It was tested in Australia and New Zealand, and Tinder announced its expansion to the US and Canada at the Tinder Sparks keynote on March 12, 2026. — [Tinder Newsroom, Sparks 2026 (Mar 12, 2026)](https://www.tinderpressroom.com/2026-03-12-Tinder-Debuts-Inaugural-Product-Keynote-Tinder-Sparks-2026-Start-Something-New); [Mediaweek](https://www.mediaweek.com.au/tinder-unveils-biggest-product-overhaul-in-years-at-sparks-2026-keynote/); [Implicator.ai](https://www.implicator.ai/tinder-launches-irl-events-and-ai-matchmaker-as-paying-subscribers-drop-8-percent/)
- [Measured, company: cost, not outcome] The only Chemistry figure Match Group has given is financial. Secondary coverage reports an expected roughly $14M negative impact on Tinder direct revenue in one quarter from Chemistry testing. — [Cryptorank news summary (Feb 2026)](https://cryptorank.io/news/feed/72fe0-tinder-ai-chemistry-swipe-fatigue)
- Critics note that Tinder frames Chemistry's benefit as less "swipe fatigue," which is a feeling and not a match-quality metric. No outcome data has been published. — [qwe.edu.pl Chemistry review](https://www.qwe.edu.pl/tutorial/how-to-use-tinder-ai-matching/); [Way Too Social on camera-roll privacy](https://www.waytoosocial.com/tinders-ai-wants-entire-camera-roll/)
- The Q3 2026 earnings coverage I found does not mention Chemistry. Management credits Tinder's DAU turnaround to product changes in general and to the "Better with Friends" roadmap (see section 5). — [Seeking Alpha (Nov 2026)](https://seekingalpha.com/news/4663124-match-group-outlines-1-point-2027-margin-headwind-as-tinder-dau-turns-positive)

**Coffee Meets Bagel and other curated-limit models**
- [Claim / secondary] Coffee Meets Bagel limits users to a curated handful of daily matches. It reportedly says the average match-to-date conversion is 26% and that 85% of users want a serious relationship, citing its own 2024 reporting. I did not find the primary source. — [GetCupid blog](https://getcupid.ai/blog/editorial/dating-app-success-rate-statistics)

**Independent research on curation and recommendation**
- [Measured, independent] A field experiment on an online dating platform tested two-sided-matching recommendations designed to reduce "recommendation inequality," where a few users receive most attention. Only the title and abstract appeared in my search, so I don't have the effect sizes. — [Chen et al., International Economic Review (2023)](https://onlinelibrary.wiley.com/doi/10.1111/iere.12631)
- [Model / simulation] When an app ranks visibility by likes received, users split into a small group that gets most likes and a large group that gets few or none. This is the core reason to cap exposure of popular profiles in a recommender. — [Statistical physics of dating apps, arXiv 2107.14076](https://arxiv.org/pdf/2107.14076)
- A 2026 arXiv paper studies how to combine predictive "will they like each other" models with matching-theory allocation in two-sided recommendation. — [arXiv 2602.19689](https://arxiv.org/html/2602.19689)

### Inferences
- **Catalog entry: AI matchmaking and daily picks.**
  - *What it is:* a ranked feed plus one to ten "top picks" a day, with a reason shown for each.
  - *Who does it best:* Hinge, which pairs a "Most Compatible" daily pick with an algorithm that has published lift figures.
  - *Measured impact:* +15% matches and contact exchanges at Hinge [company, filed]. Tinder Chemistry is unproven.
  - *Implementation for Kismet:* the "Same Page" score is already a compatibility model. Make it reciprocal: rank by the product of P(A likes B) and P(B likes A), not one-sided appeal. Penalize over-exposed profiles to avoid the inequality the arXiv model describes. Serve 3–5 "Today's Kismet" picks a day with the score breakdown as the explanation. In Supabase this could be a nightly job (pg_cron or an Edge Function) that writes a `daily_picks` table. Embeddings for prompt text could live in pgvector. These are engineering suggestions, not sourced facts.
- Kismet's explained score ("why you're on the same page") is a real differentiator. Tinder's Chemistry draws privacy criticism for scanning the camera roll. Kismet can get similar signal from explicit intention fields without that criticism.
- Curation measurably helps when it also limits inbound volume, as in Hinge. The evidence is weak for curation used as a premium add-on alone.

### Gaps
- No independent, peer-reviewed measurement of curated daily picks against an open feed for date rates in 2024–2026.
- Tinder Chemistry outcomes are unpublished. I could not access Match Group's Q1–Q3 2026 letters directly to check whether they mention Chemistry results.
- Bumble's AI matchmaking and AI "concierge" have no published results (see section 2).

---

## 2. AI profile help, conversation starters, "your turn" nudges, wingman tools, and how users feel about AI in dating

### Takeaway
AI that coaches the user's own profile and openers is accepted and lightly evidenced. Hinge's own data shows comments on likes double date odds and that Convo Starters raised confidence. AI that pretends to be the person is a dealbreaker for 36–44% of singles. The clearest measured nudge is not AI: Hinge's Your Turn Limits raised responsiveness by 20%.

### Cited Findings
**Hinge Prompt Feedback (January 2025)**
- An AI feature that rates a written prompt answer (for example, "too basic") and suggests how to add detail. — [TechCrunch (Jan 15, 2025)](https://techcrunch.com/2025/01/15/hinge-new-ai-feature-determines-if-your-prompt-response-is-too-basic/); [Hinge Newsroom: Prompt Feedback](https://hinge.co/newsroom/prompt-feedback)
- [Measured, company] Hinge's release grounds the feature in this finding: in 2024, likes on text prompts were 47% more likely to lead to a date than likes on photos. — [Hinge Newsroom: Prompt Feedback](https://hinge.co/newsroom/prompt-feedback)
- [Claim / secondary] A third-party guide says it runs on OpenAI's GPT-4o mini and that Hinge has published no A/B result linking Prompt Feedback to match rate. — [qwe.edu.pl Hinge AI guide](https://www.qwe.edu.pl/tutorial/hinge-dating-app-ai-guide/)

**Hinge Convo Starters (announced December 2025; in the US by February 2026)**
- [Measured, company] Likes sent with a comment are 2x as likely to lead to a date, and 72% of daters say they are more likely to consider someone whose like includes a message. In early testing, 35% of daters said Convo Starters made them more confident reaching out, and users sent more comments with their likes. Hinge has not published a date-conversion figure specific to Convo Starters. — [Hinge Newsroom: Convo Starters](https://hinge.co/newsroom/convo-starters); [dnyuz (Dec 10, 2025)](https://dnyuz.com/2025/12/10/hinge-knows-your-first-messages-suck-so-it-made-convo-starters/)

**Hinge Your Turn Limits (global, September 2024)**
- [Measured, company] In testing, Your Turn Limits increased responsiveness on the app by 20%, and 48% of users said it helped them focus on quality over quantity. — [Hinge Newsroom: Your Turn Limits](https://hinge.co/newsroom/your-turn-limits)
- The mechanism: when a user has a set number of matches (reported as 8) waiting on their reply, Hinge stops them sending or receiving new likes until they reply to or end a conversation. — [Brendon Kennedy explainer](https://brendonkennedy.co/writing/hinge-your-turn-limits-explained); [Hinge Newsroom](https://hinge.co/newsroom/your-turn-limits)
- [Claim / secondary, conflicting] A trade site reports the 20% as a rise in match-to-first-date conversion rather than responsiveness. Hinge's own release says responsiveness. — [Dating Industry Insights](https://www.datingindustryinsights.com/news/hinge-ceo-eliminate-dating-dead-ends)
- A product critique argues the feature can feel punitive to active users and does not help chats progress to dates. — [NextLeap case study (PDF)](https://assets.nextleap.app/submissions/NL_momentum_mode1-6a506eae-8fd5-4c68-b257-f630277503b4.pdf)

**Tinder Photo Selector (July 2024)**
- The user takes a selfie for face recognition. An on-device model then scans the camera roll and suggests profile photos. It edits nothing and the user chooses. It launched in the US in July 2024. — [Scripps News / ABC15](https://www.abc15.com/science-and-tech/artificial-intelligence/tinders-new-ai-tool-helps-users-choose-pictures-that-are-most-likely-to-get-matches); [Life at Tinder engineering blog](https://www.lifeattinder.com/blog/how-on-device-ai-models-find-your-best-tinder-profile-photos); [PhoneArena](https://www.phonearena.com/news/tinder-new-ai-feature_id160514)
- [Measured, company: background stat, not a Photo Selector result] Men with more than one face photo raise their likelihood of matching with women by 71%. Tinder has published no match-rate result for Photo Selector itself. — [Scripps News](https://www.scrippsnews.com/science-and-tech/artificial-intelligence/tinders-new-ai-tool-helps-users-choose-pictures-that-are-most-likely-to-get-matches); [qwe.edu.pl](https://www.qwe.edu.pl/tutorial/tinder-app-ai-photo-selector-chemistry/)

**Bumble Opening Moves (2024)**
- Women set a prompt that matches can answer, so they no longer have to send the first message. — [Bumble via MarketScreener](https://www.marketscreener.com/quote/stock/BUMBLE-INC-118794453/news/Bumble-Gives-Women-More-Choice-to-Make-the-First-Move-46580940/); [KTVU](https://www.ktvu.com/news/bumble-dating-app-women-first-move-opening-moves.amp)
- [Measured, company, via secondary] +29% chat initiation among US members and +77% "quality conversations" (Bumble's own definition, possibly inflated). A Bumble survey found 46% of women said more ways to start a conversation would improve their experience. — [SwipeStats](https://www.swipestats.io/blog/bumble-opening-move); [MarketScreener](https://www.marketscreener.com/quote/stock/BUMBLE-INC-118794453/news/Bumble-Gives-Women-More-Choice-to-Make-the-First-Move-46580940/)
- [Unverified] One 2026 article says Bumble later dropped the women-message-first rule and retired Opening Moves. I could not confirm this. — [Way Too Social](https://www.waytoosocial.com/bumble-just-let-men-message-first-heres/)

**AI wingman products**
- Grindr's "Wingman" generates conversation prompts from profiles and chat history and is aimed at burnout. City AM reported a full rollout by 2027. A secondhand citation of Bloomberg (April 2025) says it runs on Anthropic's Claude Sonnet 3.7 through AWS Bedrock. No outcome data is published. — [City AM](https://www.cityam.com/tinder-hinge-bumble-and-grindr-look-to-ai-to-rekindle-the-romance-with-users/); [qwe.edu.pl Grindr guide](https://www.qwe.edu.pl/tutorial/grindr-ai-wingman-guide/); [Fortune (Sept 3, 2024)](https://fortune.com/2024/09/03/ai-wingman-dating-apps-hinge-bumble-grindr-rizz)
- Bumble has described an AI "concierge" concept for photo selection, profiles, matching and messaging. Nothing measured has been published. — [Benzinga (Sept 2024)](https://www.benzinga.com/general/entertainment/24/09/40670481/struggling-to-connect-on-tinder-grindr-or-bumble-dating-apps-now-have-an-ai-wingman-for-you)

**User attitudes to AI in dating**
- [Survey] 2025 Singles in America (Match and the Kinsey Institute): 26% of singles use AI to enhance their dating lives, reported as up about 300% from the year before. 44% call it a dealbreaker to use AI to alter photos, 36% to use AI to generate conversations, and 40% say an AI boyfriend or girlfriend is cheating. — [Mundo Alterno summary of Singles in America (June 10, 2025)](https://mundoalterno.org/2025/06/10/singles-using-ai-to-date-up-300-percent-from-last-year-says-match/); [WebProNews](https://www.webpronews.com/singles-draw-a-hard-line-ai-tools-for-profiles-yes-digital-companions-no)
- [Survey] Match's 2026 survey of 1,000 US singles aged 18–39 found 47% view AI in romantic contexts negatively, yet 64% can see how AI might help their dating. 40% would walk away from a partner who admits to regular AI use. Match summarized the attitude as "help with the hard parts, but hands off for the human parts." — [TechCrunch (June 18, 2026)](https://techcrunch.com/2026/06/18/almost-half-of-u-s-singles-feel-negatively-about-ai-in-dating-match-says/); [Technology.org (June 23, 2026)](https://www.technology.org/2026/06/23/singles-negative-ai-dating-survey/)
- [Survey, conflicting numbers] A separate 2025 Kinsey-linked survey put the photo-alteration dealbreaker at 34% and AI-for-every-conversation at 30%. The wording and samples differ from Match's survey. — [Arabian Post](https://thearabianpost.com/gen-z-daters-question-artificial-intelligence-features-surveys-show/)
- [Measured, independent] AI-written dating profile text was not rated less attractive, but it was rated significantly less trustworthy when perceived as AI-generated. — [Wu & Kelly, "Online Dating Meets Artificial Intelligence"](https://www.researchgate.net/publication/349327291_Online_Dating_Meets_Artificial_Intelligence_How_the_Perception_of_Algorithmically_Generated_Profile_Text_Impacts_Attractiveness_and_Trust)
- [Measured, independent, qualitative] A survey of 113 online daters who used AI-generated content in their profiles or messages found disclosure to dating partners was rare. — ["I Wanted Them to Think That I Wrote That," ACM (DOI 10.1145/3772318.3791593)](https://doi.org/10.1145/3772318.3791593)
- CHI 2025 Extended Abstracts, "Transparent Hearts," proposes user-controlled AI-disclosure toggles for AI-assisted dating profiles. — [ACM DL (Apr 25, 2025)](https://dl.acm.org/doi/10.1145/3706599.3720311)
- "Chatfishing," using AI to write one's dating messages, became a named phenomenon in 2025 coverage. — [Wikipedia: Chatfishing](https://en.wikipedia.org/wiki/Chatfishing)

### Inferences
- **Catalog entry: AI profile coach.**
  - *What it is:* a prompt-answer critique and a photo-order suggestion.
  - *Who does it best:* Hinge Prompt Feedback and Tinder Photo Selector.
  - *Measured impact:* none published for the AI features themselves. The underlying facts are company-measured: prompts beat photos for dates by 47%, and multiple face photos raise men's match odds by 71%.
  - *Implementation for Kismet:* run the critique server-side, with an LLM call in an Edge Function or Next.js route, and make it advisory only, never auto-writing. Photo ranking on the web can reuse the existing moderation queue: score photos for face presence and quality, and nudge users with only one face photo.
- **Catalog entry: AI conversation starters.**
  - *Who does it best:* Hinge Convo Starters.
  - *Measured impact:* comments make a date 2x as likely, and starters raised confidence (35%) [company].
  - *Fit for Kismet:* Kismet already has likes with comments. The cheapest win is suggested comment openers drawn from the other person's intention fields and prompts, plus a soft nudge when a like is sent without a comment.
- **Catalog entry: "Your turn" limits.**
  - *Measured impact:* +20% responsiveness [company, Hinge].
  - *Implementation for Kismet:* a counter of open conversations where the user owes the last reply. Above N (Hinge uses 8), block new likes with a clear UI. This needs only a Postgres view over the messages table.
- Positioning: say "AI helps you, never pretends to be you." Disclose AI-assisted text where it is used. Never offer AI auto-replies. This matches the survey line that 36–44% of singles treat AI conversations or AI-altered photos as a dealbreaker.

### Gaps
- No published A/B results for Prompt Feedback, Photo Selector, Convo Starters' date conversion, Grindr Wingman, or Bumble's AI tools.
- I could not find the original Hinge Labs study behind widely repeated voice-prompt figures (see section 5).
- I could not trace the venue of the "I Wanted Them to Think That I Wrote That" paper. The DOI prefix suggests CHI 2026, but that is unconfirmed.

---

## 3. Verification: selfie and ID verification, effect on scams, trust and matches; vendors and costs

### Takeaway
Mandatory face liveness verification is the best-evidenced trust feature of 2025–2026. Tinder's Face Check cut exposure to bad actors by more than 50–60% (company-reported, filed with the SEC), with minimal revenue impact. Optional ID verification is associated with more matches (Tinder pilot: +67%), though that figure is confounded by self-selection. Liveness checks are cheap (AWS: $0.010–0.015 per check). Document ID checks cost roughly $0.80–3.00.

### Cited Findings
**Tinder Face Check (mandatory face liveness check for new users)**
- Match Group made face liveness mandatory for new US Tinder users in October 2025, after earlier rollouts in other markets. — [Biometric Update (Oct 2025)](https://www.biometricupdate.com/202510/match-group-making-face-liveness-mandatory-for-us-tinder-users); [Investing.com](https://m.investing.com/news/stock-market-news/match-groups-tinder-rolls-out-face-check-verification-to-combat-fake-profiles-93CH-4302337?ampMode=1)
- [Measured, company, filed] Q3 2025 earnings (Nov 4, 2025): in rollout markets, more than a 60% decrease in exposure to potential bad actors (defined as views of profiles later identified as bad actors), a 40% reduction in bad-actor reports, and meaningful improvement in reported trust and authenticity. — [Match Group 8-K ex.99.1 (Nov 4, 2025)](https://www.sec.gov/Archives/edgar/data/891103/000089110325000179/mtch8-k20251104ex991.htm); [Match Group 8-K ex.99.2](https://www.sec.gov/Archives/edgar/data/891103/000089110325000179/mtch8-k20251104ex992.htm); [Global Dating Insights](https://www.globaldatinginsights.com/featured/tinder-sees-60-drop-in-bad-actors-after-face-id-launch/)
- [Measured, company, filed] Q4 2025 (Feb 3, 2026): Face Check "has led to a more than 50% reduction in interactions with bad actors in markets where it's been rolled out, with minimal impact to revenue." — [Match Group 8-K ex.99.1 (Feb 3, 2026)](https://www.sec.gov/Archives/edgar/data/891103/000089110326000020/mtch8-k20260203ex991.htm)
- [Measured, company, reported to Congress] Within a month of the nationwide launch, Face Check reduced user interactions with bad actors on Tinder in the US by more than 70%. The same Senate Joint Economic Committee release says Match Group's internal documents showed that, as of the second half of 2025, Tinder had not updated most of its scam-detection models in years. — [US Joint Economic Committee (Sen. Hassan)](https://www.jec.senate.gov/public/index.cfm/democrats/press-releases?ID=83F458A5-B37B-427C-B3A8-D64A5A13CE8A)
- Note: "exposure," "views" and "interactions" are different metrics, so the 50%, 60% and 70% figures are not directly comparable.
- At Sparks (March 2026), Tinder announced a further Face Check expansion. Sources conflict on whether it is mandatory worldwide except the EU and UK, or required for new users globally. — [ITmatterss](https://itmatterss.in/industry/tinder-ai-safety-astrology-mode-sparks-2026/); [Everything Experiential](https://everythingexperiential.com/article/tinder-reinvents-modern-dating-at-sparks-2026-with-ai-safety-and-live-events-597505)

**Tinder ID verification (optional, 2024)**
- The user submits a video selfie plus a driver's license or passport, and earns a blue check for both. Photo-only and ID-only users get separate badges. It rolled out to the US, UK, Brazil and Mexico after a pilot in Australia and New Zealand. — [Match Group / Tinder newsroom](https://mtch.com/news/74-2/); [NewsNation](https://www.newsnationnow.com/business/tech/tinders-id-verification-scams-crimes/)
- [Measured, company, confounded] In the pilot, ID-verified users received 67% more matches than unverified users. This compares users who chose to verify against those who didn't, so it is not a randomized lift. — [Match Group / Tinder newsroom](https://mtch.com/news/74-2/)
- [Claim / secondary] Third-party estimates of the match lift from photo verification range from about 5–10%, and a blog claims a 93% Bumble figure. None has a traceable methodology. — [getmatches.ai Bumble algorithm](https://getmatches.ai/en/blog/bumble-algorithm); [Bumble Buzz: why verify](https://bumble.com/en-us/the-buzz/bumble-profile-verification-reasons)

**Bumble**
- Bumble's photo verification uses a randomized pose selfie, and it added optional government ID verification. Verification is optional, so not every profile is verified. — [Bumble Buzz](https://bumble.com/en-us/the-buzz/bumble-profile-verification-reasons); [GuyID explainer](https://guyid.com/blog/how-does-bumble-verification-work/)
- In 2025, after Whitney Wolfe Herd returned as CEO in March, Bumble ran a "quality reset." AI and human moderators sorted members into Approve, Improve or Remove, and profiles needing improvement were hidden until fixed. Bumble said it deliberately accepted a short-term drop in payers. — [Fast Company (2025)](https://www.fastcompany.com/91382290/bumble-ceo-step-up-your-profile-or-well-ghost-you); [WebProNews](https://www.webpronews.com/bumble-ghosts-poor-profiles-in-ai-push-for-authentic-matches/); [Wikipedia: Bumble](https://en.wikipedia.org/wiki/Bumble)

**Vendor costs (list prices or third-party estimates; confirm with sales)**
- **AWS Rekognition Face Liveness** (published price, US East): $0.015 per check for the first 500,000 checks a month, $0.0125 for the next 2.5M, and $0.010 beyond that. AWS's own example is 400,000 checks for $6,000 a month. Each retry is billed as its own session. — [AWS Rekognition pricing](https://aws.amazon.com/rekognition/pricing/); [AWS Face Liveness page](https://aws.amazon.com/rekognition/face-liveness/); [Realeyes liveness API price comparison](https://realeyes.ai/blog/liveness-age-api-pricing/)
- **Veriff** (self-serve): about $0.80 per verification with a $49 monthly minimum. — [beverified.org Veriff vs Persona](https://beverified.org/compare/persona-vs-veriff/); [apicostcalc](https://apicostcalc.com/kyc-id-verification-cost-calculator.html)
- **Persona**: the Essential plan starts at $250 a month with a 12-month minimum, and it reportedly bills per successful verification. Third-party per-verification estimates are $0.50–2.00 and $1–2. — [Vendr: Persona](https://www.vendr.com/marketplace/persona); [Kanopy Labs KYC cost](https://kanopylabs.com/blog/how-much-does-kyc-identity-verification-cost); [VibeReference](https://www.vibereference.com/auth-and-payments/identity-verification-kyc-tools)
- **Onfido (Entrust)**: quote-based, with no public price. Third-party estimates are $1.00–2.50 for document verification at mid volume and $1.50–3.00 per document check. — [Vendr via didit.me comparison](https://didit.me/blog/top-10-kyc-providers-in-2026-features-pricing-comparison/); [Kanopy Labs](https://kanopylabs.com/blog/how-much-does-kyc-identity-verification-cost)
- **Yoti and FaceTec**: no pricing found before the search budget ran out (see Gaps).

### Inferences
- **Catalog entry: mandatory face liveness check at signup plus an optional ID badge.**
  - *Who does it best:* Tinder Face Check, which matches the live selfie to profile photos and also catches duplicate faces across accounts.
  - *Measured impact:* bad-actor exposure or interactions down by more than 50–70%, with minimal revenue impact [company, filed].
  - *Cost for Kismet:* at AWS list price, 100,000 signups cost about $1,500 in liveness checks. Optional ID checks through Veriff cost about $0.80 each and could be bundled into Plus or offered free with a "Verified" badge.
  - *Implementation:* AWS Face Liveness has a web SDK (the Amplify UI React component), so it works in a Next.js PWA. Store only the liveness result and a face template reference in Supabase, not raw ID images. Show the badge on cards and allow a "verified-only" filter. The SDK details come from general knowledge, so verify them before building.
- Mandatory liveness checks add onboarding friction. Tinder's "minimal impact to revenue" statement suggests the trade-off is acceptable at scale, but a new app with thin liquidity may want to require verification before a user's first like or message rather than at signup.
- For an intention-first brand like Kismet, "everyone here is face-verified" is a trust claim that directly supports serious daters' willingness to pay.

### Gaps
- No randomized evidence that verification raises match rates. The 67% Tinder figure is self-selected.
- I did not reach Yoti, FaceTec or Incode pricing, and Persona and Onfido per-check prices are third-party estimates.
- I found no primary source for Bumble's 2025 ID-verification outcomes or for the count of profiles removed in its quality reset.

---

## 4. Trust and safety nudges and scam detection: measured effect

### Takeaway
Tinder's "Are You Sure?" (AYS) prompt cut inappropriate messages by more than 10%. "Does This Bother You?" (DTBY) raised harmful-message reports by 46%. Bumble's Deception Detector coincided with a 45% drop in spam, scam and fake-account reports. All three are company-reported and older (2021–2024), but they are the best numbers available. In 2026 Tinder rebuilt AYS and DTBY on LLMs.

### Cited Findings
- [Measured, company] Are You Sure? (2021): flags a likely offensive message before it is sent. In early testing it reduced inappropriate language in sent messages by more than 10%, and users who saw the prompt were less likely to be reported over the following month. — [Tinder Newsroom (May 20, 2021)](https://www.tinderpressroom.com/2021-05-20-Tinder-Introduces-Are-You-Sure-,-an-Industry-First-Feature-That-is-Stopping-Harassment-Before-It-Starts); [Match Group mirror](https://mtch.com/news/29-2/)
- [Measured, company] Does This Bother You? asks the recipient of a flagged message whether they want to report it. It increased reports of messages with harmful language by 46%. That measures more reporting, not 46% less harassment. — [Tinder UK Newsroom: real-time safety features](https://uk.tinderpressroom.com/TINDER-FURTHER-STRENGTHENS-ITS-REAL-TIME-SAFETY-FEATURES); [Tinder AU Newsroom](https://au.tinderpressroom.com/SafetyFeatures)
- Skepticism: the AYS prompt initially covered only the first messages in a conversation. A QUT researcher said it was too early to judge long-term behavior change. — [ABC triple j Hack](https://www.abc.net.au/triplej/programs/hack/tinder-introduces-new-anti-harassment-feature-are-you-sure/13354190)
- March 2026 (Tinder Sparks): AYS and DTBY were upgraded with LLM-based detection, and "Auto Blur" for unwanted images was scheduled for global testing in April 2026. — [ITmatterss](https://itmatterss.in/industry/tinder-ai-safety-astrology-mode-sparks-2026/); [Everything Experiential](https://everythingexperiential.com/article/tinder-reinvents-modern-dating-at-sparks-2026-with-ai-safety-and-live-events-597505)
- [Measured, company] Bumble Deception Detector (Feb 2024): an AI model that acts on suspected spam, scam and fake profiles before members see them, working alongside human moderators. In the first two months, member reports of spam, scams and fake accounts dropped 45%, and in testing the model automatically blocked 95% of accounts identified as spam or scam. — [Bumble via Business Wire (Feb 6, 2024)](https://www.businesswire.com/news/home/20240206911584/en/Bumble-Inc.-Launches-Deception-Detector-An-AI-Powered-Shield-Against-Spam-Scam-and-Fake-Profiles); [TechCrunch (Feb 5, 2024)](https://techcrunch.com/2024/02/05/bumbles-new-ai-tool-identifies-and-blocks-scam-accounts-and-fake-profiles)
- Regulatory pressure: Sen. Hassan's investigation (Joint Economic Committee) criticized Match Group's anti-romance-scam models as stale and pushed it to act. Face Check was Match Group's main response. — [US JEC press release](https://www.jec.senate.gov/public/index.cfm/democrats/press-releases?ID=83F458A5-B37B-427C-B3A8-D64A5A13CE8A); [GASA on Match Group safety measures](https://gasa.org/knowledge-base/blog/how-match-group-is-strengthening-safety-measures-to-protect-users-from-scams)

### Inferences
- **Catalog entry: sender-side "Are you sure?" plus recipient-side "Does this bother you?".**
  - *Measured impact:* over 10% fewer offensive messages sent and 46% more reports [company, 2021].
  - *Implementation for Kismet:* Kismet already filters first messages. Extend that from blocking to a two-sided nudge across the whole conversation, not only the opener: classify each message in an Edge Function or a Postgres trigger, show the sender a pause-and-edit prompt, and give the recipient a one-tap report. A cheap moderation model (OpenAI omni-moderation, or Claude Haiku for nuance) can make the call. The model choices are suggestions, not sourced.
- **Catalog entry: scam-signal detection.**
  - *What it is:* flags off-platform contact requests (WhatsApp or Telegram handles early in chat), crypto and investment keywords, copied bios, many fast likes, and a mismatch between device or IP location and profile location.
  - *Measured impact:* Bumble saw 45% fewer scam reports [company].
  - *Implementation:* start with rules and a moderation queue, which Kismet already has, and add a model later.

### Gaps
- No 2024–2026 post-launch metrics for Tinder's LLM-upgraded AYS and DTBY or for Auto Blur.
- No independent evaluation of any of these nudges.

---

## 5. Engagement formats: voice and video prompts, video calls, games, double dating and friend graphs, IRL events, date check-ins

### Takeaway
The best-evidenced engagement bet of 2025–2026 is social and group dating. Tinder's Double Date brought in new and returning users (about 12% of invitees), skewed young (about 90% under 29 or 30), and produced 25–35% more messages. Tinder's daily active users returned to growth in September 2026, which management partly credits to its "Better with Friends" roadmap. Rich media prompts help but are only lightly evidenced. IRL events are a proven separate category (Timeleft). Date-sharing safety tools are table stakes, but their effect is unmeasured.

### Cited Findings
**Double dating and group formats**
- [Measured, company, filed] Tinder Double Date (Q1 2025 letter): nearly 90% of Double Date profiles came from users under 29. Women were about 3x as likely to swipe right on a pair as on an individual, and nearly 12% of invited users in test markets were new registrations or reactivations. — [Match Group 8-K ex.99.2 (May 2025)](https://www.sec.gov/Archives/edgar/data/891103/000089110325000074/mtch8-k20250508ex992.htm)
- [Measured, company, filed] Q2 2025: Double Date launched globally in June, about six months early, and 92% of its users were under 30. — [Match Group 8-K ex.99.1 (Aug 5, 2025)](https://www.sec.gov/Archives/edgar/data/891103/000089110325000122/mtch8-k20250805ex991.htm); [InvestmentWiki Q2 2025 summary](https://www.investmentwiki.org/wiki/Match_Group:Quarterly_Results/2025_Q2)
- [Measured, company, via press, conflicting] Users in Double Date chats sent 25% more messages than in typical one-to-one conversations (June 2025 press), while a 2026 Tinder release says Double Date matches exchanged 35% more messages. Press reported about 15% new or returning users against the filing's roughly 12%; prefer the filing. — [Spokesman-Review / AFP (June 18, 2025)](https://www.spokesman.com/stories/2025/jun/18/tinder-bets-on-group-dating-feature-to-win-back-ge/); [Global Dating Insights (2026)](https://www.globaldatinginsights.com/from-the-web/tinder-group-hangouts-group-dating/)
- [Measured, company] Tinder Group Hangouts (launched around Sept 30–Oct 1, 2026 in the US and select markets; UK on Nov 23, 2026): activity-based group matching. In Australian testing, 40% of invitations were accepted and women were 2.2x as likely to like a group profile as a one-to-one profile. — [Tinder UK Newsroom](https://uk.tinderpressroom.com/Tinder-Launches-Group-Hangouts-A-New-Low-Pressure-Way-to-Meet-Someone-New-With-Your-Friends); [TechBriefly (Oct 1, 2026)](https://techbriefly.com/2026/10/01/tinder-group-hangouts-dating-feature/); [The Clarity](https://theclarity.today/story/tinder-adapts-to-a-social-irl-dating-future-with-group-hangouts-feature-9c6ec4f0)
- [Measured, company] Q3 2026: Tinder's global DAU returned to year-over-year growth in September 2026, the first time in about 3.5 years, and US DAU turned positive in late October. Management credits product changes and the "Better with Friends" roadmap (Double Date, Events, Groups) and says early results from Events and Group Hangouts are encouraging. Tinder's "Sparks" metric (users in six-way conversations a week) grew 1% year over year, and Sparks Coverage grew 5%. — [GuruFocus](https://www.gurufocus.com/news/9164066/match-group-inc-mtch-q3-2026-earnings-call-highlights-tinder-dau-inflection-hinge-momentum-and-strong-free-cash-flow); [Match Group 8-K ex.99.1 (Nov 2, 2026)](https://www.sec.gov/Archives/edgar/data/0000891103/000089110326000161/mtch8-k20261102ex991.htm); [Seeking Alpha](https://seekingalpha.com/news/4663124-match-group-outlines-1-point-2027-margin-headwind-as-tinder-dau-turns-positive)
- Context: before the turnaround, Tinder MAU fell 8% and then 7% year over year in consecutive 2026 quarters, and paying subscribers fell about 8%. — [The Clarity](https://theclarity.today/story/tinder-adapts-to-a-social-irl-dating-future-with-group-hangouts-feature-9c6ec4f0); [Implicator.ai](https://www.implicator.ai/tinder-launches-irl-events-and-ai-matchmaker-as-paying-subscribers-drop-8-percent/)
- Bumble spun BFF out as a standalone friendship app in 2025 ("The Great Frienaissance"). — [Yahoo Finance](https://finance.yahoo.com/news/bumble-launches-bff-stand-alone-130500881.html)

**IRL events**
- Tinder added an Events tab for IRL events and video speed dating at Sparks in March 2026. No outcome data has been published. — [Implicator.ai](https://www.implicator.ai/tinder-launches-irl-events-and-ai-matchmaker-as-paying-subscribers-drop-8-percent/); [Ubergizmo (Mar 2026)](https://www.ubergizmo.com/2026/03/tinder-ai-matchmaking/)
- [Measured, company] Timeleft (dinners with strangers): about 150,000 participants a month across more than 200 cities, about €18M ARR after 20 months, and about 100 staff (Aug 2025). Average use rose from 1.4 to 2.2 experiences per member per month after it concentrated on fewer cities. It claims 4M+ cumulative members. — [Tim Frin Substack (Aug 2025)](https://timfrin.substack.com/p/inside-timelefts-journey-to-connecting); [StartupSpotting](https://startupspotting.com/timeleftcom-reaches-4-million-members-by-connecting-strangers); [Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/)

**Voice and video prompts**
- Hinge launched voice prompts (audio answers on profiles); see its newsroom post. — [Hinge Newsroom: Voice Prompts](https://hinge.co/newsroom/voiceprompts)
- [Claim / secondary] Voice prompts are "32% more likely to lead to a date," voice-note conversations "41% more likely to lead to a date," and video prompts get "50% more engagement." These are attributed to Hinge but I could not trace any to a Hinge source. — [SwipeStats prompts list](https://www.swipestats.io/blog/hinge-prompt-list); [Grokipedia: Hinge Prompts](https://grokipedia.com/page/Hinge_Prompts)
- [Measured, company] The verified Hinge number in this area is that text-prompt likes were 47% more likely than photo likes to lead to a date (2024). — [Hinge Newsroom: Prompt Feedback](https://hinge.co/newsroom/prompt-feedback)

**Games, modes and interest connections**
- Tinder announced Music Mode (rebuilt around shared listening taste), Astrology Mode, and "Tinder Connect" (linking Duolingo and Beli accounts to profiles) at Sparks 2026. No outcome data has been published. — [ImpactOnNet](https://www.impactonnet.com/more-from-impact/tinder-announces-product-updates-safety-tools-and-ai-features-at-tinder-sparks-keynote-13670.html); [India Blooms](https://www.indiablooms.com/life/tinders-biggest-update-yet-ai-matchmaking-astrology-dating-and-video-speed-chats-unveiled/details)

**Date check-ins and safety sharing**
- Tinder Share My Date (April 2024) lets users share a date's location, time and a photo of their match through a link, with unlimited dates planned up to 30 days ahead. Tinder polling found 51% of singles under 30 already tell friends their date details, and 18% of users share date plans with their mother. No usage or outcome data is published. — [Rolling Out (Apr 22, 2024)](https://rollingout.com/2024/04/22/tinder-new-share-my-date-safety-feature/); [CBS12](https://cbs12.com/news/nation-world/share-your-date-plans-family-friends-tinder-new-safety-feature-app-social-media-dating-couples-location-time-date-id-verification)
- Match Group's 2020 Noonlight investment added date logging, location tracking and a panic button to Tinder. I could not confirm whether the integration is still live. — [TechCrunch (Jan 23, 2020)](https://techcrunch.com/2020/01/23/match-group-invests-in-noonlight-to-power-new-safety-features-in-tinder-and-other-dating-apps); [Noonlight press](https://www.noonlight.com/press/coming-soon-to-tinder-dates-panic-buttons-and-safety-check-ins)

### Inferences
- **Catalog entry: Double Date / bring-a-friend.**
  - *Who does it best:* Tinder Double Date and Group Hangouts.
  - *Measured impact:* about 12% of invitees new or returning, 25–35% more messages, and women 2.2–3x more likely to like a pair or group [company].
  - *Implementation for Kismet:* a `pairs` table (two user IDs, both consenting), pair cards in the deck, and a group chat with four people in Supabase Realtime, reusing the existing chat channel model with more participants. Invites double as a referral loop, which matters for growth: about 12% of invitees were new or reactivated users.
- **Catalog entry: voice prompt.** Low cost (an audio file in Supabase Storage plus a transcript for moderation). The evidence is weak: secondary claims only.
- **Catalog entry: video speed dating or in-app video call.** WebRTC through a provider such as LiveKit or Daily. Usage evidence is absent in my research, so it is a lower priority than double dating.
- **Catalog entry: Share My Date.** A shareable signed link (a Next.js route with a token) showing time, place and the match's verified photo, plus an optional check-in reminder by push notification. It is cheap, a trust signal, and table stakes, but its effect is unmeasured.
- **Catalog entry: IRL events.** Timeleft shows paid IRL formats scale, with €18M ARR in 20 months. For Kismet, intention-matched small events ("everyone here wants kids") could be a premium or ticketed add-on through Stripe Checkout.

### Gaps
- No data found on in-app video call usage or effect for 2024–2026. The search budget ran out.
- No data on question-of-the-day or other game formats, and none on Tinder's Events tab outcomes beyond "encouraging."
- Voice and video prompt lift figures are unverified.
- No effect data for date check-ins.

---

## 6. Scarcity and pacing: daily limits, Standouts and roses, expiring matches; effect on replies and conversations

### Takeaway
Pacing that forces focus has company-measured benefit: Hinge's Your Turn Limits raised responsiveness by 20%. An independent randomized field experiment shows that revealing who likes you raises matches by 11–15%, and that anonymity reduces matches. I found no published data on Bumble's 24-hour expiry or on Hinge Standouts and roses.

### Cited Findings
- [Measured, company] Hinge Your Turn Limits raised responsiveness by 20%, and 48% of users said it helped them focus on quality. — [Hinge Newsroom](https://hinge.co/newsroom/your-turn-limits)
- [Measured, independent RCT] Bapna et al., "So, Who Likes You?" (Management Science 69(7), July 2023), was a large randomized trial with a North American dating platform. Revealing who liked a user made women send 7.4% more messages and raised matches by 14.4% for women and 11.5% for men. — [Management Science / ACM DL](https://dl.acm.org/doi/10.1287/mnsc.2022.4576); [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4225484); [UMD Smith summary](https://www.rhsmith.umd.edu/research/knowing-who-likes-you-changes-online-dating-game); [HBS faculty page](https://www.hbs.edu/faculty/Pages/item.aspx?num=62988)
- [Measured, independent RCT] Bapna et al., "One-Way Mirrors in Online Dating": giving 50,000 of 100,000 new users anonymous browsing led them to fewer matches, because they lost the weak signal of a visible profile view. The effect was strongest for women, and match quality did not rise to compensate. — [ResearchGate](https://www.researchgate.net/publication/287711414_One-way_mirrors_and_weak-signaling_in_online_dating_A_randomized_field_experiment); [Semantic Scholar](https://www.semanticscholar.org/paper/One-Way-Mirrors-in-Online-Dating:-A-Randomized-Bapna-Ramaprasad/62a5cd38774330dc51be9ac25361b775fd243be0)
- [Measured, independent, experimental] Alexopoulos and Sharabi manipulated perceived user interest and partner availability (perceived scarcity) and found effects on selectivity and willingness to date. The study used hypothetical profiles and was not a field test of like caps. — [ResearchGate](https://www.researchgate.net/publication/373214365_Romantic_Selectivity_and_Sexual_Assertiveness_on_Dating_Apps_An_Experimental_Test_of_Biological_Market_Theory)
- [Model] Ranking visibility by likes received concentrates attention on a few users. — [arXiv 2107.14076](https://arxiv.org/pdf/2107.14076)
- [Claim / secondary] Hinge matches reportedly convert to dates at about twice Tinder's rate, and about 14% of Hinge matches reach a first date. — [GetCupid](https://getcupid.ai/blog/editorial/hinge-match-rate-statistics)
- Bumble Opening Moves was partly a response to the women-message-first rule within 24 hours. Bumble reported +29% chat initiation (see section 2). — [SwipeStats](https://www.swipestats.io/blog/bumble-opening-move)

### Inferences
- **Catalog entry: "who likes you" as the premium anchor.** The independent evidence that it raises matches by 11–15% makes it the most defensible paid feature. Kismet Plus already has it. A free teaser, such as a blurred count or one revealed like a day, keeps free users engaged and supports conversion.
- **Catalog entry: limited daily likes plus a rare "super like with a note" (roses or stars).** Kismet already has stars. Ration them (for example, one free a week) and always pair them with a comment field, since comments double date odds [Hinge, company].
- **Catalog entry: Your Turn Limits.** Kismet can apply it for all users. It improves the recipient's experience, which matters most for retaining women.
- **Expiring matches:** consider a soft version, a "nudge at 48h, archive at 7 days" rule, instead of Bumble's hard 24-hour rule. I found no evidence for the hard expiry. This is a design suggestion, not sourced.
- Avoid "incognito" as a premium default. The One-Way Mirrors study shows anonymous browsing reduces matches. If Kismet offers it, warn users of the trade-off.

### Gaps
- No published 2024–2026 data on Bumble's 24-hour expiry, Hinge Standouts and roses, or Tinder Super Like conversion.
- The Chen et al. (2023) field experiment's effect sizes were not retrieved.

---

## 7. Activation and retention benchmarks: D1, D7 and D30, time to first match, onboarding steps

### Takeaway
Dating apps keep about 26% of installs on day 1, 12% on day 7 and 6% on day 30 (Adjust, 2025), and 69% of downloaded dating apps are deleted within a month. I found no credible public benchmark for time to first match or for the effect of individual onboarding steps. Kismet will need its own instrumentation.

### Cited Findings
- [Measured, industry analytics] Adjust: dating-app retention in 2025 was 26% on day 1, 12% on day 7 and 6% on day 30, against 24%, 11% and 5% in 2024. 69% of dating apps downloaded in 2025 were deleted within a month. Sources conflict on which year each set belongs to. — [Dating Industry Insights: downloads vs revenue](https://www.datingindustryinsights.com/resources/market-insights/dating-app-download-install-trends); [Plotline retention by industry](https://www.plotline.so/blog/retention-rates-mobile-apps-by-industry)
- [Claim / secondary, conflicting] Another source puts dating day-30 retention at about 2% on Android and 2.7% on iOS in 2025. — [Plotline](https://www.plotline.so/blog/retention-rates-mobile-apps-by-industry)
- [Vendor estimate] White-label vendor PG Dating Pro gives ranges of 35–55% on day 1, 10–25% on day 7 and 5–12% on day 30. These are not reconcilable with Adjust; treat them as rough. — [PG Dating Pro benchmarks](https://www.datingpro.com/blog/dating-app-industry-benchmarks/)
- A 2026 cross-category report ranges day-30 retention from 0.9% (generative AI) to 9.1% (family and relationships) but has no dating-specific row. — [Spreadcast 2026](https://spreadcast.app/resources/app-retention-benchmarks)
- Daily engagement matters to Match Group: Tinder now leads with DAU and the Sparks conversation metric rather than MAU, because product changes move DAU faster. — [GuruFocus Q3 2026](https://www.gurufocus.com/news/9164066/match-group-inc-mtch-q3-2026-earnings-call-highlights-tinder-dau-inflection-hinge-momentum-and-strong-free-cash-flow)
- Profile-content evidence relevant to onboarding: text-prompt likes were 47% more likely to lead to dates (Hinge, 2024), and more than one face photo raises men's match odds by 71% (Tinder). — [Hinge Newsroom](https://hinge.co/newsroom/prompt-feedback); [Scripps News](https://www.scrippsnews.com/science-and-tech/artificial-intelligence/tinders-new-ai-tool-helps-users-choose-pictures-that-are-most-likely-to-get-matches)
- Advice-level only: keep signup minimal, collect the rest in stages tied to a visible benefit, and track signup-to-complete-profile time and the gap in matches between complete and incomplete profiles. — [moodatingscript profile completion guide](https://moodatingscript.com/dating-app-profile-completion-guide/)
- Bumble's 2025 quality reset hid low-quality or incomplete profiles until improved, effectively making profile quality a gate. — [Fast Company](https://www.fastcompany.com/91382290/bumble-ceo-step-up-your-profile-or-well-ghost-you)

### Inferences
- Benchmarks for Kismet, assuming PWA retention behaves like native apps (unverified): target at least 26% D1, 12% D7 and 6% D30 to match the category, and aim above that because intention-first users are higher intent.
- Activation steps with indirect evidence:
  1. Require at least 2 face photos (71% lift for men, Tinder).
  2. Require at least 2 written prompts (prompt likes convert better, Hinge).
  3. Verify the face before the first like or message (section 3).
  4. Show the first daily picks immediately with "Same Page" scores, so a match is possible on day 0.
  5. Nudge users to add a comment to their first like (2x dates, Hinge).
- Instrument in Supabase: signup to profile complete, to first like sent, to first like received, to first match, to first reply, to first "date planned." Time to first match by gender and city is the key liquidity metric for a new app.

### Gaps
- No credible public time-to-first-match benchmark.
- No public A/B data on onboarding step order for dating apps.
- No PWA-specific dating retention data.

---

## 8. Features that justify $20–40 a month or premium tiers (2025–2026)

### Takeaway
Hinge's average payer spends about $32 a month, and Hinge grew payers 23% in Q3 2026 partly through a lower-priced tier. That says $20–40 a month is the mainstream sweet spot, with higher tiers ($50–100, Tinder Select at $499) for a small group. The features that justify those prices are visibility and priority (seeing who liked you, priority likes, boosts, standouts and roses), curated or AI picks, and advanced filters. Independent evidence supports "who likes you." Trust and verification features are increasingly free, as Tinder made Face Check mandatory.

### Cited Findings
- [Measured, company] Hinge in Q3 2026: revenue per payer of $31.81 (down 3%) because "pricing changes and a lower-priced tier drove conversion," payers up 23% to 2.3M, and revenue up 19% to $221M. — [GuruFocus](https://www.gurufocus.com/news/9164066/match-group-inc-mtch-q3-2026-earnings-call-highlights-tinder-dau-inflection-hinge-momentum-and-strong-free-cash-flow); [Motley Fool transcript](https://www.fool.com/earnings/call-transcripts/2026/11/02/match-mtch-q3-2026-earnings-call-transcript/)
- [Measured, company] Match Group in Q3 2026: total payers down 5% to 13.8M; Tinder direct revenue $480M (down 2%). — [GuruFocus](https://www.gurufocus.com/news/9164066/match-group-inc-mtch-q3-2026-earnings-call-highlights-tinder-dau-inflection-hinge-momentum-and-strong-free-cash-flow)
- [Price lists, secondary, varying by market and platform] HingeX is about $50–60 a month, Bumble Premium+ about $50–100 a month (adds Travel mode and priority visibility), Tinder Platinum about $40–50 a month, and Tinder Select (invite-only) is reported at $499 a month from a single source. — [Nexspark dating app prices 2026](https://nexspark.com/blog/how-much-do-dating-apps-cost); [getmatches.ai comparison](https://getmatches.ai/en/blog/hinge-vs-bumble-vs-tinder); [SwipeStats Bumble Premium](https://www.swipestats.io/blog/bumble-premium); [Unstar.app paywalls 2026](https://unstar.app/blog/tinder-gold-bumble-premium-hinge-plus-dating-paywalls-2026)
- [Opinion] Reviewers often call top tiers (HingeX, Premium+) poor value for most users, with HingeX showing "the highest regret relative to price." — [Unstar.app](https://unstar.app/blog/tinder-gold-bumble-premium-hinge-plus-dating-paywalls-2026); [getarranged.io cost comparison](https://getarranged.io/blog/dating-app-costs-compared)
- [Measured, independent RCT] "Who likes you" raises matches by 11.5% for men and 14.4% for women. — [Bapna et al., Management Science (2023)](https://dl.acm.org/doi/10.1287/mnsc.2022.4576)
- [Measured, company] Trust features moved out of the paywall: Face Check is mandatory and free, with "minimal impact to revenue." — [Match Group 8-K (Feb 3, 2026)](https://www.sec.gov/Archives/edgar/data/891103/000089110326000020/mtch8-k20260203ex991.htm)
- [Measured, company: cost] Testing AI matching (Chemistry) temporarily reduced Tinder revenue, about $14M in one quarter per secondary reporting. Running AI curation for free users can cannibalize paid visibility features. — [Cryptorank](https://cryptorank.io/news/feed/72fe0-tinder-ai-chemistry-swipe-fatigue)

### Inferences
**Catalog summary for Kismet, ranked by strength of evidence and fit**

| # | Feature | Who does it best | Measured impact (label) | Kismet status and build note |
|---|---|---|---|---|
| 1 | Mandatory face liveness check plus verified badge and filter | Tinder Face Check | Bad-actor exposure or interactions down >50–70% (company, SEC-filed) | New. AWS Face Liveness at about $0.015 per check; Veriff ID at about $0.80 optional |
| 2 | Reciprocal recommender plus daily curated picks with reasons | Hinge | +15% matches and contact exchanges (company, filed) | Extend the "Same Page" score to two-sided ranking; nightly `daily_picks` job |
| 3 | Likes with comments plus AI opener suggestions | Hinge Convo Starters | Comments make a date 2x as likely; 35% more confident (company) | Comments exist; add suggestions and a nudge |
| 4 | See who likes you (paid) with a free teaser | Tinder Gold, Hinge+ | +11.5–14.4% matches (independent RCT) | Exists in Plus; add a blurred count teaser |
| 5 | Your Turn Limits | Hinge | +20% responsiveness (company) | New; Postgres view plus UI gate |
| 6 | Double Date or group mode with friend invites | Tinder | ~12% of invitees new or reactivated; 25–35% more messages; women 2.2–3x more likely to like (company, partly filed) | New; pairs table plus four-person Realtime chat; built-in referral loop |
| 7 | "Are you sure?" and "Does this bother you?" across all messages | Tinder | >10% fewer offensive messages; +46% reports (company, 2021) | First-message filter exists; extend to two-sided nudges |
| 8 | Scam-signal detection | Bumble Deception Detector | 45% fewer scam reports; 95% auto-block (company) | Rules plus model feeding the existing moderation queue |
| 9 | AI profile coach (prompt critique, photo order) | Hinge Prompt Feedback, Tinder Photo Selector | No direct result; prompts 47% better than photos for dates (company) | Advisory only; disclose AI help |
| 10 | Share My Date and check-ins | Tinder | Unmeasured | Signed share link plus push check-in |
| 11 | Voice prompts | Hinge | Secondary claims only | Cheap; Storage plus transcript |
| 12 | IRL events (intention-matched) | Timeleft, Tinder Events | Timeleft about 150k diners a month, €18M ARR (company) | Later; ticketed through Stripe |
| 13 | Video speed dating or calls | Tinder (2026) | No data found | Later; WebRTC provider |

- **Pricing suggestion for Kismet** (inference): a core Plus tier around $15–25 a month and a higher tier around $35–40 a month, under Hinge's roughly $32 average revenue per payer and well below HingeX and Premium+. The higher tier would carry priority likes and "Standout" placement, extra stars, unlimited dealbreaker filters, a weekly boost, and early access to events. Keep verification, safety and Your Turn Limits free, since they protect the experience of the free majority, especially women. Stripe supports weekly and monthly prices and introductory trials.
- AI features that users accept (coaching, openers) work as premium add-ons. AI that writes for the user should not be sold, given that 36–44% of singles treat it as a dealbreaker.

### Gaps
- No primary data found on which individual premium feature drives conversion at Tinder, Hinge or Bumble. Match Group does not break this out in the material I found.
- I could not verify an age-based Tinder pricing settlement figure mentioned in one search summary, so it is not included.
- Bumble's 2025–2026 payer and RPP figures were not retrieved.
- The search budget ran out before I reached Tinder's weekly or à-la-carte pricing tests and Hinge's lower-priced tier details.
