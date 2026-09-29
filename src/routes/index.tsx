import { createFileRoute } from "@tanstack/react-router";
import BishopGame from "@/components/BishopGame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Alfil Rompeplatos — Arcade de ajedrez" },
      { name: "description", content: "Juego arcade: mueve el alfil por las diagonales, rompe platos y esquiva alfiles enemigos." },
      { property: "og:title", content: "Alfil Rompeplatos — Arcade de ajedrez" },
      { property: "og:description", content: "Practica el movimiento del alfil rompiendo vajilla contra reloj." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BishopGame,
});
