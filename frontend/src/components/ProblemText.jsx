/** Problem text, where `backticks` mark code. */
function ProblemText({ text = "" }) {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}

export default ProblemText;
