import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => {
  // React Router keeps a NODE_ENV that is already set in the shell or on the
  // host. Any other value would bundle the development version of React.
  const nodeEnv = process.env.NODE_ENV;
  if (command === "build" && nodeEnv !== "production") {
    throw new Error(
      `NODE_ENV is "${nodeEnv}", but a build needs "production". ` +
        "Unset NODE_ENV in your shell or host settings, then build again.",
    );
  }

  return {
    plugins: [tailwindcss(), reactRouter()],
    resolve: {
      tsconfigPaths: true,
    },
    // Development only. Packages that load later with import("…"), or an open
    // page gets "504 (Outdated Optimize Dep)" for them. Not libheif-js: it has
    // to stay a separate, unmodified file (see app/tools/shared/open-photo.ts).
    // pdf-lib is on the list because Vite does not look into workers either.
    optimizeDeps: {
      include: ["client-zip", "pdf-lib", "pdfjs-dist/legacy/build/pdf.mjs"],
    },
  };
});
