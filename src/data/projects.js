// All content below is taken from the resume (Mukund_Bondre_Resume.pdf).
// `github: null` => resume lists no repository; the UI shows a placeholder button.
// `image: null`  => a generated preview is shown; drop a real screenshot path here
//                   (e.g. "/screenshots/goicar.jpg") and it is used automatically.
// Goicar: no screenshot yet (the live site was unreachable from the capture network).
export const projects = [
  {
    id: 'goicar',
    name: 'Goicar – Admin Portal',
    tag: 'Production · Full Stack',
    description:
      'Scalable admin portal with an Angular frontend and Node.js backend. Secured with JWT authentication and role-based access control, backed by optimized PostgreSQL queries and deployed on AWS EC2 with Nginx and PM2.',
    tech: ['angular', 'nodejs', 'typescript', 'sequelize', 'tailwind', 'postgresql', 'aws', 'nginx', 'pm2'],
    liveUrl: 'https://app.goi.cab/',
    github: null,
    image: null,
    accent: '#22d3ee',
    variant: 'dashboard',
  },
  {
    id: 'aries',
    name: 'Aries Everywhere – Admin Portal',
    tag: 'Production · Full Stack',
    description:
      'Admin portal where I delivered new features, enhanced existing modules, integrated backend APIs with the Angular UI, and managed test deployments on AWS EC2.',
    tech: ['angular', 'nodejs', 'typescript', 'sequelize', 'tailwind', 'postgresql', 'aws'],
    liveUrl: 'https://app.ariesagro.com/',
    github: null,
    image: '/screenshots/aries.jpg',
    accent: '#a78bfa',
    variant: 'table',
  },
  {
    id: 'optimus',
    name: 'Optimus – Corporate Website',
    tag: 'Production · Frontend + API',
    description:
      'Responsive corporate website built with Next.js and Tailwind CSS. Includes Next.js REST endpoints for form submissions, CSV imports and validation, plus structured Sanity CMS schemas for dynamic content.',
    tech: ['nextjs', 'react', 'typescript', 'tailwind', 'sanity'],
    liveUrl: 'https://optimus.tech/',
    github: null,
    image: '/screenshots/optimus.jpg',
    accent: '#f472b6',
    variant: 'landing',
  },
  {
    id: 'twiller',
    name: 'Twiller – Social Media Platform',
    tag: 'MERN Internship Project',
    description:
      'MERN-stack social platform with feeds, user profiles and post CRUD. REST APIs built with Express.js and MongoDB, with authentication, deployed on Firebase.',
    tech: ['mongodb', 'express', 'react', 'nodejs', 'firebase'],
    liveUrl: 'https://twiller-1300a.web.app',
    github: null,
    image: '/screenshots/twiller.jpg',
    accent: '#38bdf8',
    variant: 'feed',
  },
  {
    id: 'bitdyad',
    name: 'Bitdyad – Number Systems App',
    tag: 'Mobile · Google Play',
    description:
      'Educational React Native app on Google Play for mastering Binary, Octal, Decimal and Hexadecimal. Features a real-time converter, calculator-style interface, interactive quizzes (MCQ, True/False, Fill-in-the-Blanks) and offline learning guides.',
    tech: ['react', 'googleplay'],
    liveUrl: 'https://play.google.com/store/apps/details?id=com.msbondre.bitdyad',
    github: null,
    image: '/screenshots/bitdyad.jpg',
    accent: '#34d399',
    variant: 'mobile',
  },
];
