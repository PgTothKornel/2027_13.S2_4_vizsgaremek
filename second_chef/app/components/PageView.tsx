"use client";

import type { ReactNode } from "react";
import type { Route } from "@/app/lib/demo-data";
import { useChef } from "./SecondChefProvider";

// The header carries every link, so app views run full width: an opener band, then the working area.
export default function PageView({
  name,
  children,
}: {
  name: Route;
  children: ReactNode;
}) {
  const { route } = useChef();
  const app = name !== "home";
  return (
    <section
      className={["page-view hidden animate-[pageIn_.6s_var(--ease-chef)] [&.active]:block", app ? "app-page" : "", route === name ? "active" : ""].join(" ")}
      data-route={name}
      hidden={route !== name}
      aria-label={name === "home" ? "Kezdőlap" : undefined}
    >
      {children}
    </section>
  );
}
