export interface Social {
  label: string;
  href: string;
}

export interface SkillGroup {
  title: string;
  items: string;
}

export interface Project {
  title: string;
  description: string;
  stack: string;
  status: string;
}

export interface KeyDef {
  id: string;
  letter: string;
  title: string;
  sub: string;
  href?: string;
  action?: 'films';
  external?: boolean;
  saysTitle: string;
  says: string;
  motif: 'orb' | 'sun' | 'tiles' | 'grid' | 'petals' | 'rays';
  palette: { base: string; colors: string[] };
  tone: 'light' | 'dark';
}

export interface Film {
  title: string;
  description: string;
  meta: string;
  src: string;
  poster: string;
  source: string;
}

export const SITE_URL = 'https://www.dimpalsondarva.in';

export const PROFILE = {
  name: 'Dimpal Sondarva',
  firstName: 'Dimpal',
  lastName: 'Sondarva',
  role: '3rd Semester Student',
  university: 'Dr. Subhash University',
  location: 'Gujarat, India',
  portrait: '/dimpal.jpeg',
  tagline:
    'Student at Dr. Subhash University, learning, building, and crafting clean, thoughtful work.',
  intro:
    'Dimpal Sondarva is a 3rd-semester student at Dr. Subhash University in Gujarat, India, learning React, TypeScript and modern web design.',
  homeBio: [
    "I'm a 3rd-semester student at Dr. Subhash University in Gujarat, India, learning React, TypeScript and modern web design.",
    'I build simple, clean interfaces and am open to internships, collaboration and mentorship.',
  ],
  aboutPageIntro:
    'Dimpal Sondarva is a 3rd-semester student at Dr. Subhash University in Gujarat, India, learning React, TypeScript and modern web design. Read about the background, education and skills below.',
  contactPageIntro:
    'Contact Dimpal Sondarva about internships, collaboration or mentorship through GitHub, LinkedIn, Instagram or X.',
  aboutLead:
    "I'm Dimpal Sondarva, a 3rd-semester student at Dr. Subhash University. I keep things simple, clean, and intentional. This portfolio reflects exactly that.",
  aboutBody:
    "I'm currently building my foundations in computer studies, design thinking, and the web. I enjoy learning new tools, improving a little every day, and turning ideas into minimal, functional experiences. Open to internships, collaboration, and mentorship.",
} as const;

