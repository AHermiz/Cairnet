/**
 * Every visible string on the site.
 *
 * Almost all of it is lifted from approved, voice-checked copy in the brand and
 * offer folders rather than written fresh: the Facebook and LinkedIn About
 * sections, offer/how-it-works(assessment).md, and offer/prices-services.md. Where
 * a line is new it follows the same rules. No dashes as punctuation, American
 * spelling, contractions by default, typographic apostrophes rather than straight
 * ticks, nothing that signals headcount or that there is no first client yet, and
 * no prices. The one exception is `book`: the booking page takes payment, so the
 * assessment's fee has to be on it (A, 2026-11-02). It appears nowhere else.
 *
 * The source files were written before the contraction rule landed in
 * voice/style-guide.md on 2026-09-16, so their long forms are contracted here.
 * Refusals keep the long form, which is where the separate words carry the weight.
 */

export const EMAIL = 'contact@cairnetint.com';

/**
 * Booking, added 2026-11-02 (spec: projects/Cairnet/site-booking-spec.md in the
 * second brain). Changed 2026-11-24: plain `/book` opens on the 15-minute call,
 * and each button goes straight to its own tab by hash. Every "Start with an
 * assessment" button goes to `#assessment`, where the assessment is booked and
 * paid in one step. The service cards and the nav's "Book a call" go to
 * `#questions-call`, because someone who already knows what they want built has
 * questions, not an assessment to book. `#questions-call` is also what the
 * outreach emails link to, so it must keep working.
 */
export const QUESTIONS_CALL = '/book/#questions-call';
export const ASSESSMENT = '/book/#assessment';

/** One label per intent. This string is the only way the site asks for the sale. */
export const CTA = 'Start with an assessment';

/**
 * The 15-minute call, in the nav beside the sections (A, 2026-11-02). "Start with
 * an assessment" alone didn't say that booking lives behind it, so the nav gets a
 * second way in: a call to ask questions first. Labelled "Book a call" rather than
 * "Booking" so it can't be read as booking the assessment, and kept out of `nav`
 * because the footer lists `nav` under "On this page".
 */
export const navCall = { label: 'Book a call', href: QUESTIONS_CALL };

