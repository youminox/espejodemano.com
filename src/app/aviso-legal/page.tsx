import type { Metadata } from "next";
import SimplePage from "@/components/SimplePage";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso Legal",
  description: "Información legal y datos del titular de EspejoDeMano.com.",
  alternates: { canonical: `${SITE_URL}/aviso-legal/` },
};

export default function AvisoLegalPage() {
  return (
    <SimplePage
      title="Aviso Legal"
      subtitle="Datos identificativos del titular del sitio web y condiciones generales de uso."
      crumbLabel="Aviso Legal"
    >
      <h2>1. Datos identificativos del titular</h2>
      <p>
        En cumplimiento de la normativa aplicable de servicios de la sociedad de la información y
        comercio electrónico, se informa que el sitio web <strong>{SITE_URL}</strong> ({SITE_NAME})
        es propiedad de:
      </p>
      <ul>
        <li>
          <strong>Titular:</strong> {OWNER_NAME}
        </li>
        <li>
          <strong>Domicilio:</strong> {OWNER_CITY}
        </li>
        <li>
          <strong>Correo electrónico de contacto:</strong>{" "}
          <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a>
        </li>
      </ul>

      <h2>2. Objeto y contenido del sitio web</h2>
      <p>
        {SITE_NAME} ofrece contenido informativo, educativo y comparativas comerciales sobre espejos
        de mano, iluminación LED para tocador, espejos de aumento, espejos de bolsillo, peluquería y
        cuidado personal. El sitio no vende productos directamente ni gestiona cobros ni envíos:
        cuando se incluyen enlaces de compra, estos dirigen a plataformas de terceros como Amazon.
      </p>

      <h2>3. Propiedad intelectual</h2>
      <p>
        Todos los textos, estructuras editoriales, tablas comparativas, diseño gráfico, código
        fuente e imágenes propias publicados en {SITE_NAME} pertenecen a {OWNER_NAME} o cuentan con
        licencia válida para su uso. Queda prohibida la reproducción total o parcial con fines
        comerciales sin autorización expresa por escrito.
      </p>

      <h2>4. Exclusión de responsabilidad</h2>
      <p>
        Los precios, disponibilidad y especificaciones de los productos enlazados en tiendas de
        terceros pueden variar sin previo aviso. Los artículos sobre piel sensible, rosácea o
        presbicia tienen carácter meramente informativo y no sustituyen el consejo de un
        dermatólogo u optometrista.
      </p>
    </SimplePage>
  );
}