export const SOCIALS: Social[] = [
  { label: 'GitHub', href: 'https://github.com/dimpalsondarva' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dimpal-sondarva' },
  { label: 'Instagram', href: 'https://www.instagram.com/dimpal__.11' },
  { label: 'X', href: 'https://x.com/Dimpal_Sondarva' },
];

export const KEYS: KeyDef[] = [
  {
    id: 'd',
    letter: 'D',
    title: 'About',
    sub: 'Student',
    href: '/about/',
    saysTitle: 'About',
    says:
      'A 3rd-semester student at Dr. Subhash University in Gujarat, India. I care about simple, clean and intentional interfaces, and I am learning React, TypeScript and modern web design.',
    motif: 'orb',
    palette: { base: '#080d33', colors: ['#5f7dff', '#bcd0ff', '#1d2f9c', '#f6f8ff'] },
    tone: 'light',
  },
  {
    id: 'i',
    letter: 'I',
    title: 'Education',
    sub: 'Dr. Subhash University',
    href: '/about/#education',
    saysTitle: 'Education',
    says:
      "Bachelor's, 3rd semester at Dr. Subhash University in Gujarat, India (2024 to Present). I am building foundations in computer studies, design thinking and the web.",
    motif: 'sun',
    palette: { base: '#260703', colors: ['#ff7a33', '#ffd4a6', '#b92d0e', '#fff1dc'] },
    tone: 'light',
  },
  {
    id: 'm',
    letter: 'M',
    title: 'Motion',
    sub: 'Films',
    action: 'films',
    saysTitle: 'Motion',
    says:
      'A small gallery of original motion studies. Press to open the films, see a short piece and move through the collection without leaving the page.',
    motif: 'tiles',
    palette: { base: '#efe5d2', colors: ['#ffe16f', '#c5b1ff', '#97dcff', '#a5ecc1', '#ffb09b'] },
    tone: 'dark',
  },
  {
    id: 'p',
    letter: 'P',
    title: 'Projects',
    sub: 'Portfolio v2',
    href: '/about/#projects',
    saysTitle: 'Projects',
    says:
      'Personal Portfolio v2 is live: this site, built with React, TypeScript, Vite and custom WebGL. A semester mini project and more design explorations are on the way.',
    motif: 'grid',
    palette: { base: '#090909', colors: ['#f4f4f4', '#9d9d9d', '#474747', '#1e1e1e'] },
    tone: 'light',
  },
  {
    id: 'a',
    letter: 'A',
    title: 'Instagram',
    sub: '@dimpal__.11',
    href: 'https://www.instagram.com/dimpal__.11',
    external: true,
    saysTitle: 'Instagram',
    says:
      'Design experiments, layouts and everyday learning, posted as I go. Opens Instagram in a new tab.',
    motif: 'petals',
    palette: { base: '#1b0c13', colors: ['#f3a6b8', '#9b4a66', '#e8c9d1', '#3a1d29'] },
    tone: 'light',
  },
  {
    id: 'l',
    letter: 'L',
    title: 'Contact',
    sub: "Let's talk",
    href: '/contact/',
    saysTitle: 'Contact',
    says:
      'Open to internships, collaboration and mentorship. Reach out on GitHub, LinkedIn, Instagram or X, or send a note through the contact page.',
    motif: 'rays',
    palette: { base: '#271301', colors: ['#ffc454', '#ffe8a8', '#b16b19', '#fff7df'] },
    tone: 'light',
  },
];

export const SPACE_SAYS = {
  title: 'Space',
  says:
    'Goes nowhere. Press, hold or drag to pour ink into the glass and stir it into marbled waves.',
};

export const FILMS: Film[] = [
  {
    title: 'Glass Study',
    description: 'Light, refraction and slow movement across soft glass forms.',
    meta: 'Motion study, 6 seconds',
    src: '/films/glass-study.mp4',
    poster: '/films/glass-study.jpg',
    source: '/films/glass-study.mp4',
  },
  {
    title: 'Paper Tide',
    description: 'Marbled inks blooming and folding into one another on water.',
    meta: 'Motion study, 6 seconds',
    src: '/films/paper-tide.mp4',
    poster: '/films/paper-tide.jpg',
    source: '/films/paper-tide.mp4',
  },
  {
    title: 'Light Atlas',
    description: 'Pastel planes drifting through a quiet, bright studio.',
    meta: 'Motion study, 6 seconds',
    src: '/films/light-atlas.mp4',
    poster: '/films/light-atlas.jpg',
    source: '/films/light-atlas.mp4',
  },
];

export const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
] as const;

export const SKILLS: SkillGroup[] = [
  { title: 'Fundamentals', items: 'HTML • CSS • Basic JavaScript' },
  { title: 'Modern Stack', items: 'React • TypeScript • Vite' },
  { title: 'Tools', items: 'VS Code • Git • GitHub • Canva' },
  { title: 'Learning Next', items: 'Responsive Design • UI Basics • Python' },
];

export const PROJECTS: Project[] = [
  {
    title: 'Personal Portfolio v2',
    description: 'This website: minimal, premium, fully responsive in React + TS.',
    stack: 'React • TypeScript • Vite',
    status: 'Live',
  },
  {
    title: 'Semester Mini Project',
    description: 'A clean academic project slot for 3rd semester work.',
    stack: 'To be added',
    status: 'Coming Soon',
  },
  {
    title: 'Design Exploration',
    description: 'UI experiments, layouts and aesthetic studies.',
    stack: 'To be added',
    status: 'Coming Soon',
  },
];

export interface BoxDetail {
  label: string;
  value: string;
}

export interface BoxLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface BoxPanel {
  title: string;
  meta: string;
  description: string;
  details: BoxDetail[];
  link: BoxLink;
}

