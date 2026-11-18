import type { Metadata } from "next";
import { PantallaVotacion } from "./pantalla-votacion";

export const metadata: Metadata = { title: "Votar · Sistema Orión" };

export default function Votar() {
  return (
    <main className="pantalla-votante">
      <h1>Votación</h1>
      <PantallaVotacion />
    </main>
  );
}
