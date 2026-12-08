import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  content: [
    path.join(dirname, "src/pages/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(dirname, "src/components/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(dirname, "src/app/**/*.{js,ts,jsx,tsx,mdx}"),
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
