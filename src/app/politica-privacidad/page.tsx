import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description: "Cómo tratamos y protegemos tus datos personales en EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/politica-privacidad/` },
};

export default function PoliticaPrivacidadPage() {
  return (
    <SimplePage
      title="Política de Privacidad"
      subtitle="Información transparente sobre el tratamiento de datos en EspejoDeMano.com."
      crumbLabel="Política de Privacidad"
    >
      <h2>1. Responsable del tratamiento</h2>
      <p>
        El responsable del tratamiento de los datos recogidos a través de{" "}
        <strong>{SITE_NAME}</strong> es <strong>{OWNER_NAME}</strong>, domiciliado en{" "}
        <strong>{OWNER_CITY}</strong>, con correo electrónico{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
      </p>

      <h2>2. Datos que recopilamos y finalidad</h2>
      <ul>
        <li>
          <strong>Consultas por correo electrónico:</strong> únicamente los datos que nos facilites
          voluntariamente para responder tu consulta.
        </li>
        <li>
          <strong>Asesor Óptico IA (Chat online):</strong> almacenamos los mensajes de la sesión de
          chat y un identificador anónimo de navegador para responder tus preguntas sobre espejos y
          mejorar la calidad del asistente. No introduzcas datos personales sensibles en el chat.
        </li>
        <li>
          <strong>Publicidad y medición (Google AdSense):</strong> Google y sus socios publicitarios
          pueden utilizar cookies o identificadores técnicos para mostrar anuncios relevantes según
          tus preferencias de consentimiento.
        </li>
      </ul>

      <h2>3. Conservación y derechos del usuario</h2>
      <p>
        Conservamos los datos únicamente durante el tiempo necesario para cumplir la finalidad para
        la que fueron recabados. Puedes ejercer tus derechos de acceso, rectificación, supresión,
        limitación u oposición escribiendo a{" "}
        <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>.
      </p>
    </SimplePage>
  );
}
