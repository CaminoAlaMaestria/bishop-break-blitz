import { createFileRoute, Link } from "@tanstack/react-router";

const TITLE = "Política de Privacidad — Alfil Rompeplatos";
const DESC = "Cómo Alfil Rompeplatos trata tus datos: todo se guarda en tu dispositivo, sin recopilar datos personales.";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacidad,
});

function Privacidad() {
  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground">
      <article className="mx-auto max-w-3xl space-y-4 rounded-2xl bg-card p-6 leading-relaxed text-card-foreground shadow">
        <h1 className="text-2xl font-bold">Política de Privacidad de Alfil Rompeplatos</h1>
        <p className="text-sm text-muted-foreground">Última actualización: 8 de octubre de 2026</p>

        <h2 className="text-xl font-semibold">1. Responsable</h2>
        <p>Esta política se aplica a la aplicación Alfil Rompeplatos (web y Android). Responsable: Juan Rafael Mari Soto. Contacto: <a className="underline" href="mailto:juanrafael@lacoladacrespins.es">juanrafael@lacoladacrespins.es</a>.</p>

        <h2 className="text-xl font-semibold">2. Datos que recogemos</h2>
        <p>No recogemos datos personales. No pedimos registro, nombre, correo, ubicación ni contactos. El récord de puntuación y las bonificaciones obtenidas se guardan únicamente en el almacenamiento local de tu dispositivo y nunca se envían a nuestros servidores.</p>

        <h2 className="text-xl font-semibold">3. Permisos</h2>
        <p>La app no solicita permisos especiales (ni cámara, ni micrófono, ni ubicación). Copiar un código de bonificación solo usa el portapapeles cuando tú pulsas el botón.</p>

        <h2 className="text-xl font-semibold">4. Compartición con terceros</h2>
        <p>No compartimos, vendemos ni cedemos datos a terceros. La app no incluye publicidad, analíticas de terceros ni herramientas de rastreo.</p>

        <h2 className="text-xl font-semibold">5. Almacenamiento y borrado</h2>
        <p>Los datos permanecen en tu dispositivo. Puedes borrarlos en cualquier momento eliminando los datos de la app o desinstalándola.</p>

        <h2 className="text-xl font-semibold">6. Menores</h2>
        <p>La app es apta para todos los públicos y no recoge conscientemente información de menores.</p>

        <h2 className="text-xl font-semibold">7. Cambios</h2>
        <p>Si esta política cambia, publicaremos la nueva versión en esta misma página con su fecha de actualización.</p>

        <p className="pt-2"><Link to="/" className="underline">← Volver al juego</Link></p>
      </article>
    </div>
  );
}