/** Detail panels shown in the home dialog for every key except Motion (which shows FILMS). */
export const BOX_PANELS: Record<string, BoxPanel[]> = {
  d: [
    {
      title: 'About',
      meta: 'Dimpal Sondarva • 3rd Semester Student',
      description: PROFILE.aboutLead,
      details: [
        { label: 'Role', value: PROFILE.role },
        { label: 'University', value: PROFILE.university },
        { label: 'Location', value: PROFILE.location },
      ],
      link: { label: 'About page', href: '/about/' },
    },
    {
      title: 'Skills',
      meta: 'What I use and what I am learning next',
      description: PROFILE.aboutBody,
      details: SKILLS.map((group) => ({ label: group.title, value: group.items })),
      link: { label: 'Skills page', href: '/about/#skills' },
    },
  ],
  i: [
    {
      title: 'Education',
      meta: 'Dr. Subhash University • 2024 – Present',
      description:
        "Bachelor's, 3rd semester at Dr. Subhash University in Gujarat, India. Building foundations in computer studies, design thinking and the web.",
      details: [
        { label: 'Degree', value: "Bachelor's, 3rd Semester" },
        { label: 'University', value: PROFILE.university },
        { label: 'Location', value: PROFILE.location },
        { label: 'Status', value: 'Currently pursuing' },
      ],
      link: { label: 'Education page', href: '/about/#education' },
    },
    {
      title: 'Learning',
      meta: 'Computer studies • Design thinking • Web',
      description:
        'I enjoy learning new tools, improving a little every day, and turning ideas into minimal, functional experiences.',
      details: [
        { label: 'Foundation', value: 'Computer studies & design thinking' },
        { label: 'Building with', value: 'React, TypeScript & modern web design' },
        { label: 'Learning next', value: 'Responsive Design • UI Basics • Python' },
      ],
      link: { label: 'About page', href: '/about/' },
    },
  ],
  p: PROJECTS.map((project) => ({
    title: project.title,
    meta: `${project.status} • ${project.stack}`,
    description: project.description,
    details: [
      { label: 'Status', value: project.status },
      { label: 'Stack', value: project.stack },
    ],
    link: { label: 'Projects page', href: '/about/#projects' },
  })),
  a: [
    {
      title: 'Instagram',
      meta: '@dimpal__.11 • Opens in a new tab',
      description:
        'Design experiments, layouts and everyday learning, posted as I go. Opens Instagram in a new tab.',
      details: [
        { label: 'Handle', value: '@dimpal__.11' },
        { label: 'Posted', value: 'Design experiments, layouts & everyday learning' },
        { label: 'Platform', value: 'Instagram' },
      ],
      link: { label: 'Open Instagram', href: 'https://www.instagram.com/dimpal__.11', external: true },
    },
    {
      title: 'Socials',
      meta: 'GitHub • LinkedIn • Instagram • X',
      description: 'Find Dimpal Sondarva across the web.',
      details: [
        { label: 'GitHub', value: 'github.com/dimpalsondarva' },
        { label: 'LinkedIn', value: 'linkedin.com/in/dimpal-sondarva' },
        { label: 'Instagram', value: '@dimpal__.11' },
        { label: 'X', value: '@Dimpal_Sondarva' },
      ],
      link: { label: 'Open X', href: 'https://x.com/Dimpal_Sondarva', external: true },
    },
  ],
  l: [
    {
      title: 'Contact',
      meta: "Let's talk • Open to internships, collaboration & mentorship",
      description:
        'Open to internships, collaboration and mentorship. Reach out on GitHub, LinkedIn, Instagram or X, or send a note through the contact page.',
      details: [
        { label: 'GitHub', value: 'github.com/dimpalsondarva' },
        { label: 'LinkedIn', value: 'linkedin.com/in/dimpal-sondarva' },
        { label: 'Instagram', value: '@dimpal__.11' },
        { label: 'X', value: '@Dimpal_Sondarva' },
      ],
      link: { label: 'Contact page', href: '/contact/' },
    },
    {
      title: 'Say hello',
      meta: 'Collaboration • Opportunities • Mentorship',
      description: 'Reach out for collaboration, opportunities, or just to say hi.',
      details: [
        { label: 'Based in', value: PROFILE.location },
        { label: 'Open to', value: 'Internships, collaboration & mentorship' },
        { label: 'Reach out', value: 'GitHub, LinkedIn, Instagram or X' },
      ],
      link: { label: 'Contact page', href: '/contact/' },
    },
  ],
};
