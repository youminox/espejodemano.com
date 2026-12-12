import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description: "Detalle de las cookies técnicas, publicitarias y de afiliados utilizadas en EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/politica-de-cookies/` },
};

export default function PoliticaCookiesPage() {
  return (
    <SimplePage
      title="Política de Cookies"
      subtitle="Uso de cookies técnicas, publicidad de Google AdSense y enlaces de afiliado en EspejoDeMano.com."
      crumbLabel="Política de Cookies"
    >
      <p>
        En <strong>{SITE_NAME}</strong>, titularidad de <strong>{OWNER_NAME}</strong> ({OWNER_CITY},
        contacto: <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), utilizamos cookies propias y
        de terceros para garantizar el funcionamiento técnico de la web, gestionar la publicidad y
        atribuir correctamente las compras realizadas mediante enlaces de afiliado.
      </p>

      <h2>Tipos de cookies empleadas</h2>
      <ul>
        <li>
          <strong>Cookies técnicas y de almacenamiento local:</strong> necesarias para recordar la
          tienda de Amazon preferida (España o EE. UU.) y mantener el hilo de conversación en el
          Asesor Óptico IA.
        </li>
        <li>
          <strong>Cookies publicitarias (Google AdSense):</strong> utilizadas por Google para servir
          anuncios adaptados o no personalizados, limitar la frecuencia de impresión y prevenir
          tráfico inválido.
        </li>
        <li>
          <strong>Cookies de afiliación (Amazon):</strong> al hacer clic en un enlace hacia
          Amazon.es o Amazon.com, Amazon puede registrar una cookie de sesión de 24 horas para
          identificar la referencia comercial.
        </li>
      </ul>

      <h2>Cómo desactivar o eliminar cookies</h2>
      <p>
        Puedes configurar, bloquear o eliminar las cookies en cualquier momento desde las opciones
        de privacidad de tu navegador (Chrome, Safari, Firefox o Edge) o gestionar tus preferencias
        publicitarias desde la página oficial de configuración de anuncios de Google.
      </p>
    </SimplePage>
  );
}
