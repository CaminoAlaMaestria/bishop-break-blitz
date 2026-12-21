import { createFileRoute, redirect } from "@tanstack/react-router";

const PRIVACY_URL = "https://shadow-codes-estudio.vercel.app/privacidad/alfil-rompeplatos";

export const Route = createFileRoute("/privacidad")({
  beforeLoad: () => {
    throw redirect({ href: PRIVACY_URL });
  },
});
