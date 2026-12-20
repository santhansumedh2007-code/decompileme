export const scripts = ['topics.js', 'core.js', 'community.js', 'account.js', 'admin.js', 'app.js', 'style.css'].map(name => 'src/' + name);
export function isPublic(file) {
  return file === 'index.html' || scripts.includes(file) || /^public\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(file);
}
