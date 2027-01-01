const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']);
export const isVideo = id => typeof id === 'string' && /^[\w-]{11}$/.test(id);
export const qualities = [128, 192, 320];

export function videoId(input) {
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
    if (url.port || url.username || url.password) return null;
    let id;
    if (['youtu.be', 'www.youtu.be'].includes(url.hostname)) {
      id = url.pathname.match(/^\/([\w-]+)\/?$/)?.[1];
    } else if (hosts.has(url.hostname)) {
      id = /^\/watch\/?$/.test(url.pathname)
        ? url.searchParams.get('v')
        : url.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]+)\/?$/)?.[1];
    }
    return isVideo(id) ? id : null;
  } catch { return null; }
}

export function parseLinks(text) {
  const ids = new Set();
  let invalid = 0, duplicates = 0;
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const id = videoId(token);
    if (!id) invalid++;
    else if (ids.has(id)) duplicates++;
    else ids.add(id);
  }
  return { ids: [...ids], invalid, duplicates };
}
