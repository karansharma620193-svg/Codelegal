type Def = {
  label: string; monaco: string; file: string; judge0: number; piston: string;
  localCompile?: string[]; localRun: string[]; template: string;
};
// judge0 ids are the Judge0 CE defaults; check GET /languages on your instance.
export const LANGUAGES = {
  cpp: {
    label: "C++", monaco: "cpp", file: "main.cpp", judge0: 54, piston: "c++",
    localCompile: ["g++", "-O2", "-std=c++17", "main.cpp", "-o", "main"], localRun: ["./main"],
    template: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // read from stdin, print to stdout\n    return 0;\n}\n",
  },
  java: {
    label: "Java", monaco: "java", file: "Main.java", judge0: 62, piston: "java",
    localCompile: ["javac", "Main.java"], localRun: ["java", "-Xmx256m", "Main"],
    template: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n    }\n}\n",
  },
  python: {
    label: "Python", monaco: "python", file: "main.py", judge0: 71, piston: "python",
    localRun: ["python3", "main.py"], template: "import sys\n\ndata = sys.stdin.read().split()\n",
  },
  javascript: {
    label: "JavaScript", monaco: "javascript", file: "main.js", judge0: 63, piston: "javascript",
    localRun: ["node", "main.js"], template: "const data = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/);\n",
  },
} satisfies Record<string, Def> as Record<"cpp" | "java" | "python" | "javascript", Def>;
export type Lang = keyof typeof LANGUAGES;
export const LANG_IDS = Object.keys(LANGUAGES) as Lang[];
