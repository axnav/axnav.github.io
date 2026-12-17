// All site content lives here. Pages and the PDF read from this file.

export interface Project {
  slug: string;
  name: string;
  kind: string;
  period?: string;
  /** One short fact shown large in the project list. */
  figure: string;
  figureLabel: string;
  summary: string;
  role: string;
  points: string[];
  stack: string[];
  link?: { label: string; url: string };
  /** A version visitors can try in the browser. Shown as a button on the project page. */
  play?: { label: string; url: string; note: string };
  /** A longer story for the project page: what was wrong, what I did, what changed. */
  story?: { title: string; problem: string; steps: string[]; result: string; lesson: string; before: string[]; after: string[][] };
  /** The whole product, not only my part. `mine` says what I did there; without it, the team built it. */
  caseStudy?: { when: string; intro: string[]; areas: { title: string; text: string; mine?: string }[]; learned: string };
  /** Client work goes on the resume under the employer. */
  onResume: boolean;
}

export const person = {
  name: 'Arnav Kumar',
  title: 'Full-Stack Software Engineer',
  location: 'Noida, India',
  email: 'arnavkumar062001@gmail.com',
  linkedin: 'https://www.linkedin.com/in/arnav-kumar-386096193',
  github: 'https://github.com/axnav',
  summary:
    'Full-stack engineer with 2.5+ years full-time, plus internships at OpenText and Prismberry. I build React and Next.js web apps, React Native apps and SDKs, and Python backends with FastAPI, Django and PostgreSQL.',
};

export const about =
  'I like owning a feature all the way from the database to the screen, and finding out why something is slow. Outside work I like basketball, which is why my personal project is a basketball manager simulator.';

/** The About page, in Arnav's own words. Only he can add facts here. */
export const aboutMe: { title: string; text: string[] }[] = [
  {
    title: 'How I started',
    text: [
      'I started coding early. I was in fifth or sixth standard when I was first introduced to it, and I could see people around me who worked in the field.',
      'I went on to study Information Technology at KIIT. My first internship was at Prismberry, where I moved an old Angular app to Next.js and built the screens for a chatbot that answers tax questions. After that I interned at OpenText, then came back to Prismberry full-time in 2024.',
    ],
  },
  {
    title: 'The year I’m proudest of',
    text: [
      '2026 is the year I grew the most, as an engineer and as a person. It started with a React Native SDK: a full rewards app, from deals to checkout, packed so that other apps could embed it. The deadline was tight, and the problems were the kind you can’t search for. Links opened the wrong screen, the back button misbehaved inside someone else’s app, and icons didn’t show up on Android.',
      'I debugged a lot of it by hand. The slowest part was that seeing even a small change meant rebuilding the whole package and installing it again. So I built a way for the app to reload as soon as I saved a file, and wrote a guide so the rest of the team could use it too. It made every day after that easier.',
      'Then I moved to TaxSpanner, a live product where people file their income tax. Tax season is short and the date doesn’t move, so production issues had to be fixed quickly and carefully. I learned to stay calm, find the real cause first, and fix it without breaking something else.',
    ],
  },
  {
    title: 'How I work',
    text: [
      'I began as a frontend developer, working with a lot of backend developers. I didn’t want to just connect a screen to an API and move on. I wanted to know every flow inside out: where each piece of data comes from, what changes it, and where it ends up. That habit is why I now work on both sides.',
      'When something breaks, I follow the data until I find the cause. On AgentIQ, chat kept freezing, but chat wasn’t the problem. A data import in the background was using the same connection. Once I knew that, the fix was small.',
      'I also think about the person on the other side of the screen. If someone makes a mistake on a long tax form, it should take them straight to the right field, not leave them searching. And if a number is based on too little data, the screen should say so.',
      'I like leaving things easier for the next person, so I write things down: setup guides, handover notes and team standards.',
    ],
  },
  {
    title: 'Outside work',
    text: [
      'I enjoy basketball and football, and I used to play football too. I’m also building HoopSim, a basketball manager game, in my own time. It’s where I get to try ideas without a deadline.',
    ],
  },
];

/** The home page introduction, shown in three languages with a real layout flip. */
export const intro = {
  en: {
    label: 'English',
    dir: 'ltr',
    name: 'Arnav Kumar',
    line: 'I build web apps, mobile apps and the backends behind them.',
    detail: 'Full-stack software engineer at Prismberry, in Noida, India.',
  },
  hi: {
    label: 'हिन्दी',
    dir: 'ltr',
    name: 'अर्णव कुमार',
    line: 'मैं वेब ऐप, मोबाइल ऐप और उनके बैकएंड बनाता हूँ।',
    detail: 'प्रिज़्मबेरी, नोएडा में फ़ुल-स्टैक सॉफ़्टवेयर इंजीनियर।',
  },
  ar: {
    label: 'العربية',
    dir: 'rtl',
    name: 'أرناف كومار',
    line: 'أبني تطبيقات الويب والجوال والأنظمة الخلفية التي تشغّلها.',
    detail: 'مهندس برمجيات متكامل في Prismberry، نويدا، الهند.',
  },
} as const;

