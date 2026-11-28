/**
 * Everything the home page says, in one place. The search index (passages.ts) is built from this
 * same data, so the drawer and the page can never disagree.
 * Each searchable piece has an `id`: it is the element id on the page and the passage id in search.
 */

export const PROFILE = {
  name: 'Jay Patel',
  intro:
    "AI developer in Vadodara, building RAG systems. My assistants answer from a company's own documents and data, and show where each answer came from.",
  email: 'jay1004.patel@gmail.com',
  github: 'https://github.com/Jayp1004',
  linkedin: 'https://www.linkedin.com/in/jay-patel-75a2a3269/',
  location: 'Vadodara, Gujarat, India',
}

export const TRY_QUESTIONS = [
  'How does the interviewer handle prompt injection?',
  'What does the FAQ bot search?',
  'Where did Jay study?',
]

export const DEMO_QUESTION = TRY_QUESTIONS[0]

export type MockKind = 'interview' | 'faq' | 'hrms'

export interface WorkItem {
  slug: 'ai-interview' | 'erp-faq-chatbot' | 'hrms-ai-reporting'
  title: string
  meta: string
  lead: { id: string; text: string }
  proof: { id: string; text: string }
  tags: string
  mock: MockKind
  caption: string
}

export const WORK: WorkItem[] = [
  {
    slug: 'ai-interview',
    title: 'AI Interview',
    meta: 'SolutionOne ERP, 2026',
    lead: {
      id: 'work-ai-interview-lead',
      text: "A spoken first-round interview. The first question comes from the candidate's own CV, and every skill the role needs is rated with quotes from the answers.",
    },
    proof: {
      id: 'work-ai-interview-proof',
      text: 'In testing, a CV that told the AI to give every skill 10/10 scored 3/10 and was flagged for HR.',
    },
    tags: 'React, Node, TypeScript, SQL Server, Whisper',
    mock: 'interview',
    caption: 'One interview turn, redrawn with made-up data. It plays on its own, or press Play a turn.',
  },
  {
    slug: 'erp-faq-chatbot',
    title: 'ERP FAQ Chatbot',
    meta: 'SolutionOne ERP, 2026',
    lead: {
      id: 'work-faq-lead',
      text: 'Answers "how do I…" questions from the ERP\'s product manuals, shows the matching screenshots and names the manuals each answer came from.',
    },
    proof: {
      id: 'work-faq-proof',
      text: 'The FAQ bot searches the manuals by meaning with FAISS and by keyword with BM25, and blends the two scores 70/30.',
    },
    tags: 'Python, FastAPI, FAISS, BM25, Claude or GPT',
    mock: 'faq',
    caption: 'The help assistant, redrawn with made-up data. In this demo, choose a manual under the answer to see the passage behind it.',
  },
  {
    slug: 'hrms-ai-reporting',
    title: 'HRMS AI Reporting',
    meta: 'SolutionOne ERP, 2026',
    lead: {
      id: 'work-hrms-lead',
      text: 'Ask the HR database a question in English, Hindi or Gujarati and get a sentence, a table, a chart and the SQL behind it.',
    },
    proof: {
      id: 'work-hrms-proof',
      text: 'No row of the database is ever sent to the AI. The model writes the SQL, and the server writes the answer from the rows.',
    },
    tags: 'React, Node, Python, FastAPI, SQL Server, Claude',
    mock: 'hrms',
    caption: 'Ask AI, redrawn with made-up data. It shows each view by itself, or choose one.',
  },
]

export interface Project {
  id: string
  title: string
  kind: string
  text: string
  tags: string
  href: string
}

export const PROJECTS: Project[] = [
  {
    id: 'project-resume-analyzer',
    title: 'AI Resume Analyzer',
    kind: 'Resume intelligence platform',
    text: 'Scores a PDF or Word resume against a job description, points out the skill gaps and writes interview questions to practise.',
    tags: 'Python, Node, React, SQL Server, REST API',
    href: PROFILE.github,
  },
  {
    id: 'project-streetconnect',
    title: 'StreetConnect',
    kind: 'Local services marketplace',
    text: 'Customers book and schedule local services. Vendors get their own dashboard and inventory, with role-based access and JWT sign-in.',
    tags: 'React, Node, Express, SQL, JWT',
    href: PROFILE.github,
  },
  {
    id: 'project-currency-detection',
    title: 'Currency Detection',
    kind: 'Computer vision',
    text: 'Recognises Indian banknotes in real time from ordinary photos. Grayscale conversion, edge detection and contour analysis tell the denominations apart.',
    tags: 'Python, OpenCV, NumPy, CNN',
    href: PROFILE.github,
  },
  {
    id: 'project-splitrider',
    title: 'SplitRider',
    kind: 'Ride sharing',
    text: 'Connects people on similar routes: post a ride, book a seat and split the cost.',
    tags: 'React, Node, Express, MongoDB',
    href: PROFILE.github,
  },
]

