import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso de Afiliados de Amazon",
  description: "Declaración de transparencia sobre el Programa de Afiliados de Amazon en EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/aviso-afiliados-amazon/` },
};

export default function AvisoAfiliadosPage() {
  return (
    <SimplePage
      title="Aviso de Afiliados de Amazon"
      subtitle="Transparencia completa sobre cómo funcionan los enlaces de compra en EspejoDeMano.com."
      crumbLabel="Aviso de Afiliados"
    >
      <p>
        <strong>{SITE_NAME}</strong>, sitio web propiedad de <strong>{OWNER_NAME}</strong>{" "}
        (domiciliado en {OWNER_CITY}, email{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), participa en el{" "}
        <strong>Programa de Afiliados de Amazon</strong> (Amazon Services LLC Associates Program en{" "}
        <code>amazon.com</code> bajo el identificador <code>charlielingan-20</code> y Programa de
        Afiliados de Amazon EU en <code>amazon.es</code> bajo el identificador{" "}
        <code>charlielingan-21</code>).
      </p>

      <h2>¿Tiene algún coste extra para ti?</h2>
      <p>
        <strong>No.</strong> Como Afiliado de Amazon, obtenemos una pequeña comisión por las compras
        adscritas que cumplen los requisitos aplicables, pero el precio que pagas en Amazon es
        exactamente el mismo que si accedieras directamente.
      </p>

      <h2>Independencia de nuestras recomendaciones</h2>
      <p>
        Las recomendaciones de espejos de mano, modelos con luz LED, espejos de aumento y accesorios
        de tocador responden únicamente a criterios técnicos (calidad del vidrio, distorsión, CRI,
        temperatura Kelvin, ergonomía y durabilidad). Todos los enlaces comerciales incluyen el
        atributo <code>rel=&quot;nofollow sponsored&quot;</code> conforme a las directrices de
        Google.
      </p>
    </SimplePage>
  );
}