/** Four results shown on the home page. Each one comes from a project below. */
export const metrics = [
  { value: '40', label: 'screens redesigned on AgentIQ' },
  { value: '7,500+', label: 'strings moved into three languages' },
  { value: '130', label: 'TaxSpanner routes made faster' },
  { value: '<0.1s', label: 'chat calls during a 148s data sync' },
];

export const skills: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'SQL', 'HTML', 'CSS/SCSS'] },
  {
    group: 'Frontend',
    items: ['React', 'Next.js', 'Angular', 'Redux Toolkit', 'Redux-Saga', 'TanStack Query', 'Tailwind CSS', 'Material UI', 'Ant Design', 'i18next (RTL)', 'SSR'],
  },
  {
    group: 'Backend and AI',
    items: ['FastAPI', 'Django', 'DRF', 'PostgreSQL', 'SQLModel', 'Alembic', 'Celery', 'Redis', 'Node.js', 'Express', 'MCP', 'LangChain', 'REST', 'GraphQL'],
  },
  {
    group: 'Mobile',
    items: ['React Native', 'React Navigation', 'Reanimated', 'Android and iOS', 'SDK packaging (Android AAR)', 'Deep linking', 'Accessibility'],
  },
  {
    group: 'Testing and practices',
    items: ['Jest', 'Pytest', 'Cypress', 'Selenium BDD', 'Fireflink', 'Docker', 'AWS S3', 'Git', 'Agile/Scrum'],
  },
];

