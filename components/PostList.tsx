import { formatPostExcerpt } from "@/lib/excerpt";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { PublishedPostSummary } from "@/lib/posts";
import { formatDisplayDate, postPath } from "@/lib/urls";
import Link from "next/link";

export function PostList({ posts, locale }: { posts: PublishedPostSummary[]; locale: Locale }) {
  const dict = getDictionary(locale);

  if (posts.length === 0) {
    return (
      <div className="empty-state">
        <p>{dict.posts.empty}</p>
      </div>
    );
  }

  return (
    <section className="post-index" aria-label={dict.meta.postsTitle}>
      <div className="post-list">
        {posts.map((post) => (
          <Link className="post-list-item" href={postPath(post)} key={post.id}>
            <article>
              <div className="post-list-header">
                <h2 className="post-list-title">{post.title}</h2>
                <time className="post-list-meta" dateTime={post.published_at ?? undefined}>
                  {formatDisplayDate(post.published_at, locale)}
                </time>
              </div>
              {post.excerpt ? <p className="post-list-excerpt">{formatPostExcerpt(post.excerpt)}</p> : null}
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}
