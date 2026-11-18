import Link from "next/link";

export default function Inicio() {
  return (
    <main>
      <h1>Sistema Orión</h1>
      <p className="suave">Votaciones de la asamblea rover.</p>
      <div className="tarjeta">
        <p>La votación estará disponible aquí durante la asamblea.</p>
        <Link href="/admin">Panel de administración</Link>
      </div>
    </main>
  );
}
