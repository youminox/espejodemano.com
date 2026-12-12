import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";

export default function SimplePage({
  title,
  subtitle,
  crumbLabel,
  children,
}: {
  title: string;
  subtitle?: string;
  crumbLabel: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: crumbLabel }]} />
        <header className="mb-8 border-b border-[#ebe1d7] pb-6">
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1c1917]">
            {title}
          </h1>
          {subtitle && <p className="mt-3 text-base text-[#57534e]">{subtitle}</p>}
        </header>
        <div className="article-prose">{children}</div>
      </main>
      <Footer />
    </>
  );
}
