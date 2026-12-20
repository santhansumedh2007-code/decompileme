export const scripts = ['topics.js', 'core.js', 'community.js', 'account.js', 'admin.js', 'app.js', 'style.css'].map(name => 'src/' + name);
export const siteFiles = ['index.html', 'robots.txt', 'sitemap.xml'];

// Netlify's URL is the primary domain, including on branch and preview builds.
export function useProductionUrl(source, address) {
  if (!address) return source;
  const url = new URL(address);
  if (url.protocol !== 'https:' || !/^[a-z0-9.-]+$/.test(url.host)) {
    throw new Error('Expected an HTTPS site address in the Netlify URL variable.');
  }
  return source.replaceAll('https://decompileme.netlify.app/', url.origin + '/');
}

export function isPublic(file) {
  return siteFiles.includes(file) || scripts.includes(file) || /^public\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(file);
}
