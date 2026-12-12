"use client";

export default function OpenChatButton({
  label = "Preguntar al Asesor IA",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("edm-open-chat"))}
      className={`inline-flex items-center justify-center gap-2 cursor-pointer transition ${className}`}
    >
      <span aria-hidden="true">✦</span>
      <span>{label}</span>
    </button>
  );
}
