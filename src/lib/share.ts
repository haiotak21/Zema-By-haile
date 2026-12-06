// Share a link with the phone's share sheet when available, otherwise copy it to the clipboard.
export async function shareLink(opts: { title: string; text?: string; url: string }): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = new URL(opts.url, window.location.origin).toString();
  if (navigator.share) {
    try {
      // Only the link, like Spotify and Apple Music: the chat app's preview shows the cover, title and
      // artist, so a sentence in front would just repeat it.
      await navigator.share({ title: opts.title, url });
      return 'shared';
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return 'cancelled';
      // fall through to copying
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
