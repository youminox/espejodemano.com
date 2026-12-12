import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import OpenChatButton from "@/components/OpenChatButton";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Contacta con el equipo editorial de EspejoDeMano.com para consultas, correcciones técnicas o sugerencias de análisis.",
  alternates: { canonical: `${SITE_URL}/contacto/` },
};

export default function ContactoPage() {
  return (
    <SimplePage
      title="Contacto"
      subtitle="¿Tienes una duda técnica sobre aumentos, luz LED o quieres sugerirnos un espejo para analizar?"
      crumbLabel="Contacto"
    >
      <p>
        Puedes escribir directamente al equipo responsable de <strong>{SITE_NAME}</strong>{" "}
        (propiedad de <strong>{OWNER_NAME}</strong>, {OWNER_CITY}) a través de nuestro correo
        oficial:
      </p>
      <ul>
        <li>
          <strong>Correo electrónico:</strong>{" "}
          <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>
        </li>
        <li>
          <strong>Titular responsable:</strong> {OWNER_NAME}
        </li>
        <li>
          <strong>Ubicación:</strong> {OWNER_CITY}
        </li>
      </ul>

      <h2>Asesoramiento inmediato en español</h2>
      <p>
        Si necesitas una recomendación rápida sobre qué aumento elegir para presbicia, qué espejo
        de bolsillo cabe en un bolso pequeño o qué temperatura LED comprar, puedes usar nuestro
        Asesor Óptico IA en tiempo real:
      </p>
      <div className="my-6 not-prose">
        <OpenChatButton
          label="Abrir Asesor Óptico IA ahora"
          className="rounded-full bg-[#1c1917] px-6 py-3 text-sm font-bold text-white hover:bg-[#8c5a3c]"
        />
      </div>
    </SimplePage>
  );
}
