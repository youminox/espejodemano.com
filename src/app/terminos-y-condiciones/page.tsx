import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
  description: "Condiciones de acceso y uso del portal EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/terminos-y-condiciones/` },
};

export default function TerminosPage() {
  return (
    <SimplePage
      title="Términos y Condiciones de Uso"
      subtitle="Normas de utilización de los contenidos y herramientas interactivas de EspejoDeMano.com."
      crumbLabel="Términos y Condiciones"
    >
      <p>
        El acceso y navegación por <strong>{SITE_NAME}</strong>, propiedad de{" "}
        <strong>{OWNER_NAME}</strong> ({OWNER_CITY}, correo{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>), implica la aceptación de estos
        términos de uso.
      </p>

      <h2>1. Uso permitido</h2>
      <p>
        El usuario se compromete a utilizar los contenidos, el Selector Óptico y el Asesor IA de
        manera lícita y respetuosa, sin intentar extraer masivamente contenidos mediante scraping
        automatizado ni interferir con la infraestructura del sitio.
      </p>

      <h2>2. Información comercial y enlaces externos</h2>
      <p>
        Todas las comparativas, tablas técnicas y análisis de productos se elaboran con fines
        orientativos. Las condiciones finales de compra, precio, envío, garantía y devoluciones
        corresponden exclusivamente al comercio externo (como Amazon.es o Amazon.com) donde el
        usuario decida finalizar su pedido.
      </p>

      <h2>3. Modificaciones</h2>
      <p>
        {OWNER_NAME} se reserva el derecho a actualizar los contenidos, guías, precios de referencia
        y presentes términos en cualquier momento para mantener la información precisa y vigente.
      </p>
    </SimplePage>
  );
}
