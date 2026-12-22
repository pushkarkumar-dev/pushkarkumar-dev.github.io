export default {
  tempt: 'Go up on ".." when there is a folder to leave. Any other part that is not empty and not "." is a folder name.',
  swap: [['if (part.equals("..")) { if (!stack.isEmpty()) stack.pop(); }', 'if (part.equals("..") && !stack.isEmpty()) stack.pop();']],
  breaks: [['/../a'], ['/a/../../b']],
  hint: 'Try going up more often than you went down.',
  why: 'At the root the stack is empty, so ".." falls through to the next line and is pushed like a folder name. Going up from the root must do nothing.',
  legal: (path) => {
    if (typeof path !== 'string' || path[0] !== '/') return 'The path must start with a slash.';
    if (path.length > 30) return 'Keep the path under 31 characters.';
    return /^[A-Za-z0-9_./]+$/.test(path) || 'Use only letters, digits, dots, underscores and slashes.';
  },
};
