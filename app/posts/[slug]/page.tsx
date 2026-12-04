import { getCachedPublishedPostByAnyLocaleSlugOrCanonicalSlug } from "@/lib/cached-posts";
import { canonicalPostSlug } from "@/lib/slug";
import { postPath } from "@/lib/urls";
import { notFound, permanentRedirect } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getCachedPublishedPostByAnyLocaleSlugOrCanonicalSlug(
    canonicalPostSlug(safeDecodeURIComponent(slug))
  );

  if (!post) {
    notFound();
  }

  permanentRedirect(postPath(post));
}

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
