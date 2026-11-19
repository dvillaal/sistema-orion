import { redirect } from "next/navigation";

/** La votación ahora empieza en el inicio; se conserva la ruta por si alguien la tiene guardada. */
export default function Votar() {
  redirect("/");
}
