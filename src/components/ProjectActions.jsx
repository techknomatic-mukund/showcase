import { FiExternalLink, FiGithub } from 'react-icons/fi';

// Live Demo + GitHub buttons, shared by the classic cards and the 3D journey panels.
export default function ProjectActions({ liveUrl, github }) {
  return (
    <div className="actions">
      <a className="btn btn-primary" href={liveUrl} target="_blank" rel="noopener noreferrer">
        <FiExternalLink /> {liveUrl.includes('play.google') ? 'View on Google Play' : 'Live Demo'}
      </a>
      {github ? (
        <a className="btn btn-ghost" href={github} target="_blank" rel="noopener noreferrer">
          <FiGithub /> GitHub
        </a>
      ) : (
        <span className="btn btn-ghost btn-disabled" title="Repository link not provided yet" aria-disabled="true">
          <FiGithub /> GitHub · Soon
        </span>
      )}
    </div>
  );
}
