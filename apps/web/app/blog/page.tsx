import Link from "next/link";
import { notFound } from "next/navigation";
import { api, formatDate } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";

export const revalidate = 30;
export const metadata = { title: "Artikel" };

export default async function BlogPage() {
  // PRD-02 §39/40 — hidden menu => direct URL returns 404
  const { navigation } = await getSiteSettings();
  if (!navigation.articles) notFound();

  let posts: any[] = [];
  try {
    posts = await api("/posts?limit=50");
  } catch {
    return <p className="text-red-600">Gagal memuat artikel.</p>;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Artikel</h1>
      {posts.length === 0 ? (
        <p className="text-neutral-500">Belum ada artikel yang dipublikasikan.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <li key={post.id} className="rounded-lg border p-4 hover:bg-neutral-50">
              <Link href={`/blog/${post.slug}`}>
                <span className="text-xs font-medium text-emerald-700">{post.category?.name}</span>
                <h2 className="font-semibold">{post.title}</h2>
                <p className="line-clamp-3 text-sm text-neutral-600">{post.excerpt}</p>
                <span className="text-xs text-neutral-400">
                  {post.author?.name} · {formatDate(post.publishedAt ?? post.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