export const projects: Project[] = [
  {
    slug: 'agentiq',
    name: 'AgentIQ',
    kind: 'AI agent and business intelligence platform',
    figure: '40',
    figureLabel: 'screens redesigned',
    summary: 'Led the frontend revamp, and built the backend that turns GitHub and Jira activity into engineering metrics.',
    role: 'Frontend Lead, with backend ownership of Engineering Analytics',
    points: [
      'Designed and led the revamp of a 40-screen product with a token-based theme system, the team’s architecture standards and 25+ features.',
      'Moved 7,500+ strings into English, Arabic and Hindi, with a full right-to-left layout for Arabic and a build check that catches missing translations.',
      'Built Engineering Analytics end to end on the backend: GitHub pull requests, reviews and Jira issues flow into PostgreSQL with checkpointed sync, and Celery monitors compute cycle time and throughput.',
      'Fixed a bottleneck that froze chat during syncs by giving ingestion its own JSON-RPC client. Calls stayed under 0.1s through a 148s backfill.',
      'Built the screens for CRM field mapping and health scans, much of the solution pack catalogue and editor, versioned sign-up consent, the admin audit log and answer ratings.',
      'Built the public marketing website in all three languages.',
    ],
    caseStudy: {
      when: 'September to December 2026',
      intro: [
        'AgentIQ lets people ask questions about their company’s own data in plain language. It connects to the CRM a sales team already uses, reads only what each person is allowed to see, and answers with links to the records.',
        'It is a team product. This is what we built while I was on it, and where my work fits.',
      ],
      areas: [
        {
          title: 'Asking questions',
          text: 'A person types a question, and an AI agent finds the right data and replies with its sources. People choose how much thinking an answer gets: Auto, Fast or Deep.',
          mine: 'The ratings and comments people leave on answers, and clear messages for when something is loading, empty or goes wrong.',
        },
        {
          title: 'Trust and access',
          text: 'Everyone connects their own account, so answers follow that person’s access. Connections are read-only, replies go through safety checks, and admins can see a record of what happened.',
          mine: 'The audit log screen for admins, and sign-up consent that keeps track of which version of the terms each person agreed to.',
        },
        {
          title: 'Pipeline health',
          text: 'A ready-made pack that watches a sales pipeline. It looks for problems such as missing details and deals that have gone quiet, then shows what needs attention.',
          mine: 'Many of the screens to find, install, adjust and upgrade a pack, the editor for building one, and a personal list of things to fix.',
        },
        {
          title: 'CRM health',
          text: 'Every company sets up its CRM differently. AgentIQ maps those differences first, then scans the data for problems.',
          mine: 'The mapping screen, and the health scan page with its one-click suggestions.',
        },
        {
          title: 'Work that runs by itself',
          text: 'Dashboards, alerts and email digests refresh on a schedule, so people hear about a change without having to ask.',
        },
        {
          title: 'Engineering Analytics',
          text: 'The same idea for software teams: GitHub and Jira activity becomes delivery metrics such as cycle time.',
          mine: 'The backend from end to end: the import, the database, the metrics and the monitors. I worked on the screens too.',
        },
        {
          title: 'Getting started',
          text: 'Sign-up, company setup and connecting a first system, guided step by step. Sample data lets people try it before connecting their own.',
          mine: 'The sample data screens, and the step where people swap it for their own.',
        },
        {
          title: 'The foundation under the screens',
          text: 'One design, three languages, and shared rules so a growing team builds things the same way.',
          mine: 'The new theme across 40 screens, English, Arabic and Hindi with a right-to-left layout, the architecture and review guides, and the public marketing website.',
        },
      ],
      learned: 'Most of this work was about trust. An answer is only useful if people can see where it came from, and if the product is honest when it doesn’t know.',
    },
    story: {
      title: 'Why chat froze during a data sync',
      problem: 'AgentIQ imports GitHub activity to calculate engineering metrics. While a full import was running, chat and other features using the same connector stopped responding. They all shared one connection, so they were waiting behind hundreds of import requests.',
      steps: [
        'Gave the import its own connection, so it could no longer hold up people using the app.',
        'Added a short pause between import requests, because nobody is waiting on a background job.',
        'Moved the sync status count into SQL. It had been loading every row just to count them.',
      ],
      result: 'Chat calls stayed under 0.1s through a 148-second import, and the status check took about 25ms for 1,575 pull requests.',
      lesson: 'Background work and people should not queue for the same connection.',
      before: ['Chat and import', 'One shared connection', 'GitHub'],
      after: [['Chat', 'Shared connection', 'GitHub'], ['Import', 'Its own connection', 'GitHub']],
    },
    stack: ['React', 'TypeScript', 'TanStack Query', 'Tailwind CSS', 'i18next', 'Python', 'FastAPI', 'PostgreSQL', 'Celery', 'Redis', 'MCP'],
    onResume: true,
  },
  {
    slug: 'taxspanner',
    name: 'TaxSpanner',
    kind: 'Income tax and TDS filing platform',
    figure: '3',
    figureLabel: 'tax return types, filed online',
    summary: 'Built the self-filing journey people use to file ITR-1, ITR-2 and ITR-4 returns.',
    role: 'Primary engineer for the self-filing journey',
    points: [
      'Shipped the full self-filing journey for ITR-1, ITR-2 and ITR-4, with auto-save and PAN, Aadhaar, TAN and IFSC validation.',
      'Cut manual data entry with Form 16 parsing, AIS extraction and prefill from the Income Tax Department.',
      'Built Django REST APIs for a partner filing integration, extended ITR-3 tax rules for AY 2024+ and fixed production errors in Schedule CG.',
      'Improved Core Web Vitals and SEO across 130 routes, and built a new checkout and post-purchase flow.',
    ],
    story: {
      title: 'Taking people straight to the mistake',
      problem: 'An ITR-2 return covers salary, house property, capital gains, foreign income and more. A validation error at the end could be in any of those sections, and the person filing needed to reach the right field.',
      steps: [
        'Passed each error code to the page it belongs to, so the right section and form open by themselves.',
        'Added a mapping for sections that the backend and frontend called by different names.',
        'Changed the home loan interest limit from a blocking error to a warning that explains how much will count.',
      ],
      result: 'Choosing an error now opens the form that needs fixing, across the main ITR-2 sections.',
      lesson: 'A good error message says what is wrong. A better one takes you there.',
      before: ['Error at the end', 'Search each section', 'Fix the field'],
      after: [['Error at the end', 'Right form opens', 'Fix the field']],
    },
    stack: ['Next.js', 'TypeScript', 'Redux Toolkit', 'Material UI', 'Python', 'Django', 'DRF'],
    link: { label: 'taxspanner.com', url: 'https://taxspanner.com/' },
    onResume: true,
  },
  {
    slug: 'zaggle-propel',
    name: 'Zaggle Propel',
    kind: 'Enterprise rewards platform and mobile SDK',
    figure: '20+',
    figureLabel: 'screens in one embeddable SDK',
    summary: 'Made a rewards platform configurable for each client, and packaged it so other apps can embed it.',
    role: 'SDK owner, and web engineer',
    points: [
      'Turned enterprise client onboarding into a configuration change, with a white-labelled registration and login journey on one codebase.',
      'Owned a React Native SDK and Android AAR covering 20+ screens from deals to checkout, with integration docs and a sample app.',
      'Added live reload to the SDK’s test app, so a screen change shows on save instead of after a full rebuild and reinstall.',
      'Integrated a new payment gateway, streamed uploads to AWS S3, and built paginated order, deal and wallet reports with CSV export.',
    ],
    story: {
      title: 'Seeing a change without rebuilding the SDK',
      problem: 'The SDK runs inside other Android apps as a packaged file. To see even a small change to a screen, I had to bundle it, package it, copy it into a test app and install that app again.',
      steps: [
        'Added a developer mode to the test app, so the SDK’s screens load from a local server instead of the packaged file.',
        'Wrote a faster rebuild script for the native changes that still need one.',
        'Renamed image files the local server could not load, and wrote a guide for the team.',
      ],
      result: 'A change to a screen shows on the phone as soon as the file is saved. Only native changes need a rebuild.',
      lesson: 'When a deadline is close, a faster way to test is worth building.',
      before: ['Save a file', 'Rebuild and reinstall', 'See the change'],
      after: [['Save a file', 'App reloads', 'See the change']],
    },
    stack: ['React', 'Redux-Saga', 'Ant Design', 'Express SSR', 'React Native', 'TypeScript', 'Redux Toolkit'],
    link: { label: 'app.zagglepropel.com', url: 'https://app.zagglepropel.com/' },
    onResume: true,
  },
  {
    slug: 'hoopsim',
    name: 'HoopSim',
    kind: 'Basketball general manager simulator',
    period: '2026',
    figure: '22',
    figureLabel: 'attributes behind every player',
    summary: 'A personal project: run a basketball team through trades, drafts, contracts and full seasons.',
    role: 'Designed and directed by me, built with AI coding assistants',
    points: [
      'The game engine is written in Go using only the standard library, with a React and TypeScript front end.',
      'Covers trades, the draft, salary cap rules, coaching, morale and an assistant that suggests moves and explains why.',
      'All randomness comes from seeded streams, so the same seed always replays the same league.',
    ],
    stack: ['Go', 'React', 'TypeScript', 'Tailwind CSS', 'Vite'],
    link: { label: 'Source on GitHub', url: 'https://github.com/axnav/hoop-sims' },
    play: { label: 'Play HoopSim', url: 'https://axnav.github.io/hoop-sims/', note: 'Runs in your browser. No sign-up. The first visit downloads about 4 MB.' },
    onResume: false,
  },
  {
    slug: 'fire-safety-research-society',
    name: 'Fire Safety Research Society',
    kind: 'Website for a non-profit',
    period: '2026',
    figure: 'Live',
    figureLabel: 'at fsrs.in',
    summary: 'The public website for a society that promotes fire safety research and education in India.',
    role: 'Main developer',
    points: [
      'Built a responsive site covering the society’s activities, governing council, chapters, gallery and news.',
      'Added an online membership form with fees and a printable application.',
    ],
    stack: ['React', 'React Router', 'Vite', 'CSS'],
    link: { label: 'fsrs.in', url: 'https://www.fsrs.in' },
    onResume: false,
  },
];