export const ABOUT = {
  heading: 'Building AI that works for real people',
  paras: [
    {
      id: 'about-1',
      text: "I'm an AI developer with a B.Tech in Information Technology. My work centres on retrieval-augmented generation (RAG), vector search and the REST APIs that put them into real products.",
    },
    {
      id: 'about-2',
      text: "At SolutionOne ERP I build assistants that let people ask the ERP a question in plain language, so one question replaces hundreds of clicks. I like the point where research meets engineering: taking what's new in AI and turning it into something people use every day.",
    },
    {
      id: 'about-3',
      text: 'Most interested in large language models, RAG systems, backend engineering, enterprise software, computer vision and developer tools.',
    },
  ],
}

export interface ToolGroup {
  id: string
  group: string
  items: string
}

export const TOOLS: ToolGroup[] = [
  { id: 'tools-ai', group: 'AI and retrieval', items: 'RAG, LLM integration, prompt engineering, FAISS, BM25, Whisper' },
  { id: 'tools-ml', group: 'Machine learning', items: 'Deep learning and CNNs, computer vision, OpenCV, NumPy' },
  { id: 'tools-backend', group: 'Backend', items: 'FastAPI, Node, Express, REST API design, JWT sign-in' },
  { id: 'tools-frontend', group: 'Frontend', items: 'React, Vite, Tailwind CSS, HTML, CSS' },
  { id: 'tools-data', group: 'Data', items: 'SQL Server, MySQL, MongoDB' },
  { id: 'tools-languages', group: 'Programming languages', items: 'Python, JavaScript, TypeScript, SQL, C' },
  { id: 'tools-tools', group: 'Tools', items: 'Git, GitHub, VS Code, Postman, Figma' },
  { id: 'tools-spoken', group: 'Spoken languages', items: 'English, Hindi, Gujarati' },
]

export interface JourneyItem {
  id: string
  when: string
  role: string
  where?: string
  what: string
  current?: boolean
}

export const JOURNEY = {
  lead: {
    id: 'journey-lead',
    text: 'From a 6.50 first-semester SGPA to 9.00 in the last one, and building AI at SolutionOne ERP before graduating.',
  },
  /** Oldest first: the cards read left to right, and the current role sits raised at the end. */
  items: [
    {
      id: 'journey-workshops',
      when: 'During college',
      role: 'Workshops and hackathons',
      what: 'SAP Code Unnati (Edunet Foundation), the Adobe India Hackathon and a Figma UI/UX workshop, plus other hackathons along the way.',
    },
    {
      id: 'journey-btech',
      when: '2022 to 2026',
      role: 'B.Tech, Information Technology',
      where: 'ITM SLS Baroda University',
      what: 'CGPA 7.70 with no backlogs. Coursework in machine learning, deep learning, computer vision, AI, statistics, data analytics, big data, cloud computing and databases.',
    },
    {
      id: 'journey-intern',
      when: 'Dec 2025 to Apr 2026',
      role: 'AI Developer Intern',
      where: 'SolutionOne ERP, Vadodara',
      what: "Backend work and REST API integrations on the ERP's modules, and help delivering its AI features.",
    },
    {
      id: 'journey-junior',
      when: 'May 2026 to now',
      role: 'Junior AI Developer',
      where: 'SolutionOne ERP, Vadodara',
      what: "Built the ERP's AI assistant on RAG with FAISS search, and the admin panel where staff upload PDF and Word manuals and rebuild the index. FastAPI and Node APIs, with sign-in, connect it to the ERP's existing modules.",
      current: true,
    },
  ] as JourneyItem[],
}

export const CONTACT = {
  id: 'contact-lead',
  text: 'Open to full-time roles, freelance projects and collaborations. Email is the quickest way to reach me, and I usually reply within a day.',
}
