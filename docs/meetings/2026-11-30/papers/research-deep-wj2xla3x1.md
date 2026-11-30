# Deep-research run wj2xla3x1 (2026-11-30): result, extracted verbatim

Extracted from the harness output `tasks/wj2xla3x1.output` (fields summary, findings, caveats, openQuestions, refuted, unverified). Only Medhi et al. 2011 survived verification.

## Summary

Only one strand of the five-part question came through verification: interface design for low-literacy and novice users, which applies to Aloni's seasonal worker screens. All four confirmed claims come from one peer-reviewed primary source (Medhi et al., ACM TOCHI 18(1), 2011). That study found text interfaces almost unusable for non-literate and semi-literate first-time users: 0% task completion with text (USSD), 72% with voice and 100% with a graphical, text-free UI. Deep menus were the main barrier, and even trained, literate users made errors on roughly 1 in 20 entries in text forms. The authors' recommendations translate directly into worker-screen rules: graphical cues, voice annotation, local language in text and audio, flat navigation, no free-text input except numbers, no scrolling menus, and a human mediator for onboarding. No claims survived on the other four areas: complaints about competing farm apps, offline/PWA failure modes (iOS storage eviction, sync conflicts, DST, localisation), the features farmers value including EU/Greek electronic spray-record rules for 2027, or evaluation frameworks such as SUS or adoption and abandonment. Those areas need more research before the team meeting.

## Findings

- **For low-literacy, novice users, text-free graphical interfaces far outperform text interfaces: 0% completed a mobile-banking task with a text (USSD) UI, 72% with spoken dialog and 100% with a graphical UI (58 subjects, southern India).** (confidence medium, vote 3-0; https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
  Evidence: Medhi et al. 2011, Table III: text 0/20, voice 13/18, graphical 20/20. Each subject used only one interface. The graphical group still needed about 14 experimenter prompts and 13 minutes on average, against 4 prompts and 5.2 minutes for voice. The 100% figure is completion with help, not unaided completion.
- **Hierarchical menus are a major barrier for novice and low-literacy users. 56 of 90 subjects could not initially navigate them, and all 40 who did not use mobile phones failed. The design implication is the shallowest navigation possible: the worker's jobs for today on one screen, with big actions one tap away.** (confidence medium, vote 3-0; https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
  Evidence: Section 3.3: 56/90 could not navigate menus; 40/40 non-users failed; 16/50 phone users succeeded. 23 of the 34 who managed tasks on their own handset could not do them on a second handset. The authors say they cannot separate the effect of low literacy from inexperience with technology.
- **Design recommendations for novice/low-literacy users: (1) graphical cues, (2) voice annotation, (3) local language in both text and audio, (4) minimal hierarchy, (5) no non-numeric text input, (6) no scrolling menus, (7) minimal soft-key mappings, (8) human mediators to introduce users to the app. For Aloni this supports icon-first worker screens, audio prompts in Hindi and possibly Albanian, numeric steppers or tap-to-select instead of free text, and Bora or a lead worker doing hands-on onboarding.** (confidence medium, vote 3-0; https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
  Evidence: Section 3.4, quoted word for word. The paper itself says items 5–7 come from the limits of feature phones at the time. The core advice (icons, audio, local language, flat navigation, human onboarding) matches later ICT4D literature, and no contradicting source was found.
- **Even literate users trained until proficient make non-trivial errors on text and form entry: 4.2% with forms and 4.5% with SMS (about 1 in 20 entries), against about 0.45% with a live operator. Worker logging, such as crate counts or spray records, should therefore cut down typed input and include confirmation or review steps, especially for compliance-relevant records.** (confidence low, vote 3-0; https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
  Evidence: Study 2: 13 literate health workers in Gujarat, data from 2009, keypad feature phones, no help during testing. The live-operator figure rests on a single error, so the order-of-magnitude gap is statistically fragile. Earlier PDA studies cited in the paper report under 2% errors after training. The number shows direction only; it is not a modern benchmark.

## Caveats

Every confirmed claim comes from a single 2011 paper (Medhi et al., ACM TOCHI). The paper is peer-reviewed and primary, but there is no second source, so confidence is capped at medium/low. The studies used feature phones and USSD/keypad entry for mobile banking in India and elsewhere, not touchscreen PWAs, and not agricultural workers in Greece. Aloni's seasonal workers probably own smartphones and may be more tech-experienced, so transfer needs judgement. Samples were small (about 20 per interface condition; n=13 in the error-rate study). A related claim, that 48 of 90 subjects did not understand vertical scrollbars, was refuted 1-2 and should not be cited. Four of the five research areas produced no verified claims: competitor app reviews, offline-first/PWA bugs (iOS IndexedDB eviction, sync conflicts, Europe/Athens DST, Greek number and date formats), features farmers value and Greek/EU compliance drivers (electronic plant-protection records from 2027), and evaluation frameworks (SUS, abandonment factors, data ownership, trust in recommendations). Treat anything said about those areas in the team meeting as unverified until it is researched.

## Open questions

- Do the 2011 low-literacy findings still hold for smartphone-owning seasonal workers using touch UIs? Are there newer (2018+) studies on icon-first or voice-first agricultural worker apps?
- What are the documented, verifiable complaint patterns in reviews of Farmable, Agrivi, fieldmargin, LiteFarm, farmOS and others (sync and data loss, complexity, pricing), and which apply to a single-farm PWA?
- How do mature offline-first PWAs on iOS Safari prevent IndexedDB eviction and sync conflicts? Is navigator.storage.persist() plus a home-screen install enough for append-only spray and harvest records?
- What exactly do EU Regulation 2023/564 and the Greek implementation require for electronic plant-protection product records from 1 January 2026/2027 (fields, format, export), and does Aloni's data model already cover them?

## Refuted

- {"claim":"Hidden content below the fold is a barrier: 48 of 90 subjects did not initially understand vertical scrollbars and did not realise functions existed below what was displayed.","vote":"1-2","source":"https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf"}

## Unverified


