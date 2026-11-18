import Link from "next/link";

export default function Inicio() {
  return (
    <main>
      <h1>Sistema Orión</h1>
      <p className="suave">Votaciones de la asamblea rover.</p>
      <Link href="/votar" className="boton-grande">
        Ir a votar
      </Link>
      <p className="suave">
        ¿Eres administrador? <Link href="/admin">Panel de administración</Link>
      </p>
    </main>
  );
}
