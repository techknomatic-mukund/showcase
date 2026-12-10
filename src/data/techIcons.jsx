import {
  SiAngular, SiNodedotjs, SiTypescript, SiTailwindcss, SiPostgresql, SiNginx, SiPm2,
  SiSequelize, SiNextdotjs, SiReact, SiSanity, SiMongodb, SiExpress, SiFirebase, SiGoogleplay,
} from 'react-icons/si';
import { FaAws } from 'react-icons/fa';

// key -> label + icon + brand colour
export const techIcons = {
  angular: { label: 'Angular', Icon: SiAngular, color: '#dd0031' },
  nodejs: { label: 'Node.js', Icon: SiNodedotjs, color: '#5fa04e' },
  typescript: { label: 'TypeScript', Icon: SiTypescript, color: '#3178c6' },
  tailwind: { label: 'Tailwind CSS', Icon: SiTailwindcss, color: '#38bdf8' },
  postgresql: { label: 'PostgreSQL', Icon: SiPostgresql, color: '#6b9ad4' },
  aws: { label: 'AWS', Icon: FaAws, color: '#ff9900' },
  nginx: { label: 'Nginx', Icon: SiNginx, color: '#2dbb5d' },
  pm2: { label: 'PM2', Icon: SiPm2, color: '#a78bfa' },
  sequelize: { label: 'Sequelize', Icon: SiSequelize, color: '#52b0e7' },
  nextjs: { label: 'Next.js', Icon: SiNextdotjs, color: '#ffffff' },
  react: { label: 'React', Icon: SiReact, color: '#61dafb' },
  sanity: { label: 'Sanity CMS', Icon: SiSanity, color: '#f36458' },
  mongodb: { label: 'MongoDB', Icon: SiMongodb, color: '#47a248' },
  express: { label: 'Express.js', Icon: SiExpress, color: '#e5e7eb' },
  firebase: { label: 'Firebase', Icon: SiFirebase, color: '#ffca28' },
  googleplay: { label: 'Google Play', Icon: SiGoogleplay, color: '#34d399' },
};
