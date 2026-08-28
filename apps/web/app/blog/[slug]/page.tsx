import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { api, formatDate } from "@/lib/api";

export const revalidate = 30;

async function getPost(slug: string) {
  try {
    return await api(`/posts/slug/${slug}`);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post || post.status !== "PUBLISHED") return { title: "Artikel tidak ditemukan" };
  return {
    title: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt,
    openGraph: { title: post.title, description: post.excerpt, images: post.ogImage ? [post.ogImage] : undefined },
    alternates: { canonical: post.canonicalUrl },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post || post.status !== "PUBLISHED") notFound();

  return (
    <article className="prose prose-emerald max-w-none">
      <span className="text-xs font-medium text-emerald-700">{post.category?.name}</span>
      <h1 className="mt-1 text-3xl font-bold">{post.title}</h1>
      <p className="text-sm text-neutral-500">
        {post.author?.name} · {formatDate(post.publishedAt ?? post.createdAt)}
      </p>
      {/* Sanitized server-side (PRD-02 §14) — only whitelisted tags/attrs survive */}
      <div className="article-content mt-6" dangerouslySetInnerHTML={{ __html: post.content }} />
    </article>
  );
}
