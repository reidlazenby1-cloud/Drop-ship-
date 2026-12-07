# Go-to-market strategy and unit economics for a new dating app (Kismet): reaching $1M, $5M and $10M ARR

Research date: 2026-12-05. Scope: US launch of Kismet, a web/PWA, relationship-focused dating app with Kismet Plus at $19.99/month, $44.97/quarter ($14.99/mo equivalent) and $119.88/year ($9.99/mo equivalent), billed through Stripe.

**How this research was done, and its limits (read first):**
- Every figure below comes from web-search result summaries. Full-page fetches were blocked in this session for every domain tried: ir.mtch.com, techcrunch.com, revenuecat.com and timfrin.substack.com. Those hosts would need to be allowed in the session's network settings before anyone could re-check them.
- The shared web-search budget ran out after about 30 queries. Several planned checks were never run: the December 2025 Ninth Circuit appeal details, a 2025 dating CPI from Adjust or Business of Apps, Match's full-year 2025 selling and marketing expense, and referral-program case studies. A follow-up session could close those.
- Evidence labels used in the text:
  - **[Filing]**: SEC filing, earnings release or Companies House accounts, as summarised by search.
  - **[Company-reported]**: the company's own claim in press or interviews.
  - **[3rd-party est.]**: an estimate from a data vendor or aggregator.
  - **[Vendor benchmark]**: data from an ad-tech or payments vendor that has a commercial stake.
  - **[Older case study, YEAR]**: a pre-2024 example.
  - **[Training knowledge, unverified]**: a widely known fact I could not re-check in this session.
- Inferences and calculations are mine. They sit only under "Inferences", and their assumptions are stated.

---

## 1. Launch case studies: how dating apps got their first users and density, and what minimum density feels "alive"

### Takeaway
Every successful dating launch began with one dense, socially connected group: a campus, a sorority network, a waitlisted metro, or a single city's dinner tables. None began with a national launch. The best density figures available are:
- The League launched each city with about 2,000 "founding members" approved from waitlists at 20–30% approval.
- Tinder went from fewer than 5,000 to about 15,000 users through one campus/sorority tour in 2012.
- Date Drop reached about two-thirds of Stanford's roughly 7,500 undergraduates in 2025–26.
- Timeleft found that many small cities "fizzled" for lack of density after opening 320+ cities in one year.

### Cited Findings

