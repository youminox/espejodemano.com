import Link from "next/link";

export interface Crumb {
  label: string;
  href?: string;
}

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Migas de pan" className="mb-5 text-xs sm:text-sm text-[#78716c]">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-[#c8b8a9]" aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-[#8c5a3c] transition font-medium">
                {item.label}
              </Link>
            ) : (
              <span className="text-[#44403c] font-semibold line-clamp-1">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
