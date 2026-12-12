export default function SplitHeading({
  as: Tag = "h2",
  children,
  className = "",
}: {
  as?: "h1" | "h2" | "h3";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Tag className={`font-serif-editorial tracking-tight text-[#1c1917] ${className}`}>
      {children}
    </Tag>
  );
}
