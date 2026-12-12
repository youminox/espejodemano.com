import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sobre Nosotros y Metodología Editorial",
  description:
    "Conoce el criterio óptico, las pruebas de aumento 1x–20x, índice CRI y la independencia editorial de EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/sobre-nosotros/` },
};

export default function SobreNosotrosPage() {
  return (
    <SimplePage
      title="Sobre Nosotros y Metodología de Evaluación"
      subtitle="Cómo evaluamos espejos de mano, aumentos ópticos, iluminación LED y accesorios de tocador en EspejoDeMano.com."
      crumbLabel="Sobre Nosotros"
    >
      <p>
        <strong>{SITE_NAME}</strong> es una publicación editorial independiente en español creada y
        gestionada por <strong>{OWNER_NAME}</strong>, domiciliado en <strong>{OWNER_CITY}</strong>{" "}
        (correo de contacto:{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>). Nuestro propósito es ofrecer guías
        técnicas claras y comparativas honestas para elegir espejos de mano, espejos LED, espejos
        de aumento, modelos compactos de viaje y herramientas de barbería o tocador sin caer en
        reclamos publicitarios vacíos.
      </p>

      <h2>Nuestra metodología de análisis óptico y práctico</h2>
      <ul>
        <li>
          <strong>Calidad del vidrio y planitud:</strong> diferenciamos entre vidrio flotado
          plateado sin cobre (2,5–3 mm) y superficies acrílicas o cristales finos que introducen
          efecto ola en los bordes.
        </li>
        <li>
          <strong>Distancia focal real en aumentos (3x a 20x):</strong> documentamos la distancia de
          enfoque segura en centímetros para que personas con presbicia, miopía o quienes practican
          delineado preciso eviten mareos e inversión óptica.
        </li>
        <li>
          <strong>Iluminación LED, Kelvin y CRI:</strong> priorizamos modelos recargables USB-C con
          índice de reproducción cromática CRI &gt;90 y selector de temperatura (3000K cálida, 4500K
          neutra día y 6000K fría) para no distorsionar el tono de base o corrector.
        </li>
        <li>
          <strong>Ergonomía y durabilidad:</strong> revisamos peso en gramos, equilibrio del mango,
          firmeza de bisagras en compactos de bolso y sellado frente a la humedad del baño.
        </li>
      </ul>

      <h2>Transparencia editorial y financiación</h2>
      <p>
        El sitio se financia mediante publicidad programática de Google AdSense y enlaces de
        afiliado del Programa de Afiliados de Amazon (Amazon España y Amazon Estados Unidos). Los
        enlaces comerciales están claramente identificados con atributos{" "}
        <code>rel=&quot;nofollow sponsored&quot;</code> y nunca alteran nuestros criterios de
        selección ni tienen coste adicional para el lector.
      </p>
    </SimplePage>
  );
}
