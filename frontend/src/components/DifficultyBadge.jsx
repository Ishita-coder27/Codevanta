const LOOK = { easy: "badge-success", medium: "badge-warning", hard: "badge-error" };

/** The one way a difficulty is shown. Sessions store it in small letters, problems don't. */
function DifficultyBadge({ level }) {
  const key = level?.toLowerCase();
  return LOOK[key] ? <span className={`badge ${LOOK[key]}`}>{key}</span> : null;
}

export default DifficultyBadge;