export const experience: {
  role: string;
  company: string;
  place: string;
  period: string;
  points: string[];
  /** Show the onResume projects under this job. */
  includeProjects?: boolean;
  morePoints?: string[];
}[] = [
  {
    role: 'Software Engineer',
    company: 'Prismberry',
    place: 'Noida',
    period: 'May 2024 – Present',
    points: [
      'Own features end to end across web, mobile and backend for AI, fintech, rewards and healthcare products. Also built the Xpertin AI assessment platform.',
    ],
    includeProjects: true,
    morePoints: [
      'NAS Neuron, a UAE healthcare app with 10K+ users: built real-time appointment booking in React Native with live slot updates.',
      'HPPL cashback app: built the rewards module for launch, covering reward calculation, redemption and wallet sync.',
    ],
  },
  {
    role: 'Research and Development Intern',
    company: 'OpenText',
    place: 'Bangalore',
    period: 'May 2023 – Jan 2024',
    points: [
      'Built an internal React app for document uploads and employee onboarding, and automated testing with Selenium BDD and Cypress.',
    ],
  },
  {
    role: 'Software Engineer Intern',
    company: 'Prismberry',
    place: 'Noida',
    period: 'Mar 2023 – May 2023',
    points: [
      'Migrated a legacy Angular app to Next.js, and built the frontend for an OpenAI-powered chatbot that answers tax questions.',
    ],
  },
];

export const education = {
  school: 'Kalinga Institute of Industrial Technology',
  degree: 'B.Tech in Information Technology',
  period: '2019 – 2023',
};
