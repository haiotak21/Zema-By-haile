// /news (all posts, by category) and /news/<id> (one post).
import React, { useEffect, useState } from 'react';
import { Newspaper, ArrowLeft, Share2, Pin } from 'lucide-react';
import { api } from '../../lib/api';
import { routeParam, newsPath, goTo } from '../../lib/useUrlTab';
import { NEWS_CATEGORY_LABELS, fmtDate, type NewsItem } from '../../lib/content';
import { shareLink } from '../../lib/share';
import { tr } from '../../utils/tr';

export const NewsCard: React.FC<{ post: NewsItem; compact?: boolean }> = ({ post, compact }) => (
  <button
    type="button"
    onClick={() => goTo(newsPath(post.id))}
    className="text-left bg-[#201f22]/60 border border-white/10 rounded-2xl overflow-hidden hover:bg-[#2a2a2c] transition-colors cursor-pointer flex flex-col"
  >
    {post.coverUrl ? (
      <img src={post.coverUrl} alt="" loading="lazy" className="w-full aspect-[1200/630] object-cover" />
    ) : (
      <span className="w-full aspect-[1200/630] bg-gradient-to-br from-[#00ddfa]/25 to-[#FFD700]/20 flex items-center justify-center">
        <Newspaper className="w-10 h-10 text-white/60" />
      </span>
    )}
    <span className="p-4 space-y-1.5 block">
      <span className="flex items-center gap-2 text-[11px] text-[#859397]">
        {post.pinned && <Pin className="w-3 h-3 text-[#FFD700]" aria-label={tr('Pinned')} />}
        <span className="font-bold uppercase tracking-wider text-[#00daf6]">{tr(NEWS_CATEGORY_LABELS[post.category] || post.category)}</span>
        <span>· {fmtDate(post.publishAt)}</span>
      </span>
      <span className="block font-bold text-white line-clamp-2">{post.title}</span>
      {!compact && <span className="block text-sm text-[#bac9cd] line-clamp-3">{post.summary}</span>}
    </span>
  </button>
);

const NewsList: React.FC = () => {
  const [category, setCategory] = useState('');
  const [posts, setPosts] = useState<NewsItem[] | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPosts(null);
    setPage(0);
    api
      .get<{ posts: NewsItem[]; hasMore: boolean }>(`/api/news?category=${category}`)
      .then((r) => (setPosts(r.posts), setHasMore(r.hasMore)))
      .catch((e) => setError(e.message));
  }, [category]);

  const more = async () => {
    const r = await api.get<{ posts: NewsItem[]; hasMore: boolean }>(`/api/news?category=${category}&page=${page + 1}`);
    setPosts((p) => [...(p || []), ...r.posts]);
    setHasMore(r.hasMore);
    setPage(page + 1);
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center gap-3">
        <Newspaper className="w-7 h-7 text-[#FFD700]" />
        <h1 className="text-3xl font-extrabold text-white">{tr('News')}</h1>
      </div>
      <div className="flex gap-2 flex-wrap" role="tablist">
        {[['', 'All'], ...Object.entries(NEWS_CATEGORY_LABELS)].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={category === key}
            onClick={() => setCategory(key)}
            className={`px-4 py-1.5 rounded-full text-sm font-bold cursor-pointer border ${category === key ? 'bg-[#00ddfa] text-[#001f25] border-[#00ddfa]' : 'border-white/15 text-[#bac9cd] hover:text-white'}`}
          >
            {tr(label)}
          </button>
        ))}
      </div>
      {error && <p className="text-red-300">{error}</p>}
      {posts === null && !error && <p className="text-[#859397]">{tr('Loading…')}</p>}
      {posts?.length === 0 && <p className="text-center text-[#bac9cd] py-20 border border-dashed border-white/10 rounded-2xl">{tr('No news yet.')}</p>}
      {!!posts?.length && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((p) => (
            <NewsCard key={p.id} post={p} />
          ))}
        </div>
      )}
      {hasMore && (
        <div className="text-center">
          <button type="button" onClick={more} className="px-5 py-2 rounded-full border border-white/20 text-white text-sm font-bold cursor-pointer hover:bg-white/10">
            {tr('Show more')}
          </button>
        </div>
      )}
    </div>
  );
};

const NewsPost: React.FC<{ id: string }> = ({ id }) => {
  const [post, setPost] = useState<NewsItem | null>(null);
  const [missing, setMissing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    setPost(null);
    setMissing(false);
    api.get<NewsItem>(`/api/news/${encodeURIComponent(id)}`).then(setPost).catch(() => setMissing(true));
  }, [id]);

  if (missing)
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-2xl font-bold text-white">{tr("This post isn't available")}</p>
        <button type="button" onClick={() => goTo('/news')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
          {tr('All news')}
        </button>
      </div>
    );
  if (!post) return <p className="text-[#859397] py-10">{tr('Loading…')}</p>;

  const share = async () => {
    const r = await shareLink({ title: post.title, text: post.summary, url: newsPath(post.id) });
    if (r === 'copied') {
      setMsg(tr('Link copied'));
      setTimeout(() => setMsg(null), 2500);
    }
  };
  const scheduled = new Date(post.publishAt).getTime() > Date.now();

  return (
    <article className="max-w-3xl mx-auto space-y-6 pb-16">
      <button type="button" onClick={() => goTo('/news')} className="flex items-center gap-2 text-sm text-[#bac9cd] hover:text-white cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> {tr('All news')}
      </button>
      {post.coverUrl && <img src={post.coverUrl} alt="" className="w-full rounded-2xl border border-white/10 aspect-[1200/630] object-cover" />}
      <div className="space-y-2">
        <p className="text-xs text-[#859397]">
          <span className="font-bold uppercase tracking-wider text-[#00daf6]">{tr(NEWS_CATEGORY_LABELS[post.category] || post.category)}</span> · {fmtDate(post.publishAt)} · {post.authorName}
          {scheduled && <span className="ml-2 text-amber-300 font-bold">{tr('Scheduled — only staff can see this')}</span>}
        </p>
        <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">{post.title}</h1>
      </div>
      <div className="text-[#e5e1e4] leading-relaxed whitespace-pre-wrap text-[15px]">{post.body}</div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={share} className="px-4 py-2 rounded-full border border-white/20 text-white text-sm font-bold flex items-center gap-2 cursor-pointer hover:bg-white/10">
          <Share2 className="w-4 h-4" /> {tr('Share')}
        </button>
        {msg && <span role="status" className="text-sm text-[#00ddfa]">{msg}</span>}
      </div>
    </article>
  );
};

/** /news shows the list, /news/<id> one post. */
export const NewsPage: React.FC<{ onNavigate?: (to: string) => void }> = () => {
  const id = routeParam();
  return id ? <NewsPost id={id} /> : <NewsList />;
};
