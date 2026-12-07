import { defineConfig, type Plugin } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import react from "@vitejs/plugin-react-swc";
import path from "path";


function fixedHumanticBrain(): Plugin {
  let outputFile: string;
  return {
    name: "fixed-humantic-brain",
    apply: "build",
    configResolved(config) {
      outputFile = path.resolve(config.root, config.build.outDir, "humantic-digital/index.html");
    },
    closeBundle() {
      let html = readFileSync(outputFile, "utf8");
      const changes: [string | RegExp, string][] = [
        ["with a brain stem, scroll-choreographed from top to bottom", "with a brain stem, fixed pose and gentle continuous spin"],
        [/  const KF_DESK = [^\n]+\n  const KF_MOB  = [^\n]+\n  const ease = [^\n]+\n  function targetPose\(\) \{\n[\s\S]*?\n  \}/, "  function targetPose() {\n    return isMob() ? {x:0,y:0.75,s:0.3,o:0.9} : {x:0.5,y:0.05,s:0.48,o:1};\n  }"],
        ["spin: 0.05, points:", "spin: 0.08, points:"],
        ["let curP = 0, spinPhase = 0;", "let spinPhase = 0;"],
        ["      const scrollable = document.documentElement.scrollHeight - innerHeight;\n      const pT = Math.min(1, Math.max(0, scrollable > 0 ? scrollY / scrollable : 0));\n      curP += (pT - curP) * Math.min(1, dt * 4.5);\n", ""],
        ["2.07 + spinPhase + curP * Math.PI * 1.6", "2.07 + spinPhase"],
      ];
      for (const [from, to] of changes) {
        const next = html.replace(from, to);
        if (next === html) throw new Error("Humantic brain source changed; review fixed-pose build patch.");
        html = next;
      }
      writeFileSync(outputFile, html, "utf8");
      console.log("Humantic Digital: scroll-independent 3D brain and faster idle spin applied.");
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    fixedHumanticBrain()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
