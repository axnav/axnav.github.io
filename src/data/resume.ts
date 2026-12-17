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
  /** A longer story for the project page: what was wrong, what I did, what changed. */
  story?: { title: string; problem: string; steps: string[]; result: string; lesson: string; before: string[]; after: string[][] };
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
      'Moved 7,500+ strings into English, Arabic and Hindi, with a full right-to-left layout for Arabic.',
      'Built Engineering Analytics end to end on the backend: GitHub pull requests, reviews and Jira issues flow into PostgreSQL with checkpointed sync, and Celery monitors compute cycle time and throughput.',
      'Fixed a bottleneck that froze chat during syncs by giving ingestion its own JSON-RPC client. Calls stayed under 0.1s through a 148s backfill.',
    ],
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
      'Integrated a new payment gateway, streamed uploads to AWS S3, and built paginated order, deal and wallet reports with CSV export.',
    ],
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
