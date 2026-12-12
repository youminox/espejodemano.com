import Link from "next/link";

export default function Pagination({
  basePath,
  currentPage,
  totalPages,
}: {
  basePath: string;
  currentPage: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pageHref = (n: number) => (n === 1 ? basePath : `${basePath}page/${n}/`);
  const pages: number[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 2) {
      pages.push(i);
    }
  }

  return (
    <nav aria-label="Paginación de artículos" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {currentPage > 1 && (
        <Link
          href={pageHref(currentPage - 1)}
          className="rounded-full border border-[#e4d7ca] bg-white px-4 py-2 text-xs font-bold text-[#44403c] hover:border-[#b67f5e] hover:text-[#8c5a3c]"
        >
          ← Anterior
        </Link>
      )}

      {pages.map((n, idx) => {
        const prev = pages[idx - 1];
        return (
          <span key={n} className="inline-flex items-center gap-2">
            {prev && n - prev > 1 && <span className="px-1 text-[#a8a29e]">…</span>}
            {n === currentPage ? (
              <span
                aria-current="page"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1c1917] text-xs font-bold text-white"
              >
                {n}
              </span>
            ) : (
              <Link
                href={pageHref(n)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e4d7ca] bg-white text-xs font-bold text-[#44403c] hover:border-[#b67f5e] hover:text-[#8c5a3c]"
              >
                {n}
              </Link>
            )}
          </span>
        );
      })}

      {currentPage < totalPages && (
        <Link
          href={pageHref(currentPage + 1)}
          className="rounded-full border border-[#e4d7ca] bg-white px-4 py-2 text-xs font-bold text-[#44403c] hover:border-[#b67f5e] hover:text-[#8c5a3c]"
        >
          Siguiente →
        </Link>
      )}
    </nav>
  );
}