**Tinder [Older case study, 2012]**
- Tinder first released on September 12, 2012, after a pilot at USC, the co-founders' alma mater, that started with about 300 people — [Wikipedia: Tinder](https://en.wikipedia.org/wiki/Tinder_(app)); [Entrepreneur](https://www.entrepreneur.com/article/253165)
- The early growth hack is described like this. Whitney Wolfe presented the app at sorority chapter meetings and had everyone install it. She then presented to the corresponding fraternity, whose members found the sorority women already on the app. Joe Munoz described this to Bloomberg, as relayed by — [Entrepreneur: "Tinder can trace its to-the-moon growth to signing up sorority girls"](https://www.entrepreneur.com/article/253165); [Alexander Jarvis: Tinder doing things that don't scale](https://www.alexanderjarvis.com/tinder-doing-things-that-dont-scale/)
- One account says Tinder had fewer than 5,000 users before Wolfe's campus trip and about 15,000 when she returned — [Alexander Jarvis](https://www.alexanderjarvis.com/tinder-doing-things-that-dont-scale/). A referral-marketing blog claims sorority and fraternity sign-ups brought more than 10,000 users — [ReferralCandy](https://referralcandy.com/blog/tinder-marketing-strategy/). Both are secondary, low-rigor sources.
- Sources conflict on Wolfe's role. Her own account says she focused on campus marketing from May 2012. TechCrunch's sourcing says she was not officially assigned to Tinder until September 2012 — [TechCrunch](https://techcrunch.com/?p=1025244)

**Bumble [Older case study, 2014 onward; program still running]**
- Wolfe Herd seeded Bumble through outreach to sororities and fraternities. She then built a campus ambassador program that recruited "well-connected and socially influential" students — [Dime Marketplace case study](https://dimemarketplace.com/bumble-college-ambassador-program-a-case-study-on-creating-a-buzzworthy-campus-marketing-strategy); [Global Dating Insights](https://www.globaldatinginsights.com/news/student-ambassadors-vital-to-bumbles-campus-strategy/)
- "Bumble Honey" is open to undergraduates only. It has since expanded into "Queen Bee" (city community building) and "Local Bee" (postgraduate) ambassador tiers — [Bumble Honey FAQ](https://bumble.com/bumble-honey-ambassadors/faq); [Her Campus](https://www.hercampus.com/career/the-buzz-about-the-honeys/)
- A self-published portfolio piece by a former team member claims one campus campaign drove "15% user acquisition". This is unverified — [Contra](https://contra.com/p/qsm23bkv-campaign-marketing-bumble-honey)

**Hinge [Older case study, 2015–2016 relaunch]**
- Milken Institute says McLeod relaunched Hinge in October 2016 to push for more intentional dating. Fortune and Fast Company place the relaunch decision in 2015. McLeod described a new brand and a codebase rebuilt from scratch — [Milken Institute](https://milkeninstitute.org/events/global-conference-2020/speakers/justin-mcleod); [Fortune, Dec 2022](https://fortune.com/2022/12/21/hinge-ceo-mcleod/); [Fast Company](https://www.fastcompany.com/91456495/hinge-ceo-justin-mcleod-steps-down-succeeded-by-jackie-jantos)
- After the relaunch Hinge became Match's growth engine: about $550M revenue in 2024 and more than $500M in the first nine months of 2025 [Company-reported via press] — [Fast Company](https://www.fastcompany.com/91456495/hinge-ceo-justin-mcleod-steps-down-succeeded-by-jackie-jantos). Q4 2025 Hinge direct revenue was $186M (+26% YoY), with 1.9M payers (+17%) and RPP of $32.96 (+8%) [Filing] — [Match Q4 2025 results via search](https://finviz.com/news/298114/match-group-announces-fourth-quarter-and-full-year-results)

**The League [Older case study, 2014–2017]**
- The League launched in San Francisco in January 2015; one source says November 2014. Its waitlist was about 75,000 by February 2015 — [Business Insider India](https://businessinsider.in/the-league-a-tinder-for-the-elite-already-has-a-75000-person-waitlist/amp_articleshow/46191416.cms) — and over 100,000 by March 2015 — [ABC News](https://abcnews.com/Lifestyle/invite-dating-app-league-caters-elite/story?id=29515479)
- The NYC launch allowed only 2,500 people onto the app — [Business Insider India](https://businessinsider.in/tinder-for-elites-app-the-league-launches-in-new-york-and-only-2500-people-are-allowed-to-use-it/amp_articleshow/47190760.cms)
- **Density datapoint:** by 2017 The League typically launched a city with about 2,000 "founding members" at a 20–30% approval rate. That implies about 7,000–10,000 waitlisted applicants per city — [TechCrunch, May 2017](https://techcrunch.com/2017/05/26/dating-league-city-expansion/?ncid=rss)
- San Franciscans had more than 150,000 matches in the months after the January 2015 launch (a match count, not a member count) — [Business Insider India](https://businessinsider.in/the-league-a-tinder-for-the-elite-already-has-a-75000-person-waitlist/amp_articleshow/46191416.cms)

**Raya**
- Raya's waitlist exceeded 1.5M applicants as of 2023 — [Wikipedia: Raya](https://www.wikipedia.com/wiki/Raya_(app)). The WSJ reported 2.5M, while active users are "in the low six figures" — [Global Dating Insights](https://www.globaldatinginsights.com/featured/raya-waitlist-hits-decline-trend-breaking-2-5-million-users/)
- Startup Fortune (2026) headlines that Raya built the 2.5M-person waitlist "without spending a dollar on marketing". This is low-quality sourcing — [Startup Fortune](https://startupfortune.com/raya-built-a-25-million-person-waitlist-without-spending-a-dollar-on-marketing-and-that-is-the-business-lesson/)

**Lox Club (2020 onward)**
- The founder is **Austin Kevitch**, not "Austen Rosenfeld" as the brief said. He launched Lox Club in 2020, reportedly as a joke response to what he called "cringy" dating apps — [Wikipedia: Lox Club](https://en.wikipedia.org/wiki/Lox_Club)
- The NYT, cited by Wikipedia, reported 8 employees, 10,000+ members and a two-week waitlist. In early 2021 the company claimed a 20,000-person waitlist. Applicants are vetted before acceptance — [Wikipedia](https://en.wikipedia.org/wiki/Lox_Club); [Jewish Insider, Dec 2020](https://jewishinsider.com/2020/12/lox-club-jewish-dating/)
- Lox Club runs in-person events, for example in Miami — [CBS Miami](https://www.cbsnews.com/miami/news/lox-club-jewish-dating-app-in-person-event)

**Timeleft (2023 onward; dinners with strangers, city by city)**
- In an interview reporting August 2025 figures, the CEO gave €18M ARR, about 150,000 monthly participants and about 100 employees [Company-reported] — [Tim Frin Substack](https://timfrin.substack.com/p/inside-timelefts-journey-to-connecting)
- **Density lesson:** Timeleft expanded to 320+ cities in one year (2024), then retrenched to about 220. The CEO named opening 325 cities in a single year as one of its biggest challenges, because "many smaller cities fizzled due to limited participant density" — [Tim Frin Substack](https://timfrin.substack.com/p/inside-timelefts-journey-to-connecting)
- Its App Store listing claims 3–4M+ users and 200–250+ cities in 52–55 countries; figures vary by listing — [App Store](https://apps.apple.com/us/app/-/id6466442949). Fortune (Nov 2026, citing the NYT) says Timeleft, 222 and Real Roots each bring in "millions" in annual revenue — [Fortune](https://fortune.com/2026/11/22/222-real-roots-timeleft-friendship-apps-loneliness-startups/)

**Recent 2024–2026 launches**
- **Date Drop (Stanford, fall 2025):** a weekly single-match drop that grew out of the "Senior Scramble" game. About two-thirds of Stanford's roughly 7,500 undergraduates tried it, and another report says 5,000 users within six months. It spread to at least 10 campuses including Yale, Princeton and UC Davis, and raised about $2M (or $2.1M) — [Newser](https://www.newser.com/story/383458/a-matchmaking-algorithm-is-sweeping-campuses.html); [Stanford Daily, Oct 2025](https://stanforddaily.com/2025/10/09/matchmaking-platform-date-drop-weekly/); [TechCrunch, Feb 2026](https://techcrunch.com/2026/02/13/a-stanford-grad-student-created-an-algorithm-to-help-his-classmates-find-love-now-date-drop-is-the-basis-of-his-new-startup/)
- **Ditto (UC campuses, 2025):** an AI matchmaker run over iMessage that sends one match every Wednesday at 7pm.
  - Users: nearly 10K across Berkeley, UCSD and SJSU by May 2025 — [YPulse, May 2025](https://www.ypulse.com/newsfeed/2025/05/13/ditto-ai-is-a-new-dating-app-attracting-thousands-of-californian-college-students/). Later "42,000+ users across four college campuses, with over 25% of users coming through referrals" — [IT Brief](https://itbrief.news/story/ditto-raises-usd-9-2m-for-ai-imessage-dating-push)
  - One outlet says 200,000+ sign-ups across about 20–25 campuses — [Global Dating Insights](https://www.globaldatinginsights.com/editorial/ditto-ai-dating-200000-sign-ups/)
  - Funding: $9.2M in February 2026 — [FinancialContent](https://www.financialcontent.com/article/gnwcq-2026-2-3-ditto-raises-92m-to-replace-swiping-with-real-dates-for-college-students)
  - User counts vary widely across sources.
- **Sitch (NYC, late 2024):** an AI plus human matchmaker sold pay-per-setup, about $90 for 3 matches in NYC.
  - Users: 10,000+ profiles in NYC — [M13](https://m13.co/article/sitch-launches-ai-matchmaking-app-to-reinvent-modern-dating). By mid-2025 it was live in NYC, SF and LA — [TechCrunch, Jun 2025](https://techcrunch.com/2025/06/25/sitch-wants-to-fuse-human-personality-and-ai-for-matchmaking)
  - Funding: $6.7–7M raised in total — [Global Dating Insights](https://www.globaldatinginsights.com/news/sitch-reaches-6-7m-in-funding-and-tens-of-thousands-of-users/)
- **Thursday (London, launched 2021):** reached about 2M users. It then shut the app, citing "rapidly declining consumer interest", and pivoted to ticketed singles events in bars across about 60 cities. The search results did not give an exact shutdown date — [City AM](https://www.cityam.com/?p=2296926); [Global Dating Insights](https://www.globaldatinginsights.com/featured/thursday-shutters-dating-app-to-shift-focus-on-real-world-events/)

**Density theory**
- Andrew Chen's "atomic network" is the smallest network that can stand on its own. He prefers "100,000 users with a density of 30 connections/person [over] 1,000,000 who have a density of 2" — [andrewchen.com](https://andrewchen.com/how-to-solve-the-cold-start-problem-for-social-products/)
- Chen lists "city-by-city expansion sucks" among the reasons investors avoid dating apps — [andrewchen.com: Why investors don't fund dating](https://andrewchen.com/why-investors-dont-fund-dating/)
- An illustrative vendor calculation: 10,000 users spread across the US is about 30 per major city. After filters for gender, a 10-year age band and a 25 km radius, that leaves about 3–5 profiles in a user's deck [3rd-party est., illustrative] — [SkaDate](https://www.skadate.com/how-to-launch-a-dating-app-in-2026-solving-the-cold-start-problem)

### Inferences
- **Minimum "alive" density, my estimate:** about 2,000 active members in one metro is the smallest launch cohort with evidence behind it (The League's founding-member size, and NYC's 2,500 cap).
  - Assume roughly 20–30% of members pass a given user's gender, age and distance filters, and roughly 50–70% of those share relationship intent.
  - Then 2,000 actives gives each user about 200–400 relevant candidates. That is enough for daily curated picks for several weeks.
  - At 500 actives the deck runs dry within days.
  - Kismet should therefore aim for **2,000–5,000 actives in one metro, with a roughly balanced gender ratio, before marketing in a second metro**.
- **Campus or affinity groups are the fastest way to that density.** Date Drop and Ditto (2025–26) show that a weekly "drop" format can reach a large share of a closed community (about 65% of Stanford undergraduates) in months. The format concentrates activity into one moment, which hides low density.
- **Kismet should not repeat Timeleft's 2024 mistake.** Expanding to 300+ cities at once produced dead cities. Open a new city only after the previous one passes a density gate.

### Gaps
- No primary data was found on Hinge's original 2012–2013 friends-of-friends (Facebook graph) launch density.
- No launch-density details were found for Feeld.
- No quantitative "minimum MAU per city" threshold from any operator was found. The 2,000–5,000 figure above is my inference from The League's practice.
- Exact dates and metrics for the Thursday shutdown could not be confirmed.

---

## 2. Community-led and creator-led growth: TikTok and Instagram, ambassadors, referrals, waitlists and exclusivity

### Takeaway
In 2024–2026 the strongest dating-adjacent growth came from IRL formats people talk about online: run clubs, dinners, yacht parties and campus "drops". Founder and creator content amplifies those formats rather than replacing them. The best measured referral result found is Ditto's: over 25% of users came through referrals. Waitlists worked as demand signals and as density-control tools (The League, Raya, Lox Club). Rigorous, measured CAC data for creator programs was not found.

### Cited Findings

**IRL formats as acquisition (2024–2026)**
- **Lunge Run Club (NYC):** events grew from 20–30 people at the first run to 400–500 at recent ones. The co-founder, who also built the Lunge app, calls them the "largest singles event New York has ever seen". The app partners with Barry's and Orangetheory for fitness-meets-dating events — [CBS News](https://www.cbsnews.com/news/singles-run-clubs-ditching-dating-apps); [NBC New York](https://www.nbcnewyork.com/entertainment/the-scene/nyc-run-clubs-oversaturated-dating-market/5773033/)
- A New York singles-event company reported event attendance up 67% year on year — [VOA](https://voanews.com/a/new-york-city-residents-seeking-in-person-social-events-over-online-connections/7724830.html). Lululemon runs 60+ recurring clubs across North America and saw sign-ups rise — [CBS News](https://www.cbsnews.com/news/singles-run-clubs-ditching-dating-apps)
- Some singles say run clubs became "just as rife with drama as the dating apps" — [NBC New York](https://www.nbcnewyork.com/entertainment/the-scene/nyc-run-clubs-oversaturated-dating-market/5773033/)
- **Hinge's "One More Hour" fund** has given $2.3M to 100+ community groups in the US and UK since 2024, with $1.5M planned for 2026. It funds hiking groups, book clubs and similar communities, not dating events [Company-reported] — [Hinge newsroom, 2026](https://hinge.co/newsroom/one-more-hour-2026)
- **Ditto** said its $9.2M raise (Feb 2026) would fund yacht parties across the US through 2026 — [FinancialContent](https://www.financialcontent.com/article/gnwcq-2026-2-3-ditto-raises-92m-to-replace-swiping-with-real-dates-for-college-students)
- **Thursday** (2021–) gave up the app entirely for ticketed events — [City AM](https://www.cityam.com/?p=2296926)

**Founder and creator content**
- Kippo CEO David Park went viral on TikTok sharing insider dating-industry insights — [Global Dating Insights](https://www.globaldatinginsights.com/news/the-dating-app-ceo-thats-going-viral-on-tiktok/)
- A newsletter uses the dating app Monet as a case study in founders using personal TikTok as an "extremely powerful marketing channel", with caveats — [TikTok Tips Substack](https://tiktoktips.substack.com/p/how-founders-can-leverage-their-personal-58a)
- Bumble's TikTok approach combined influencer partnerships with direct-response TikTok ads. A promotional agency write-up claims a 5x lift in installs (unverified) — [House of Marketers](https://houseofmarketers.com/how-bumble-uplifted-app-installs-by-5x-with-tiktok-marketing/)
- Street-interview "love" accounts such as Hopeless Romantic Society (NYC) are a durable TikTok genre [2022]. No source tied one to a specific app's growth — [NYU Journalistic Inquiry, Medium](https://medium.com/nyu-journalistic-inquiry/why-do-people-like-street-interviews-about-love-so-much-3e1dccb7bcd8)
- Snack, a video-first dating app, said it "took three years to get the first 50,000 users; for the next 50,000, we needed three weeks". The jump followed an April 2021 rebrand [Older case study, 2021] — [Crunchbase News](https://news.crunchbase.com/media-entertainment/qa-kim-kaplan-of-tiktok-meets-tinder-dating-app-snack)

**Ambassadors and referrals**
- Bumble Honey has run for years and expanded into city-level (Queen Bee) and postgraduate (Local Bee) tiers — [Her Campus](https://www.hercampus.com/career/the-buzz-about-the-honeys/); [Bumble](https://bumble.com/bumble-honey-ambassadors/faq)
- Ditto: "over 25% of users coming through referrals" (42,000+ users, early 2026) — [IT Brief](https://itbrief.news/story/ditto-raises-usd-9-2m-for-ai-imessage-dating-push)
- Tinder's 2012 sorority-to-fraternity loop worked as a social referral mechanic. A blog claims it brought 10,000+ users (low-quality source) — [ReferralCandy](https://referralcandy.com/blog/tinder-marketing-strategy/)

**Waitlists and exclusivity**
- The League: waitlist of 75K in February 2015 and 100K+ in March 2015. It launched cities with about 2,000 founding members at 20–30% approval — [BI India](https://businessinsider.in/the-league-a-tinder-for-the-elite-already-has-a-75000-person-waitlist/amp_articleshow/46191416.cms); [ABC News](https://abcnews.com/Lifestyle/invite-dating-app-league-caters-elite/story?id=29515479); [TechCrunch 2017](https://techcrunch.com/2017/05/26/dating-league-city-expansion/?ncid=rss)
- Raya: waitlist of 1.5M–2.5M against low-six-figure active users. It reports 50%+ annual revenue growth and profitability since 2021 at $24.99–$49.99/month [Company-reported via press] — [Global Dating Insights](https://www.globaldatinginsights.com/featured/raya-waitlist-hits-decline-trend-breaking-2-5-million-users/); [Startup Fortune](https://startupfortune.com/raya-built-a-25-million-person-waitlist-without-spending-a-dollar-on-marketing-and-that-is-the-business-lesson/)
- WIRED reported that Gen Z makes up 40% of Raya's applicants and new members (as relayed) — [Roast.dating](https://roast.dating/blog/raya-statistics)
- Lox Club: a 20,000-person waitlist (early 2021) and a two-week waitlist with vetting — [Wikipedia](https://en.wikipedia.org/wiki/Lox_Club); [Jewish Insider](https://jewishinsider.com/2020/12/lox-club-jewish-dating/)

### Inferences
- **For Kismet, a waitlist is both a density tool and a marketing tool.** Gate each metro, for example "NYC opens when 5,000 people are in line". Then approve roughly 2,000 founding members with a balanced gender ratio and ask each applicant to invite friends to move up the line. This combines The League's founding-member mechanic with Ditto's referral share of 25% or more.
- **A give/get Plus referral is low cost on the web.** A free month of Plus costs Kismet nothing in cash because there is no app-store fee, so it can be generous. No measured dating-specific give/get results were found, so Kismet should A/B test reward size.
- **Relationship-intent positioning fits IRL formats.** Run clubs, supper clubs and Timeleft-style dinners give TikTok and Instagram content a reason to exist: "we hosted 40 singles; 6 couples are still dating". The events also seed density in exactly the place they are held.

### Gaps
- No measured CAC, CPI or install-attribution data for creator partnerships or founder-led content in dating was found for 2024–2026.
- No measured results from give/get Plus referral programs at any dating app were found; the search budget ran out before a dedicated query.
- No hard figures were found on "date drops" as a TikTok content format, beyond the Date Drop and Ditto launches described above.

---

## 3. SEO and content: do dating apps get meaningful acquisition from content?

### Takeaway
Organic search is a minority channel for dating, and what exists is mostly brand search:
- Organic search was about 12% of dating-site traffic in 2022, against about 75% direct.
- About 90% of Hinge's organic traffic lands on its homepage.
- Generic head terms ("dating apps", about 135K monthly searches) are dominated by publishers and affiliates.

Local landing pages ("dating in [city]") and intent-specific content are the realistic SEO opportunities for a new web app. Content's main value is supporting a web-first funnel, not driving scale on its own.

### Cited Findings
- Keyword volume figures are undated, from vendor reports:
  - "Dating apps" gets about 135K monthly searches and "dating sites" about 90.5K — [AirOps: HER](https://www.airops.com/growth-strategies/herapp-3f7k9b2x1q)
  - A separate AirOps report gives "dating sites" about 60K — [AirOps: Hinge](https://www.airops.com/growth-strategies/hinge-7v2n8m3k9p). The two conflict.
- tinder.com receives about 1.08M monthly organic visits, roughly three times Hinge's. About 90% of Hinge's organic traffic hits the homepage, meaning brand searches [3rd-party est.] — [AirOps: Hinge](https://www.airops.com/growth-strategies/hinge-7v2n8m3k9p)
- Similarweb, March 2022: worldwide dating-site traffic was 74.5% direct and 12.3% organic search; for US relationship sites, organic search was 11.4% [Older data, 2022] — [Similarweb](https://similarweb.com/corp/blog/research/business-benchmarking/online-dating-benchmarks/)
- Dating-advice publishers are large incumbents: datingadvice.com had about 5.22M visits (October 2025) and datingnews.com about 5.66M (January 2026) [3rd-party est.] — [Semrush: datingadvice.com](https://cw.semrush.com/website/datingadvice.com/overview); [Semrush: datingnews.com](https://www.semrush.com/website/datingnews.com/overview/)
- Affiliate and review sites crowd generic dating SERPs, and some competitive dating keywords cost $5–15 per click — [ClickDo](https://www.clickdo.co.uk/internet-marketing/?p=6369)
- Location terms such as "dating in New York" are bottom-of-funnel and suit location pages — [Yellowhead organic growth playbook](https://www.yellowhead.com/wp-content/uploads/organic-growth-for-dating-app-playbook.pdf)

### Inferences
- **SEO priorities for Kismet, in order:**
  1. City pages ("relationship-minded singles in Austin", "serious dating app NYC") tied to the cities Kismet actually opens, with waitlist counts and event listings.
  2. Intent and long-tail content ("apps for serious relationships", "Hinge alternatives", "how to find a relationship in your 30s").
  3. Event pages, which earn local links.
- Kismet should expect SEO to deliver a meaningful minority share of sign-ups at best, not the primary engine. That expectation fits the roughly 12% organic share in 2022 and the brand-heavy pattern above.
- Because Kismet is web-only, organic and social traffic can land directly on sign-up and Stripe checkout. That makes content more valuable per visit than it is for app-only competitors, which lose 30–50% of users at the app-store install step. That 30–50% figure is my assumption, not sourced.

### Gaps
- No dated, authoritative 2025–2026 keyword volumes were found; the AirOps figures conflict and are undated.
- No data was found on the share of sign-ups that any dating app attributes to SEO or content.
- An "So Syncd SEO case study" (AIOSEO) appeared in results, but its figures were not retrieved — [AIOSEO](https://aioseo.com/trends/so-syncd-seo-case-study/)

---

## 4. Paid acquisition benchmarks, LTV, LTV:CAC, and web-billing economics after Epic v. Apple

### Takeaway
Hard dating-specific 2024–2026 CPI data is scarce. The best US figures are older:
- CPI of about $3.55 for North America and $3.70 for iOS (Liftoff 2022), and $3.92 for the US (AppsFlyer 2023).
- Only about 1.4% of dating installs became subscribers (Liftoff, undated, likely pre-2022).
- Apple Search Ads dating CPT is about $2.86–$4.00 (2025–26, weak source).

Together these imply a paid cost per subscriber of roughly $190–$290 for purely install-optimized buying. Purchase-optimized campaigns reported about $50 per in-app purchase (2022). Against modeled 12-month LTVs of about $50–$160 at Kismet's prices, paid-only growth is marginal to negative.

Web billing is a real structural advantage. App stores take 15–30%; web processors take about 2–5%. Match saved $43M in IAP fees in Q3 2025 alone by shifting payers to alternative payments. But one controlled test found web checkout earned $0.93 for every $1 of IAP revenue after fees, because checkout conversion was lower.

### Cited Findings

**CPI, CPT, conversion and retention benchmarks**
- **Liftoff 2022 Dating Apps Report** [Vendor benchmark, older 2022]:
  - Average CPI $2.65; North America about $3.55; iOS (global) about $3.70.
  - Cost per in-app purchase averaged $49.93.
  - Registration rate about 50%, meaning a 50% drop-off between install and registration.
  - iOS users purchase about 2x as often as Android users.
  - Sources: [Liftoff 2022 report PDF](https://content.liftoff.io/hubfs/aaa_Reports/2022/2022%20Dating%20Apps%20Report%20-%20EN.pdf); [Liftoff summary](https://info.liftoff.io/en/2022-dating-apps-report)
- AppsFlyer dating benchmark, US, from 2023: CPI of about $3.92. The summary says Android and iOS combined, but the page URL is Android-specific [Vendor benchmark, 2023] — [AppsFlyer](https://www.appsflyer.com/benchmarks/dating/dating/dating---overall/android/united-states/2023-01-01/overall)
- Liftoff analysis: dating apps' install-to-subscription rate is about 1.37%, similar to low-cost subscription apps and below the 2.73% average for all subscription apps [Vendor benchmark, date unclear, likely pre-2022] — [Global Dating Insights](https://www.globaldatinginsights.com/news/read-this-excellent-new-report-on-subscription-app-engagement-acquisition/)
- Adjust, global and not dating-specific: average CPI across all apps rose from $1.37 in 2023 to $1.46 in 2024 — [Adjust: state of dating apps](https://www.adjust.com/blog/state-of-dating-apps/)
- Adjust, dating, global:
  - Install-per-mille fell from 3.73 to 2.2, which Adjust attributes to competition and pricing pressure — [Adjust: Valentine's Day trends 2025](https://www.adjust.com/blog/valentines-day-app-trends-2025/)
  - Day-30 retention fell from 6% to 5% in 2024 and recovered to 6% in 2025 — [Adjust](https://www.adjust.com/blog/state-of-dating-apps/)
- Apple Search Ads:
  - Dating CPT: one table gives $4.00 average CPT, $12.00 CPI and 33% conversion; another gives a $2.86 median CPT for 2026. Both are weakly sourced [Vendor benchmark] — [RocketShip HQ](https://www.rocketshiphq.com/?p=5305); [RocketShip HQ](https://www.rocketshiphq.com/?p=5321)
  - US median CPT across all categories is $1.91 (AppTweak 2025) — [AppTweak](https://www.apptweak.com/aso-blog/apple-ads-benchmarks)
- Admiral Media (2026) warns that iOS and Android revenue per user can differ about 2x within the same app, so CPI should be judged against LTV per platform — [Admiral Media](https://admiral.media/mobile-app-marketing-benchmarks-2026/)

**Subscription retention and LTV (cross-category, RevenueCat)**
- RevenueCat State of Subscription Apps 2025 [Vendor benchmark]:
  - Nearly 30% of annual subscriptions are cancelled (auto-renew off) in the first month.
  - Apps with cheap annual plans retain up to 36% of subscribers after a year, against 6.7% for high-priced monthly plans.
  - Median trial conversion is 9.8% for high-priced apps and 4.3% for low-priced apps.
  - 82% of trial starts happen on install day.
  - Sources: [RevenueCat SOSA 2025 launch post](https://revenuecat.com/blog/company/the-state-of-subscription-apps-2025-launch); [Subscription Insider](https://subscriptioninsider.com/article-type/news/revenuecats-state-of-subscription-apps-2025-report-ais-dominance-retention-challenges-and-the-shift-away-from-pure-subscriptions)
- An older RevenueCat report found about 13.8% of monthly subscribers still active after one year, against 33.9% on annual plans. The 2026 report finds 20% of churned monthly subscribers reactivate within a year (6–36% by category), against about 5% for annual — [RevenueCat: monthly subscriptions](https://www.revenuecat.com/blog/growth/monthly-subscriptions-when-to-offer); [RevenueCat SOSA 2026 insights](https://www.revenuecat.com/sosa-2026-insights-part-2)
- Dating-specific commentary:
  - Annual-plan take rates run lower in dating than in comparable categories, because users hope to leave — [appsops.store, 2026](https://appsops.store/blog/dating-app-subscription-pricing-2026)
  - A price-ratio heuristic estimates Tinder Plus users stay about 3 months. This is an inference from list prices, not measured data — [HackerNoon](https://hackernoon.com/the-annual-plan-ratio-trick-that-prints-ltv)

**Incumbent payer economics [Filing]**
- Match Group FY2025: revenue about $3.49B (flat); payers 14.165M (vs 14.898M in 2024, down about 5%); RPP $20.09 per month (vs $19.12) — [Match Q4 2025 release via Finviz](https://finviz.com/news/298114/match-group-announces-fourth-quarter-and-full-year-results)
- Tinder, Q4 2025: direct revenue $464M (-3%), 8.8M payers (-8%), RPP $17.63 (+5%). Tinder's 2026 marketing budget rose by $50M to about $230M — [same](https://finviz.com/news/298114/match-group-announces-fourth-quarter-and-full-year-results); [Match Q4 2025 earnings call transcript](https://www.aol.com/finance/match-group-mtch-q4-2025-234457141.html)
- Hinge, Q4 2025: 1.9M payers, RPP $32.96 — [same](https://finviz.com/news/298114/match-group-announces-fourth-quarter-and-full-year-results)
- A later summary reports Match Q1 2026 RPP of $20.90 (+10%) with 13.5M payers (-5%) — [Match Q4 2025 results summary](https://finance.yahoo.com/news/match-group-mtch-q4-2025-234457444.html)
- Bumble Inc.:
  - Q4 2025: total paying users 3.3M (-20.5%); total ARPPU $22.20 (+7.9%); Bumble App ARPPU $27.61 (vs $25.17); revenue $224.2M (-14.3%).
  - FY2025: 3.7M paying users (-11.5%); ARPPU $21.64.
  - Sources: [Bumble Q4 2025 release via Barchart](https://www.barchart.com/story/news/697113/bumble-inc-announces-fourth-quarter-and-full-year-2025-results); [Nasdaq](https://www.nasdaq.com/articles/compared-estimates-bumble-bmbl-q4-earnings-look-key-metrics)

**Web billing and the Epic v. Apple anti-steering ruling**
- On April 30, 2025 the court found Apple in violation of the 2021 anti-steering injunction. It ordered Apple to allow external purchase links without its commission and anti-steering frictions — [MacRumors, Apr 30, 2025](https://www.macrumors.com/2025/04/30/apple-app-store-anti-steering-injunction-violation)
- A December 2025 report says Apple won on appeal against the ban on charging any commission on linked-out purchases. The details and the resulting fee level were not verified in this session — [9to5Mac, Dec 11, 2025](https://9to5mac.com/2025/12/11/apple-defeats-ban-on-charging-commission-on-linked-out-purchases-from-ios-apps/)
- As of June 2025 the US ruling applies only to the US App Store storefront — [Paddle](https://paddle.com/blog/apple-vs-epic-app-store-changes)
- App stores take 15–30% of subscription transactions; web processors typically take 2–5%. Fee savings alone do not guarantee higher net revenue — [Airbridge](https://www.airbridge.io/en/blog/does-web-to-app-improve-profitability)
- **The key caution:** in a controlled RevenueCat test, web subscriptions generated $0.93 for every $1.00 earned through IAP, even after the full App Store fee savings. The app was a subscription audio app, not dating — [Airbridge citing RevenueCat](https://www.airbridge.io/en/blog/does-web-to-app-improve-profitability); [RevenueCat IAP vs web test](https://www.revenuecat.com/blog/company/iap-vs-web-purchases-conversion-test.md)
- RevenueCat 2025 data, as cited by RocketShip: web-payment apps keep about 85–97% of revenue, against 70–85% through IAP — [RocketShip HQ](https://www.rocketshiphq.com/?p=5518)
- Paddle anecdote: one app (Stoikk) saw a "slight uplift" in conversion after moving to web checkout. Paddle sells web checkout — [Paddle](https://paddle.com/blog/apple-vs-epic-app-store-changes)
- FunnelFox, State of Web2App 2026 [Vendor benchmark]:
  - 82% of top-grossing apps used web-to-app funnels in 2025, up from about 46% in 2024.
  - "Funnel scalers" route about 90% of subscription revenue through the web.
  - Sources: [FunnelFox](https://funnelfox.com/state-of-web2app-2026); [StreetInsider](https://www.streetinsider.com/Globe+Newswire/FunnelFox+Releases+the+State+of+Web2app+2026+Report/25865135.html)
- **Match Group's realized savings:**
  - Q3 2025: lower in-app fees saved $43.0M as payers shifted to alternative payments, partly offset by $4.5M in added card-processing fees [Filing, via secondary summary] — [FourWeekMBA](https://fourweekmba.com/ai-match-group-filing-ai-tokens-staff-lift-product-costs-14/)
  - 2026 outlook: about $90M in payment savings — [Seeking Alpha, Nov 2025](https://seekingalpha.com/news/4515328-match-group-outlines-90m-in-2026-payment-savings-and-signals-spring-2026-tinder-relaunch). An investor-conference figure was $65M+, against about $700M in annual app-store fees — [Investing.com, Citi conference 2025](https://ng.investing.com/news/transcripts/match-group-at-citis-2025-conference-strategic-shift-and-ai-focus-93CH-2090098)
  - The Google settlement lets Match use its own billing on Android at 11% for subscriptions and 26% for one-off purchases, against Google's 15% and 30% — [AOL/CNN](https://www.aol.com/tinder-owner-match-group-settles-131130636.html)
  - Match's CFO called app-store fees the company's biggest expense (2024) — [PYMNTS](https://www.pymnts.com/?p=1153401). Hinge's CEO said Hinge might offer its own payment system by the end of 2025 — [DatingNews](https://www.datingnews.com/apps-and-sites/hinge-eyes-direct-payment-system-to-cut-app-store-costs/)
- A survey suggests many iOS users would need a discount of up to 20% to switch to paying outside the App Store — [Digital Music News, Jun 2025](https://www.digitalmusicnews.com/2025/06/23/hinge-payment-processing-comments-dsps/)
- Stripe's standard US card pricing is 2.9% + $0.30 per transaction, plus about 0.7% for Stripe Billing [Training knowledge, unverified this session] — [Stripe pricing](https://stripe.com/pricing). Apple's Small Business Program rate is 15% for developers under $1M in proceeds [Training knowledge, unverified] — [Apple](https://developer.apple.com/app-store/small-business-program/)

### Inferences (my calculations; assumptions stated)

**Kismet's payment fee on web, using Stripe at 2.9% + $0.30 plus 0.7% Billing:**

| Plan | Fee | Share of price |
|---|---|---|
| $19.99 monthly | about $0.88, or about $1.02 with Billing | about 4.4–5.1% |
| $44.97 quarterly | — | about 3.6–4.3% |
| $119.88 annual | — | about 3.2–3.9% |

Native IAP would take 15–30%. On a $19.99 monthly plan, web billing keeps about $2–5 more per payment.

**Modeled LTV per new payer (revenue, before COGS):**

| Plan | Assumption | LTV gross (net of Stripe) |
|---|---|---|
| Monthly $19.99, conservative | 2.5 payments (dating's front-loaded churn) | ~$50 (~$48) |
| Monthly $19.99, base | 3.5 payments (≈ Tinder Plus ~3-month heuristic) | ~$70 (~$67) |
| Monthly $19.99, optimistic | 5.67 payments in 12 months (geometric churn ≈15%/mo, matching RevenueCat's 13.8% one-year retention) | ~$113 (~$108) |
| Quarterly $44.97 | 35–50% renewal per quarter | ~$69–$90 |
| Annual $119.88, 2-year | 20–35% year-2 renewal | ~$144–$162 |

**Modeled paid cost per new subscriber:**

| Buying approach | CPI | Install-to-subscriber rate | Cost per subscriber |
|---|---|---|---|
| Install-optimized | $2.65–$3.92 | 1.37% | ~$193–$286 |
| Install-optimized | $2.65–$3.92 | 2.73% | ~$97–$144 |
| Purchase-optimized | — | — | ~$50 per first purchase (Liftoff 2022) |

A web funnel avoids the install step, but a sign-up-to-pay step replaces it. With no web-funnel dating benchmark available, the range is wide: **about $50–$290 per paying subscriber**.

**LTV:CAC for Kismet:**
- At $50 CAC: monthly LTV:CAC is about 1.0–2.3, and annual about 2.9–3.2.
- At $150+ CAC: below 1, except for annual plans.
- The usual subscription target is LTV:CAC ≥ 3 with payback under about 12 months. That is a general convention, not a dating-specific source.
- Conclusion: paid ads only clear that bar if Kismet (a) pushes plan mix toward quarterly and annual, (b) buys on purchase events, not installs or sign-ups, and (c) keeps paid as a top-up to organic, event and referral acquisition.

**Paid-only replacement spend at $1M ARR:**
- About 4,800 payers at 15–25% monthly churn means replacing about 725–1,200 payers per month.
- At $150 CAC that costs about $109k–$181k per month, against about $83k MRR.
- **Purely paid growth is unprofitable at Kismet's price points** unless CAC is near $50.

**Incumbent benchmark:** Tinder's 2026 marketing budget (~$230M) divided by 8.8M payers is about **$26 of marketing per payer per year**. Incumbents live on brand and organic. A newcomer cannot buy its way to their economics.

**The web-billing edge is real but not free:**
- Kismet already keeps 95–97% of gross. When it ships native, it should keep web checkout as the default and use US external-purchase links, as the April 2025 order allows; the December 2025 appeal may reintroduce some Apple commission, so verify before building around this.
- It should measure web-checkout conversion against IAP rather than assume the fee saving is pure profit, given RevenueCat's $0.93-per-$1 result.

### Gaps
- No 2024–2026 US dating-specific CPI, cost per registration or cost per subscriber by channel (Meta, TikTok, Apple Search Ads) was retrieved. Business of Apps' 2025 Dating App Report and Benchmarks pages exist but are paywalled or were not retrievable — [Business of Apps](https://www.businessofapps.com/data/dating-app-report/)
- No dating-category retention curves by plan length (monthly, quarterly, annual) were found. The RevenueCat category breakouts are in the full report, which was not accessible.
- No dating-specific web-checkout conversion data was found.
- The details of the December 2025 appeal (Apple allowed to charge commission on linked-out purchases) and the current fee level in 2026 could not be verified.
- Match's full-year 2025 selling and marketing expense was not retrieved. The search summary showed about $151M, which looks like a quarterly figure.

---

## 5. Native vs web: is a PWA-only dating app viable, and when to ship native?

### Takeaway
A PWA-only dating app is technically workable but structurally handicapped on iPhone:
- iOS shows no install prompt, so users must add the app to the Home Screen manually.
- Push notifications only work after that Home Screen install.
- There is no App Store search or Apple Search Ads presence.

Kismet's web-first stance suits a web-to-app funnel and fee-free billing. Shipping native, iOS first, should follow once one metro has proven density, because iOS users purchase about 2x as often as Android users and App Store search is a major discovery surface for "dating app" intent.

### Cited Findings
- **Install friction:** Safari does not support `beforeinstallprompt`, so there is no install prompt for PWAs on iPhone. A site can only show a banner pointing users to the Share menu — [MagicBell](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide); [MobiLoud](https://www.mobiloud.com/blog/progressive-web-apps-ios)
- **Recent change:** MobiLoud, citing WebKit, says that since iOS 26 "Open as Web App" is on by default for every site; before, the site had to request it in its manifest — [MobiLoud](https://www.mobiloud.com/blog/progressive-web-apps-ios)
- **Push requires a Home Screen install on iOS.** A site in a normal Safari tab cannot send push notifications — [MagicBell](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)
- One source says Safari is the only iOS browser that fully supports installing PWAs and that Chrome on iOS cannot add one. Attribution among the search results is uncertain, and the claim may be outdated for recent iOS versions, so verify it — [DEV Community](https://dev.to/niscontractor/challenges-with-ios-pwa-13ho)
- A developer post about building a dating app as a PWA said the iOS limitations "aren't deal-breakers" and that most requested features have fallbacks. This is anecdotal, and which result it came from is uncertain (likely Tigren) — [Tigren](https://www.tigren.com/?p=80784)
- iOS users register more often and purchase about twice as often as Android users in dating [2022] — [Liftoff 2022](https://content.liftoff.io/hubfs/aaa_Reports/2022/2022%20Dating%20Apps%20Report%20-%20EN.pdf)
- Apple Search Ads is a meaningful dating channel (CPT about $2.86–$4.00, reported conversion about 33%) that only native apps can use — [RocketShip HQ](https://www.rocketshiphq.com/?p=5305)
- Web-to-app is now mainstream for subscription apps: 82% of top-grossing apps used it in 2025 — [FunnelFox](https://funnelfox.com/state-of-web2app-2026)
- Recent dating entrants avoided the app-store cold start entirely: Ditto runs over iMessage — [Her Campus](https://hercampus.com/wellness/what-is-ditto-ai-matchmaking-app-college-students/) — and Date Drop ran as a campus web or email weekly drop — [Stanford Daily](https://stanforddaily.com/2025/10/09/matchmaking-platform-date-drop-weekly/)

### Inferences
- **The PWA is viable for the density-building phase.** Waitlist, events, weekly-drop or curated-picks formats, and email or SMS notifications all work on the web. Formats that need only weekly or daily engagement (drops, curated picks) are much less dependent on push than swipe feeds.
- **When to ship native, my suggested triggers:**
  1. Week-4 retention is limited by missed notifications. For example, a large share of active users never complete the Home Screen install.
  2. The first metro clears about 2,000–5,000 actives and Kismet starts spending on paid acquisition, which favors App Store and Apple Search Ads presence.
  3. Monthly paid spend passes about $20–50k, so measurement through SKAN or AdAttributionKit matters.
- **Recommended path:**
  1. Wrap the existing web app with Capacitor, or rebuild with Expo/React Native, to get App Store presence quickly. Note the risk: App Review guideline 4.2 can reject apps that are merely website wrappers (Apple policy; not verified this session).
  2. Keep Stripe web checkout as the primary purchase path and use US external-purchase links.
  3. Offer IAP as a fallback only if A/B tests show web checkout loses more than the fee saving.

### Gaps
- No data was found on how dating PWAs actually perform: install rate, push opt-in or retention against native.
- No Sensor Tower or App Store search-volume data for "dating app" keywords was retrieved. Sensor Tower's Q1 and Q3 2025 US dating posts exist but were not readable — [Sensor Tower Q3 2025](https://sensortower.com/blog/2025-q3-ios-top-5-dating-revenue-us-64c9b6bbe1714cfff1c9d0e8)
- Capacitor vs Expo trade-offs and App Store rejection rates for wrapped web apps were not researched.

---

## 6. Revenue math: payers and MAU needed for $1M, $5M and $10M ARR, and comparable apps

### Takeaway
At Kismet's list prices, blended ARPPU is about **$13.70–$17.20 per month** depending on plan mix, assuming no add-ons. That is below Tinder ($17.63), Bumble App ($27.61) and Hinge ($32.96).

| ARR milestone | Payers needed | MAU at 3–10% payer conversion |
|---|---|---|
| $1M | about 4,800–6,100 | about 50K–200K |
| $5M | about 24K–30K | about 240K–1.0M |
| $10M | about 48K–61K | about 480K–2.0M |

Comparable independents at these levels include:
- **Lox Club:** about $1.5M estimated, with about 8 staff early on.
- **Coffee Meets Bagel:** about $25M in 2018, with about 50–100 staff.
- **Timeleft:** €18M ARR with about 100 staff.
- **Feeld:** £48.9M in 2024, profitable.

### Cited Findings (inputs)
- Kismet prices, from the brief, are $19.99/month, $44.97/quarter ($14.99/mo) and $119.88/year ($9.99/mo).
- Benchmark monthly revenue per payer [Filing]:
  - Match Group FY2025: $20.09
  - Tinder Q4 2025: $17.63
  - Hinge Q4 2025: $32.96
  - Sources: [Match Q4 2025](https://finviz.com/news/298114/match-group-announces-fourth-quarter-and-full-year-results)
  - Bumble Inc. FY2025: $21.64
  - Bumble App Q4 2025: $27.61
  - Sources: [Bumble Q4 2025](https://www.barchart.com/story/news/697113/bumble-inc-announces-fourth-quarter-and-full-year-2025-results)
  - Raya lists $24.99–$49.99 per month — [Global Dating Insights](https://www.globaldatinginsights.com/featured/raya-waitlist-hits-decline-trend-breaking-2-5-million-users/)
- Sitch's alternative model is pay-per-setup, about $90 for 3 matches in NYC — [Global Dating Insights](https://www.globaldatinginsights.com/featured/sitch-bets-on-intentional-dating-with-ai-powered-matchmaker-model/)

**Comparable smaller dating and social apps (revenue and team size)**

| App | Revenue | Team / users | Evidence type & source |
|---|---|---|---|
| Lox Club | ~$1.5M/yr (Dealroom est.); $1.63M (Prospeo est.) | ~8 employees, 10K+ members (NYT via Wikipedia, ~2021) | 3rd-party est. — [Dealroom](https://app.dealroom.co/companies/lox_club); [Prospeo](https://prospeo.io/c/lox-club); [Wikipedia](https://en.wikipedia.org/wiki/Lox_Club) |
| Coffee Meets Bagel | >$25M gross (2018); ~$36M est. (2024, Wikipedia); $15.8M est. (RocketReach) — conflicting | ~47–106 employees (2026 estimates); raised $21.9M | 2018 reported; rest 3rd-party est. — [Gaps](https://gaps.com/coffee-meets-bagel/); [CB Insights](https://www.cbinsights.com/company/coffee-meets-bagel/financials); [Wikipedia](https://en.wikipedia.org/wiki/Coffee_Meets_Bagel); [Revelio Labs](https://www.reveliolabs.com/companies/coffee-meets-bagel/employees) |
| Timeleft | €18M ARR (Aug 2025) | ~100 employees; ~150K monthly participants | Company-reported — [Substack interview](https://timfrin.substack.com/p/inside-timelefts-journey-to-connecting) |
| Feeld | 2023: ~£39.5M (nearly doubled); 2024: £48.9M (+26%), £9.3M pre-tax profit (2023: £6M); 2025: ~£64M (+31–32%), with conflicting profit (£8.9M post-tax vs £11.4M pre-tax) and a reported £3.8M dividend | Team size not found; ~14M total users (2025, reported) | Companies House via press — [Global Dating Insights 2024](https://www.globaldatinginsights.com/news/feelds-profits-climb-26-after-surge-in-vanilla-monogamous-users/); [GDI turnover](https://www.globaldatinginsights.com/news/feeld-sees-doubled-39-5-million-turnover-through-unique-niche/); [GDI 2025](https://www.globaldatinginsights.com/from-the-web/feeld-revenue-2025-85-million/); [DatingGroup](https://www.datinggroup.in/feeld-dating-app/) |
| Raya | Not disclosed; >50% annual growth, profitable since 2021 | Active users "low six figures" | Company-reported via press — [GDI](https://www.globaldatinginsights.com/featured/raya-waitlist-hits-decline-trend-breaking-2-5-million-users/) |
| Thursday | Not disclosed | ~2M users; app shut, pivoted to events | Press — [City AM](https://www.cityam.com/?p=2296926) |
| Grindr (scale reference) | Q3 2025 revenue ~$116M (+30% YoY) | — | Filing via press — [Barchart](https://www.barchart.com/story/news/36307709/should-you-buy-the-dip-in-grindr-stock) |
| Hinge (scale reference) | ~$550M (2024); >$500M in 9M 2025 | 1.9M payers (Q4 2025) | Filing/company — [Fast Company](https://www.fastcompany.com/91456495/hinge-ceo-justin-mcleod-steps-down-succeeded-by-jackie-jantos) |

- Feeld says it doubled revenue partly through paywall A/B testing with Adapty [Vendor case study] — [Adapty](https://adapty.io/fr/case-studies/feeld/)

### Inferences (my calculations)

**Blended monthly ARPPU at Kismet list prices (subscriptions only, gross of Stripe fees):**
- Monthly-heavy mix (60% monthly / 25% quarterly / 15% annual): **$17.24**
- Balanced mix (40/30/30): **$15.49**
- Annual-heavy mix (25/25/50): **$13.74**
- All-monthly: $19.99

**Payers needed (ARR ÷ (ARPPU × 12)) and implied MAU at 3%, 5% and 10% payer-to-MAU conversion:**

| ARPPU scenario | ARR | Payers | MAU @3% | MAU @5% | MAU @10% |
|---|---|---|---|---|---|
| Monthly-heavy $17.24 | $1M | 4,834 | 161K | 97K | 48K |
| | $5M | 24,169 | 806K | 483K | 242K |
| | $10M | 48,337 | 1.61M | 967K | 483K |
| Balanced $15.49 | $1M | 5,380 | 179K | 108K | 54K |
| | $5M | 26,899 | 897K | 538K | 269K |
| | $10M | 53,798 | 1.79M | 1.08M | 538K |
| Annual-heavy $13.74 | $1M | 6,065 | 202K | 121K | 61K |
| | $5M | 30,325 | 1.01M | 607K | 303K |
| | $10M | 60,650 | 2.02M | 1.21M | 607K |
| Hinge-like $32.96 (with add-ons) | $1M | 2,528 | 84K | 51K | 25K |
| | $5M | 12,642 | 421K | 253K | 126K |
| | $10M | 25,283 | 843K | 506K | 253K |

**What the table implies for Kismet:**
- **$1M ARR is reachable from 2–4 dense metros.** It needs about 5–6K payers. At 5–10% conversion, that is about 50–120K MAU, for example 3 metros with 20–40K MAU each.
  - At that size, Lox Club-style teams (about 8 people) have operated, though Lox Club's revenue figures are estimates.
- **$5M ARR needs about 25–30K payers and about 250K–1M MAU.** That means roughly 10–20 active metros or a national niche. Timeleft reached €18M ARR with about 100 staff, but with a per-event ticket model, not subscriptions.
- **$10M ARR needs about 50–60K payers and about 0.5–2M MAU.** Coffee Meets Bagel ran at about $25M (2018) with roughly 50–100 staff, and Feeld at about £49M (2024) is far larger. $10M ARR typically implies a team of roughly 20–50. This is an inference; no direct source was found.
- **ARPPU levers:** Kismet's annual plan (effectively $9.99/month) drags ARPPU well below Tinder's $17.63 RPP. Hinge's $32.96 shows relationship-intent users pay more when there is a premium tier and à la carte items such as roses or boosts.
  - Adding a higher tier (for example "Kismet Select") or consumables could plausibly lift blended ARPPU to about $20–25 per month.
  - At $22, payer requirements drop about 20–35% against the table above (calculation: $1M ÷ ($22 × 12) ≈ 3,790 payers).
- **Annual-heavy mixes need more payers for the same ARR,** but they lower churn and fund CAC up front. Because ARR counts recurring run-rate, annual plans improve cash and payback more than they improve ARR.

### Gaps
- No sourced payer-to-MAU conversion rates for Tinder, Hinge or Bumble were retrieved. The 3–10% range comes from the brief and is not validated.
- No reliable team sizes were found for Feeld or Raya, or for any app at exactly $5M or $10M ARR.
- Lox Club's and Coffee Meets Bagel's current revenue is only available as third-party estimates, and those estimates conflict.
- The League's revenue before acquisition was not found.

---

## 7. Exits: M&A and valuations in dating, and the multiples paid

### Takeaway
Exits for small and mid-sized dating apps have been modest strategic tuck-ins:
- The League sold for about $29.9M (Match, 2022).
- Fruitz sold for about $75.4M including earn-out (Bumble, 2022).
- Hinge's price was never disclosed (Match, 2018–2019).

Large outcomes require scale. Grindr's insiders offered about $3.46B in October 2025, at about 13x forward EBITDA per commentary, and the bid failed. Revenue multiples for the small deals cannot be computed from public data because target revenues were not disclosed. Andrew Chen cites "hard exits" as a reason investors avoid dating.

### Cited Findings
- **The League → Match Group (July 2022):** about $29.9M net of cash acquired, part of it deferred. The price was not disclosed at announcement; it appeared in Match's year-end SEC filing [Filing] — [TechCrunch](https://techcrunch.com/2022/07/12/match-group-acquires-members-only-dating-app-the-league); [MarketScreener](https://www.marketscreener.com/quote/stock/MATCH-GROUP-INC-24949016/news/Match-Group-Inc-acquired-The-League-App-Inc-42226925/)
- **Fruitz (Flashgap SAS) → Bumble:**
  - Signed January 31, 2022 and announced February 7, 2022 as Bumble's first acquisition.
  - Purchase price about $75.4M: $72.3M cash plus a $3.1M earn-out at fair value, with an earn-out of up to $10M tied to revenue targets.
  - Purchase accounting: the brand was valued at $38M and goodwill at about $41.9M.
  - [Filing] — [Bumble IR](https://ir.bumble.com/news/news-details/2022/Bumble-Inc.-acquires-popular-Gen-Z-dating-app-Fruitz/default.aspx); [Bumble 10-Q, Q2 2022](https://www.sec.gov/Archives/edgar/data/1830043/000095017022017124/bmbl-20220630.htm)
- **Hinge → Match Group:**
  - Match made an initial investment in September 2017, took a 51% stake in June 2018 and completed full ownership in February 2019. Financial terms were not disclosed.
  - Hinge had raised about $20.6M before Match invested.
  - Sources: [TechCrunch](https://techcrunch.com/2018/06/21/hinge-sells-51-percent-of-shares-to-match-group); [Global Venturing](https://globalventuring.com/blog/2019/02/12/hinge-completes-match-union/)
  - Hinge later grew to about $550M in revenue (2024) — [Fast Company](https://www.fastcompany.com/91456495/hinge-ceo-justin-mcleod-steps-down-succeeded-by-jackie-jantos)
- **Grindr take-private attempt (October 2025):**
  - Holders of more than 60% of the shares offered $18 per share, about $3.46B, a roughly 51% premium.
  - The board's special committee ended talks in late November 2025, citing a lack of financing information.
  - Commentary put Grindr at about 13x forward EBITDA.
  - Sources: [The Star/Reuters](https://www.thestar.com.my/tech/tech-news/2025/10/25/grindr-shareholders-offer-to-take-dating-app-private-for-346-billion); [LA Business Journal](https://labusinessjournal.com/featured/grindr-board-rejects-deal); [Barchart](https://www.barchart.com/story/news/36307709/should-you-buy-the-dip-in-grindr-stock)
- **Hyperconnect → Match Group (2021):** about $1.73B [Training knowledge, unverified]. Hyperconnect is a video/social discovery company, not a pure dating app.
- **Investor sentiment:** Andrew Chen lists hard exits, costly paid acquisition and city-by-city expansion as reasons VCs avoid dating — [andrewchen.com](https://andrewchen.com/why-investors-dont-fund-dating/)
- Recent venture rounds for new dating entrants:
  - Ditto: $9.2M (February 2026) — [FinancialContent](https://www.financialcontent.com/article/gnwcq-2026-2-3-ditto-raises-92m-to-replace-swiping-with-real-dates-for-college-students)
  - Sitch: about $6.7–7M — [Global Dating Insights](https://www.globaldatinginsights.com/news/sitch-reaches-6-7m-in-funding-and-tens-of-thousands-of-users/)
  - Date Drop: about $2M — [Newser](https://www.newser.com/story/383458/a-matchmaking-algorithm-is-sweeping-campuses.html)

### Inferences
- **Exit expectations should be set conservatively.**
  - A $1–5M ARR niche dating app, comparable to The League in 2022, has historically sold for tens of millions, not hundreds.
  - The two disclosed tuck-ins ($29.9M and $75.4M) suggest buyers pay for a brand and a demographic, such as Gen Z in Europe for Fruitz or affluent professionals for The League. They do not pay for technology.
  - If those targets had revenue in the low single-digit to low double-digit millions (not disclosed), the implied multiples would be roughly 3–10x revenue. **That is speculative and not supported by disclosed target revenue.**
- **Profitability is the realistic alternative to an exit.** Feeld and Raya show that a profitable, niche, premium dating app can be a durable cash-generating business. Feeld reported £9.3M pre-tax profit in 2024 and paid dividends.
- **Buyers are few:** Match Group and Bumble, plus Grindr and private equity. Match's and Bumble's 2025 payer declines (Match -5%, Bumble -11.5% for FY2025) mean both are looking for growth in relationship-intent and Gen Z brands. A relationship-focused brand with density in key US metros fits that thesis.

### Gaps
- The price paid for **Official** (acquired by Bumble in 2022) was not found.
- Disclosed revenue of The League or Fruitz at acquisition was not found, so true revenue or EBITDA multiples cannot be calculated.
- Hinge's acquisition price remains undisclosed; Match's 2018–2019 purchase accounting was not retrieved.
- No 2024–2026 closed M&A transactions for small dating apps (under $50M) were found in the searches run.