/** Rooted at `/` so they still work from the booking page. On the home page they only scroll. */
export const nav = [
  { label: 'Where to start', href: '/#services' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Questions', href: '/#questions' },
];

/**
 * The lede in three parts so the hero can drop the middle sentence on phones
 * (A, 2026-11-03). Full length, it covered most of the portrait hero. `lede`
 * stays whole for everything that reads it as one line.
 */
const heroLede = {
  ledeOpen:
    'We look at how your week actually runs, find the jobs worth fixing, and build the ones that pay you back in time or money.',
  ledeAside: 'Some won’t be AI at all, and we’ll tell you that too.',
  ledeClose: 'No jargon, no 6-month program. Just a clear fix for a problem, or a better way to run a process.',
};

export const hero = {
  claimSetup: 'AI where it earns its place.',
  claimPayoffLead: 'We find ',
  claimAccent: 'the steps worth taking,',
  claimPayoffRest: ' then build them.',
  ...heroLede,
  lede: `${heroLede.ledeOpen} ${heroLede.ledeAside} ${heroLede.ledeClose}`,
};

export const services = {
  heading: 'Where to start',
  lede: 'Each folder below is one of our services. Open one to see what it does and what’s included. Not sure which you need? Start with the assessment. We’ll look at how your business runs and tell you which of the other 3 would help, if any.',
  /**
   * The front door card carries these three beats as well as its body copy.
   * Straight out of how-it-works(assessment).md: "One conversation, a written
   * plan, and a call to walk you through it." Written here as three lines
   * because the card is the tallest thing in the section and needs to earn the
   * height rather than sit half empty.
   */
  frontDoorBeats: [
    'A 30-minute conversation about how your week actually goes.',
    'A written plan, in your hands within 2 business days.',
    'A call to walk you through it, and it’s yours to keep either way.',
  ],
  /**
   * Added 2026-09-24. The lede tells someone who knows what they want to "go
   * straight to it", and until now the three cards led nowhere. Each one opens in
   * place to say what it is and what's included, then offers the 15-minute
   * questions call (an email with the service as the subject until 2026-11-02).
   * Build times are left off until real engagements give us numbers, and prices
   * stay off the site like everywhere else.
   *
   * Since 2026-11-02 each card is a folder and `included` is grouped into the
   * files inside it, three per service so there are not twenty-odd to open. The
   * lines are the same lines, word for word; only the file names are new.
   */
  detailLabel: 'What’s included',
  /** The Assessment folder's middle file: steps 2 and 3 of How it works, plus what the report covers. A's file name, 2026-11-02. */
  researchFile: 'The research and your report',
  items: [
    {
      name: 'Cairnet Assessment',
      promise: 'Where AI would genuinely help.',
      body: 'A review of how your current workflows and processes actually run, where the time is going, and our honest take on how to improve them. Some of what we recommend won’t be AI at all, and we’ll say so.',
      frontDoor: true,
      /** The whole card links here. Added 2026-09-24 so it's visible that it can be clicked. */
      cue: 'See how an assessment runs',
    },
    {
      name: 'Cairnet Website',
      promise: 'Get found and look legitimate.',
      body: '5 to 7 pages that work on a phone, with the copy written for you and a booking or contact form wired up. New builds, refreshes, and showing up in local search.',
      detail: {
        what: 'A site that gets you found locally and looks like the real thing when someone checks you out. It can be a new build or a refresh of the site you have.',
        included: [
          {
            file: 'What we build',
            lines: [
              '5 to 7 pages, built to work on a phone first',
              'The copy, written for you from a conversation, so you’re not staring at a blank page',
              'A contact form or online booking, set up and tested',
            ],
          },
          {
            file: 'Getting found',
            lines: [
              'The groundwork for local search, so you show up when someone nearby looks for what you do',
            ],
          },
          {
            file: 'After launch',
            lines: [
              '2 rounds of revisions',
              'An optional care plan afterward: hosting, updates, backups and small changes',
            ],
          },
        ],
        ask: 'Ask about a website',
      },
    },
    {
      name: 'Cairnet Autopilot',
      promise: 'The repetitive work, handled.',
      body: 'The jobs done by hand every week that a machine should have been doing all along. We map what actually happens, cut it back to the steps that earn their place, then automate what’s left.',
      detail: {
        what: 'We take a job someone does by hand every week and make it run on its own. For example, a new lead goes straight into your contact list, or a form someone fills in turns into a task.',
        included: [
          {
            file: 'Before we build',
            lines: [
              'Mapping how the job actually runs today, step by step',
              'Cutting the steps that don’t earn their place before anything gets automated',
              'When a job runs across several people, we talk to each of them first, rebuild it, and then automate it, with training for the team',
            ],
          },
          {
            file: 'The build',
            lines: [
              'Building it so it runs in the background, connected to the tools you already use',
              'Testing it against your real data before it goes live',
            ],
          },
          {
            file: 'After it’s live',
            lines: [
              'Plain written documentation, so it’s no mystery once the person who set it up is gone',
              '30 days of fixes after launch',
            ],
          },
        ],
        ask: 'Ask about Autopilot',
      },
    },
    {
      name: 'Cairnet Front Desk',
      promise: 'Answers customers around the clock.',
      body: 'An assistant trained on your own material, your pricing and your policies, answering customers in a chat on your website or on the phone. Questions, bookings and quote requests at 9pm on a Sunday, all handled by AI.',
      detail: {
        what: 'Front Desk comes in two forms, and you can have either or both. A chat assistant on your website answers the questions you get asked every week. An AI receptionist picks up the phone on its own line, answers the same questions out loud, works out who’s serious, and books them into your calendar.',
        included: [
          {
            file: 'Teaching it your business',
            lines: [
              'Training it on your documents, pricing and policies',
              'Rules about what it must never say, written with you',
            ],
          },
          {
            file: 'What it does',
            lines: [
              'For chat: setting it up on your website, or internally for your team',
              'For the phone: its own number, booking straight into your calendar',
            ],
          },
          {
            file: 'Testing and care',
            lines: [
              'Testing, then a round of refinements once you’ve seen it work',
              'Care every month: hosting, retraining when things change, and small tweaks',
            ],
          },
        ],
        ask: 'Ask about Front Desk',
      },
    },
  ],
};

export const howItWorks = {
  heading: 'How an assessment runs',
  lede: 'Most owners already know something in their week is eating hours they don’t have. What they don’t have is the time to work out whether AI is the solution or not, which tools fix it, which ones are worth paying for, and which are a distraction with good marketing. And that’s where we come in.',
  /**
   * Added 2026-09-20. "How it works" sits right under the four services and was
   * reading as though an assessment is the only way in. It is the front door, not
   * the only door, and someone who already knows what they want should not have
   * to buy a diagnosis first. Same sentiment as the services lede, said once more
   * where the funnel narrows.
   */
  note: 'This is the front door, not the only one. If you already know what you want built, skip it and we’ll quote that instead.',
  steps: [
    {
      title: 'A conversation',
      meta: '30 minutes',
      body: 'We ask about your week. What you do every Monday without fail, what slips through the cracks, what you’d hand to a new hire tomorrow if you had one. No pitch, and no tool recommendations on the call. We’d rather understand how you actually work before saying anything about how you should.',
    },
    {
      title: 'We go and do the research',
      meta: 'Our time, not yours',
      body: 'Every problem you raised gets matched against what’s actually out there, with the price checked and the setup time worked out. If a $42 dashboard fixes it, that’s the answer, and we’ll tell you so.',
    },
    {
      title: 'Your assessment',
      meta: 'Within 2 business days',
      body: 'A written report, yours to keep whether or not we ever work together again.',
    },
    {
      title: 'A walkthrough',
      meta: '30 minutes',
      body: 'We send the report over first so you can read it on your own time, then we get on a call and go through it together. You ask what came up, we answer, and if there’s something you want help with, we talk about that too.',
    },
  ],
  reportHeading: 'What the report covers',
  report: [
    'Where your time is going, described the way you described it',
    'Every fix plotted by payoff against effort, so you can see what’s worth doing first and what can wait',
    'The actual tools, named, with real monthly costs and honest setup times',
    'A 4-day plan to get the quick wins running this week',
    'What all of it is worth to you every month, in hours and in dollars',
  ],
  /**
   * Reworded 2026-09-20. The old version ended "we're not worried about it",
   * which reads as arrogance dressed as confidence. The point is not that we can
   * afford to lose the work. It is that an owner who is paying to get time back
   * does not then have time to research tools, learn them and stand them up.
   * Say the reason, not the posture.
   */
  reportNote:
    'You could take that report and do every bit of it yourself. That’s a real option, and it’s written so you can. It is also a second job. Working out which tools, learning them, and getting them running takes exactly the time you were trying to get back.',
};

/**
 * `link` turns the first match of `text` inside the answer into a link. Only the
 * cost answer has one (spec: it points at `/book`, where the number is), so the
 * price itself stays off the home page.
 */
export const faq = {
  heading: 'Questions people ask first',
  items: [
    {
      q: 'What if the answer is that we don’t need AI?',
      a: 'Then that’s the answer, and you’ll get it in writing. A lot of what turns up in an assessment isn’t AI at all. A setting nobody changed. A form that asks for too much. A job 2 people are both doing. An honest list includes the ones we can’t charge you for.',
    },
    {
      q: 'What does it cost?',
      a: 'The assessment is a flat fee, and the number is on the booking page, so you see it before you book anything. Everything after it is quoted separately, and those prices are written into your report. So by the time we’re on the walkthrough call, you already know what you’re looking at.',
      link: { text: 'booking page', href: ASSESSMENT },
    },
    {
      q: 'Can I ask questions before I pay?',
      a: 'Yes. Book a 15-minute call from the booking page and ask us anything: what Cairnet does, whether AI makes sense for a business like yours, something in your business you’ve been wondering about, or how the assessment works. There’s no charge for it, and nothing gets booked or paid until you decide. It’s a conversation, not the assessment. The written plan for your business, with the costs and the order to do things in, comes out of the assessment.',
    },
    {
      q: 'What do I actually have to do?',
      a: 'Less than you’d think. For an assessment, it’s a 30-minute conversation and a report to read, with nothing to prepare. For anything we build, it’s a conversation about how the job runs today, access to the tools it needs to connect to, and a look at it before it goes live. We handle the rest.',
    },
    {
      q: 'Can we just do it ourselves afterward?',
      a: 'Yes, and the report is written so you can. It names the tools, the costs and the order to do them in, and there’s a 4-day plan at the back. Some owners run it themselves. Some would rather the quick wins were already working by Friday, and we’ll do that part for you.',
    },
    {
      q: 'Do we have to be local?',
      a: 'No. The work runs on email and calls, so where you are doesn’t decide whether we can help.',
    },
    {
      q: 'We tried something like this and it didn’t stick. Why is this different?',
      a: 'Usually one of 4 things. The tool got bought before anyone worked out what it was supposed to fix. Or the process was automated as-is, so a 15-step mess that should have been 8 just ran faster. Or it needed someone to keep it running and nobody owned that. Or it worked, and then the one person who understood it left. None of those are the technology failing. We go looking for which one is about to happen before anything gets built, and the report names it in writing so it isn’t a surprise 6 months later.',
    },
  ],
};

export const closing = {
  heading: 'Your next move, marked in stone.',
  body: 'A cairn is a stack of stones marking a trail through unfamiliar ground. It doesn’t tell you about the whole mountain. It tells you where to step next. That’s the job here.',
};

export const footer = {
  tagline: 'Your next move, marked in stone.',
  area: 'Based in the GTA, available anywhere a call reaches.',
};

/**
 * The booking page. Opens on the 15-minute call, which has no charge (A,
 * 2026-11-24, for the outreach). The assessment is the second tab, and its price,
 * what's included, the refund line and the recording notice show only when that
 * tab is selected, so no price is visible on the call tab, the tab strip included.
 * The refund rule is A's (2026-11-05): a full refund with at least 24 hours'
 * notice, because A sets time aside to prep for each call. It replaces the
 * 2026-11-02 "any time before" rule and matches Cal.com's refund policy
 * (1 calendar day). A no-show gets one more call, after which the fee isn't
 * refundable. Recording is said up front because the intake is recorded by rule.
 */
export const book = {
  title: 'Book a call with us',
  heading: 'Book a call with us.',
  /** `link.text` inside `lede` becomes a link to the assessment tab. */
  lede: 'Ask us anything in a 15-minute call, at no charge. Or book your assessment if you’re ready.',
  ledeLink: { text: 'book your assessment', href: ASSESSMENT },
  /** The meta description. No price, so it is its own string. */
  description:
    'Book a 15-minute call with Cairnet at no charge and ask us anything, or book your assessment.',
  price: '$799.99',
  priceNote: 'CAD, one flat fee for the whole assessment.',
  refund: 'Cancel at least 24 hours before your 30-minute assessment conversation for a full refund, and reschedule as often as you need to, up to 24 hours before.',
  fineprint: [
    'Inside 24 hours, the fee isn’t refunded. Miss the call without telling us and we’ll book you in once more, at no extra cost. After a missed call, the fee isn’t refundable.',
    'We record the 30-minute conversation so the report gets your words right.',
  ],
  /**
   * The two things on the calendar are different in kind, not in length: one is
   * a short call to ask anything, the other is the paid assessment. A's point
   * (2026-11-02) was that two tabs reading "30 minutes" and "15 minutes" look
   * like the same call in two sizes, so each tab and panel says what it is. The
   * short call matches its Cal.com name, "Ask us anything" (A, 2026-11-04), and is
   * open to any question, not only ones about the assessment. The assessment's
   * tab carries no price: the number shows once that tab is selected, in its panel.
   */
  tabs: {
    questions: { label: 'Ask us anything', note: '15 minutes, no charge' },
    assessment: { label: 'Book the assessment', note: 'Starts with a 30-minute conversation' },
  },
  panels: {
    questions:
      'Ask whatever’s on your mind: what Cairnet does, whether AI is worth it for a business like yours, something in your business you’ve been wondering about, or how the assessment works. It’s a conversation, not the assessment, so there’s no charge for it, and nothing gets booked or paid until you decide.',
    assessment:
      'This books and pays for the assessment. The 30-minute conversation is its first step, then your written report and a call to walk you through it.',
  },
  /** A line under each panel's text pointing at the other tab. */
  switchTo: {
    questions: { lead: 'Ready for the assessment instead?', text: 'Book the assessment', href: ASSESSMENT },
    assessment: { lead: 'Questions first? Ask us anything in a 15-minute call, at no charge.', text: 'Book a 15-minute call', href: QUESTIONS_CALL },
  },
  fallback: 'Calendar not loading?',
  fallbackLink: 'Open it on Cal.com',
};
