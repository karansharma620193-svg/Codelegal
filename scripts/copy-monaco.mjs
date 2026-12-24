// Serve the code editor from our own domain instead of a third-party CDN.
import { cpSync, existsSync } from "node:fs";
if (existsSync("node_modules/monaco-editor/min/vs"))
  cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", { recursive: true });
