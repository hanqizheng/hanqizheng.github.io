import { PostArticle } from "@/components/PostArticle";
import {
  getCachedPublishedPostBySlugOrCanonicalSlug,
  listCachedAllPublishedPosts
} from "@/lib/cached-posts";
import { type Locale } from "@/lib/i18n";
import { createPostMetadata, localizedPostAlternates } from "@/lib/post-metadata";
import { canonicalPostSlug } from "@/lib/slug";
import { postPath } from "@/lib/urls";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

type PostParams = {
  slug: string;
};

export async function postMetadata(locale: Locale, params: PostParams): Promise<Metadata> {
  const post = await loadPost(locale, params.slug);

  if (!post) {
    return {
      title: "Post not found"
    };
  }

  const translations = await loadPublishedTranslations(post.translation_key);
  return createPostMetadata(post, localizedPostAlternates(translations));
}

export async function LocalizedPostPage({ locale, params }: { locale: Locale; params: PostParams }) {
  const post = await loadPost(locale, params.slug);

  if (!post) {
    notFound();
  }

  const path = postPath(post);

  if (path !== `/${locale}/posts/${encodeURIComponent(safeDecodeURIComponent(params.slug))}`) {
    permanentRedirect(path);
  }

  return <PostArticle post={post} locale={locale} />;
}

const loadPost = cache(async (locale: Locale, slugParam: string) => {
  const slug = canonicalPostSlug(safeDecodeURIComponent(slugParam));
  return getCachedPublishedPostBySlugOrCanonicalSlug(slug, locale);
});

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const loadPublishedTranslations = cache(async (translationKey: string) => {
  const posts = await listCachedAllPublishedPosts();
  return posts.filter((post) => post.translation_key === translationKey);
});
