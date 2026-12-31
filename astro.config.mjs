import { defineConfig } from "astro/config";

export default defineConfig({
  server: {
    allowedHosts: ["logic-lab.cmdcat.com"],
  },
});
