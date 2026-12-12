import Image from "next/image";
import Link from "next/link";
import type { ArticleIndexEntry } from "@/lib/content";

export default function ArticleCard({
  article,
  categoryName,
  showImage = true,
}: {
  article: ArticleIndexEntry;
  categoryName?: string;
  showImage?: boolean;
}) {
  const hasPhoto = Boolean(showImage && article.image?.src);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eae0d7] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#c89d7c] hover:shadow-lg">
      {hasPhoto && article.image && (
        <Link href={article.path} className="relative block aspect-[16/9] w-full overflow-hidden bg-[#f4ece4]">
          <Image
            src={article.image.src}
            alt={article.image.alt}
            width={article.image.width || 1200}
            height={article.image.height || 675}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <span className="absolute left-3 top-3 rounded-full bg-[#1c1917]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#fcfaf7] backdrop-blur-sm">
            {article.type === "transactional" ? "Comparativa" : "Guía Óptica"}
          </span>
        </Link>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
          <span className="rounded-full bg-[#f7efe7] px-2.5 py-0.5 text-[#8c5a3c]">
            {categoryName || article.category.replace(/-/g, " ")}
          </span>
          {!hasPhoto && (
            <span className="rounded-full border border-[#e7dcd1] px-2 py-0.5 text-[#78716c]">
              {article.type === "transactional" ? "Análisis" : "Guía"}
            </span>
          )}
          <span className="ml-auto font-medium normal-case tracking-normal text-[#78716c]">
            {article.readingMinutes} min
          </span>
        </div>

        <h3 className="mt-3 font-serif-editorial text-lg font-bold leading-snug text-[#1c1917] group-hover:text-[#8c5a3c] transition">
          <Link href={article.path}>{article.title}</Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-[#57534e]">
          {article.excerpt}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[#f3eae2] pt-3 text-xs text-[#78716c]">
          <time dateTime={article.dateModified}>{article.dateModified}</time>
          <Link
            href={article.path}
            className="font-bold text-[#8c5a3c] group-hover:translate-x-0.5 transition inline-flex items-center gap-1"
          >
            Leer guía <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
