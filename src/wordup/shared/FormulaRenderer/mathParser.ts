/**
 * Pure-TS recursive-descent math parser for WordUp FormulaRenderer.
 * Parses LaTeX-subset mathematical notation into a safe AST rendered purely in React
 * (zero dangerouslySetInnerHTML, zero regex HTML-tag corruption).
 */

export type MathNode =
   | { kind: "group"; children: MathNode[] }
   | { kind: "text"; value: string }
   | { kind: "num"; value: string }
   | { kind: "var"; value: string }
   | { kind: "op"; value: string }
   | { kind: "symbol"; value: string; spaced?: boolean }
   | { kind: "punct"; value: string }
   | { kind: "frac"; num: MathNode[]; den: MathNode[] }
   | { kind: "binom"; top: MathNode[]; bottom: MathNode[] }
   | { kind: "sqrt"; index?: MathNode[]; body: MathNode[] }
   | { kind: "script"; base: MathNode; sub?: MathNode[]; sup?: MathNode[] }
   | {
        kind: "bigop";
        op: "int" | "sum" | "prod" | "lim";
        sub?: MathNode[];
        sup?: MathNode[];
     }
   | {
        kind: "matrix";
        delim: "pmatrix" | "bmatrix" | "vmatrix";
        rows: MathNode[][][];
     }
   | { kind: "overline"; body: MathNode[] }
   | { kind: "bold"; body: MathNode[] }
   | { kind: "pmod"; body: MathNode[] };

const UPRIGHT_FUNCTIONS = new Set([
   "sin",
   "cos",
   "tan",
   "sec",
   "csc",
   "cot",
   "arcsin",
   "arccos",
   "arctan",
   "sinh",
   "cosh",
   "tanh",
   "ln",
   "log",
   "exp",
   "det",
   "gcd",
   "lcm",
   "max",
   "min",
   "arg",
   "deg",
   "tr",
   "Var",
   "mod",
   "bmod",
]);

const SYMBOL_MAP: Record<string, { value: string; spaced?: boolean }> = {
   // Greek letters
   pi: { value: "π" },
   theta: { value: "θ" },
   alpha: { value: "α" },
   beta: { value: "β" },
   gamma: { value: "γ" },
   delta: { value: "δ" },
   Delta: { value: "Δ" },
   lambda: { value: "λ" },
   varphi: { value: "φ" },
   phi: { value: "φ" },
   sigma: { value: "σ" },
   Sigma: { value: "Σ" },
   omega: { value: "ω" },
   Omega: { value: "Ω" },
   mu: { value: "μ" },
   epsilon: { value: "ε" },
   // Constants & special symbols
   infty: { value: "∞" },
   partial: { value: "∂" },
   nabla: { value: "∇" },
   emptyset: { value: "∅" },
   angle: { value: "∠" },
   circ: { value: "°" },
   degree: { value: "°" },
   ldots: { value: "…" },
   dots: { value: "…" },
   cdots: { value: "⋯" },
   neg: { value: "¬" },
   land: { value: "∧", spaced: true },
   lor: { value: "∨", spaced: true },
   forall: { value: "∀" },
   exists: { value: "∃" },
   // Binary / relation operators (spaced)
   times: { value: "×", spaced: true },
   div: { value: "÷", spaced: true },
   cdot: { value: "·", spaced: true },
   pm: { value: "±", spaced: true },
   mp: { value: "∓", spaced: true },
   le: { value: "≤", spaced: true },
   leq: { value: "≤", spaced: true },
   ge: { value: "≥", spaced: true },
   geq: { value: "≥", spaced: true },
   ne: { value: "≠", spaced: true },
   neq: { value: "≠", spaced: true },
   approx: { value: "≈", spaced: true },
   equiv: { value: "≡", spaced: true },
   to: { value: "→", spaced: true },
   rightarrow: { value: "→", spaced: true },
   leftarrow: { value: "←", spaced: true },
   Rightarrow: { value: "⇒", spaced: true },
   Leftrightarrow: { value: "⇔", spaced: true },
   in: { value: "∈", spaced: true },
   notin: { value: "∉", spaced: true },
   cup: { value: "∪", spaced: true },
   cap: { value: "∩", spaced: true },
   subset: { value: "⊂", spaced: true },
   subseteq: { value: "⊆", spaced: true },
   perp: { value: "⊥", spaced: true },
   parallel: { value: "∥", spaced: true },
   mid: { value: "|", spaced: true },
};

const ENGLISH_PROSE_BETWEEN_DOLLARS_RE =
   /\b(and|or|to|for|is|was|are|of|off|the|a|an|costs|cost|saves|save|from|with|per|each|than|more|less)\b/i;

/**
 * Classifies whether the content inside `$...$` is genuine inline mathematics
 * rather than prose sitting between two currency prices (e.g. "$50 and $10").
 */
export function isInlineMath(str: string): boolean {
   const trimmed = str.trim();
   if (!trimmed) return false;
   // Explicit LaTeX command (e.g. \frac, \lim, \to, \sin, \det, \sqrt, \pi)
   // or escaped LaTeX symbol (e.g. \%, \{, \}, \|, \,) is unambiguously math
   if (/\\(?:[a-zA-Z]+|[%{}|,:;])/.test(trimmed)) {
      return true;
   }
   // Reject English prose caught between two dollar prices (e.g. "$50 and saves $10")
   if (ENGLISH_PROSE_BETWEEN_DOLLARS_RE.test(trimmed)) {
      return false;
   }
   // Reject strings starting with a plain price number followed by whitespace and a word
   if (/^\d+(?:[.,]\d+)?\s+[a-zA-Z]{2,}/.test(trimmed)) {
      return false;
   }
   // Single variable letter or Greek/math symbol like $x$, $n$, $i$, $π$
   if (/^[a-zA-Zπθ∞]$/.test(trimmed)) {
      return true;
   }
   // Signed/plain number (or percentage) inside explicit $...$ (e.g. $-5$, $0$, $12$, $30\%$, $10%$)
   if (/^[+-−]?\d+(?:\.\d+)?(?:\\?%)?$/.test(trimmed)) {
      return true;
   }
   // Contains any math operator, superscript/subscript, or grouping
   return /[\^_=+\-−×÷/*<>≤≥±≠≈≡√πθ∞∫∑|()[\]{}!]/.test(trimmed);
}

class Parser {
   private src: string;
   private pos: number = 0;

   constructor(src: string) {
      this.src = src;
   }

   private peek(): string {
      return this.src[this.pos] ?? "";
   }

   private eof(): boolean {
      return this.pos >= this.src.length;
   }

   private skipSpaces(): void {
      while (!this.eof() && /\s/.test(this.peek())) {
         this.pos++;
      }
   }

   parseNodes(stopChars: string[] = []): MathNode[] {
      const nodes: MathNode[] = [];
      while (!this.eof()) {
         this.skipSpaces();
         if (this.eof()) break;

         const ch = this.peek();
         if (stopChars.includes(ch)) break;
         // Stop before matrix row separator `\\` or `\end{...}`
         if (stopChars.includes("\\\\") && this.src.startsWith("\\\\", this.pos)) break;
         if (stopChars.includes("\\end") && this.src.startsWith("\\end{", this.pos)) break;

         const atom = this.parseAtom(nodes);
         if (!atom) break;

         // Attach optional subscript `_` and/or superscript `^` (in either order)
         let sub: MathNode[] | undefined;
         let sup: MathNode[] | undefined;

         while (!this.eof()) {
            this.skipSpaces();
            const next = this.peek();
            if (next === "_" && !sub) {
               this.pos++;
               sub = this.parseScriptArg();
            } else if (next === "^" && !sup) {
               this.pos++;
               sup = this.parseScriptArg();
            } else {
               break;
            }
         }

         if (atom.kind === "bigop") {
            if (sub) atom.sub = sub;
            if (sup) atom.sup = sup;
            nodes.push(atom);
         } else if (sub || sup) {
            nodes.push({ kind: "script", base: atom, sub, sup });
         } else {
            nodes.push(atom);
         }
      }
      return nodes;
   }

   private parseScriptArg(): MathNode[] {
      this.skipSpaces();
      if (this.eof()) return [];
      if (this.peek() === "{") {
         return this.parseBracedGroup();
      }
      if (this.peek() === "\\") {
         const cmd = this.parseCommand();
         return cmd ? [cmd] : [];
      }
      // Single token: digit, sign+digit? Only consume single character in standard LaTeX
      const ch = this.src[this.pos++];
      if (/[0-9]/.test(ch)) return [{ kind: "num", value: ch }];
      if (/[a-zA-Z]/.test(ch)) return [{ kind: "var", value: ch }];
      if (ch === "-") return [{ kind: "symbol", value: "−" }];
      return [{ kind: "punct", value: ch }];
   }

   private parseBracedGroup(): MathNode[] {
      this.skipSpaces();
      if (this.peek() !== "{") {
         const single = this.parseAtom([]);
         return single ? [single] : [];
      }
      this.pos++; // consume '{'
      const inner = this.parseNodes(["}"]);
      if (this.peek() === "}") {
         this.pos++; // consume '}'
      }
      return inner;
   }

   private parseRawBracedText(): string {
      this.skipSpaces();
      if (this.peek() !== "{") return "";
      this.pos++; // consume '{'
      let depth = 1;
      let out = "";
      while (!this.eof() && depth > 0) {
         const ch = this.src[this.pos++];
         if (ch === "{") {
            depth++;
            out += ch;
         } else if (ch === "}") {
            depth--;
            if (depth > 0) out += ch;
         } else {
            out += ch;
         }
      }
      return out;
   }

   private parseAtom(prevNodes: MathNode[]): MathNode | null {
      this.skipSpaces();
      if (this.eof()) return null;
      const ch = this.peek();

      if (ch === "{") {
         const children = this.parseBracedGroup();
         return { kind: "group", children };
      }

      if (ch === "\\") {
         return this.parseCommand();
      }

      // Numbers (including decimals like 3.14)
      if (/[0-9]/.test(ch)) {
         let num = "";
         while (!this.eof() && /[0-9]/.test(this.peek())) {
            num += this.src[this.pos++];
         }
         if (this.peek() === "." && /[0-9]/.test(this.src[this.pos + 1] ?? "")) {
            num += this.src[this.pos++];
            while (!this.eof() && /[0-9]/.test(this.peek())) {
               num += this.src[this.pos++];
            }
         }
         return { kind: "num", value: num };
      }

      // Letters (single variable vs known plain-text operator like sin/cos/ln/log/mod)
      if (/[a-zA-Z]/.test(ch)) {
         const rest = this.src.slice(this.pos);
         // Check if a known function name appears unescaped followed by non-letter (e.g. sin(x), log_2)
         const fnMatch = rest.match(/^(arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|sec|csc|cot|ln|log|det|gcd|lcm|mod|Var|tr)(?![a-zA-Z])/);
         if (fnMatch) {
            this.pos += fnMatch[1].length;
            return { kind: "op", value: fnMatch[1] };
         }
         // Differential dx / dy / dt / du right after a space or integral
         this.pos++;
         return { kind: "var", value: ch };
      }

      // Unary vs binary minus/plus
      if (ch === "-" || ch === "−") {
         this.pos++;
         const prev = prevNodes[prevNodes.length - 1];
         const isUnary =
            !prev ||
            (prev.kind === "punct" && (prev.value === "(" || prev.value === "[" || prev.value === "," || prev.value === ":")) ||
            (prev.kind === "symbol" && prev.spaced === true);
         return { kind: "symbol", value: "−", spaced: !isUnary };
      }

      if (ch === "+") {
         this.pos++;
         const prev = prevNodes[prevNodes.length - 1];
         const isUnary =
            !prev ||
            (prev.kind === "punct" && (prev.value === "(" || prev.value === "[" || prev.value === ",")) ||
            (prev.kind === "symbol" && prev.spaced === true);
         return { kind: "symbol", value: "+", spaced: !isUnary };
      }

      if (ch === "=" || ch === "<" || ch === ">") {
         this.pos++;
         return { kind: "symbol", value: ch, spaced: true };
      }

      if (ch === "*") {
         this.pos++;
         return { kind: "symbol", value: "×", spaced: true };
      }

      if (ch === "×" || ch === "÷" || ch === "±" || ch === "≤" || ch === "≥" || ch === "≠" || ch === "≈" || ch === "≡" || ch === "→") {
         this.pos++;
         return { kind: "symbol", value: ch, spaced: true };
      }

      if (ch === "√") {
         this.pos++;
         // Parse immediate radicand (braced group or number/single var)
         if (this.peek() === "{") {
            return { kind: "sqrt", body: this.parseBracedGroup() };
         }
         const nextAtom = this.parseAtom([]);
         return { kind: "sqrt", body: nextAtom ? [nextAtom] : [] };
      }

      // Any other punctuation: (), [], |, /, !, :, ,, °, π, θ, etc.
      this.pos++;
      return { kind: "punct", value: ch };
   }

   private parseCommand(): MathNode | null {
      this.pos++; // consume '\'
      if (this.eof()) return null;

      // Single-char escaped commands
      const ch = this.peek();
      if (!/[a-zA-Z]/.test(ch)) {
         this.pos++;
         if (ch === "," || ch === ";" || ch === ":") return { kind: "text", value: "\u2009" };
         if (ch === " ") return { kind: "text", value: " " };
         if (ch === "|") return { kind: "punct", value: "‖" };
         if (ch === "{" || ch === "}" || ch === "%") return { kind: "punct", value: ch };
         return { kind: "text", value: ch };
      }

      let name = "";
      while (!this.eof() && /[a-zA-Z]/.test(this.peek())) {
         name += this.src[this.pos++];
      }

      if (name === "left" || name === "right") {
         this.skipSpaces();
         if (!this.eof()) {
            const delim = this.src[this.pos++];
            if (delim === ".") return { kind: "text", value: "" };
            if (delim === "\\") {
               const next = this.src[this.pos++] ?? "";
               return { kind: "punct", value: next === "|" ? "‖" : next };
            }
            return { kind: "punct", value: delim };
         }
         return { kind: "text", value: "" };
      }

      if (name === "frac" || name === "dfrac" || name === "tfrac") {
         const num = this.parseBracedGroup();
         const den = this.parseBracedGroup();
         return { kind: "frac", num, den };
      }

      if (name === "binom" || name === "dbinom") {
         const top = this.parseBracedGroup();
         const bottom = this.parseBracedGroup();
         return { kind: "binom", top, bottom };
      }

      if (name === "sqrt") {
         this.skipSpaces();
         let index: MathNode[] | undefined;
         if (this.peek() === "[") {
            this.pos++; // consume '['
            index = this.parseNodes(["]"]);
            if (this.peek() === "]") this.pos++;
         }
         const body = this.parseBracedGroup();
         return { kind: "sqrt", index, body };
      }

      if (name === "text" || name === "mathrm" || name === "operatorname") {
         const raw = this.parseRawBracedText();
         return { kind: "text", value: raw };
      }

      if (name === "mathbf" || name === "vec") {
         const body = this.parseBracedGroup();
         return { kind: "bold", body };
      }

      if (name === "mathbb") {
         const raw = this.parseRawBracedText().trim();
         const bbMap: Record<string, string> = { R: "ℝ", Z: "ℤ", N: "ℕ", Q: "ℚ", C: "ℂ" };
         return { kind: "text", value: bbMap[raw] ?? raw };
      }

      if (name === "mathcal") {
         const raw = this.parseRawBracedText().trim();
         return { kind: "var", value: raw };
      }

      if (name === "overline" || name === "bar") {
         const body = this.parseBracedGroup();
         return { kind: "overline", body };
      }

      if (name === "pmod") {
         const body = this.parseBracedGroup();
         return { kind: "pmod", body };
      }

      if (name === "quad") return { kind: "text", value: "\u2003" };
      if (name === "qquad") return { kind: "text", value: "\u2003\u2003" };

      if (name === "int" || name === "sum" || name === "prod" || name === "lim") {
         return { kind: "bigop", op: name };
      }

      if (name === "begin") {
         const env = this.parseRawBracedText();
         if (env === "pmatrix" || env === "bmatrix" || env === "vmatrix") {
            return this.parseMatrix(env);
         }
         return { kind: "text", value: "" };
      }

      if (UPRIGHT_FUNCTIONS.has(name)) {
         return { kind: "op", value: name === "bmod" ? "mod" : name };
      }

      const sym = SYMBOL_MAP[name];
      if (sym) {
         return { kind: "symbol", value: sym.value, spaced: sym.spaced };
      }

      // Unknown command fallback: render name upright
      return { kind: "text", value: name };
   }

   private parseMatrix(delim: "pmatrix" | "bmatrix" | "vmatrix"): MathNode {
      const rows: MathNode[][][] = [];
      let currentRow: MathNode[][] = [];

      while (!this.eof()) {
         const cell = this.parseNodes(["&", "\\\\", "\\end"]);
         currentRow.push(cell);

         if (this.peek() === "&") {
            this.pos++;
            continue;
         }
         if (this.src.startsWith("\\\\", this.pos)) {
            this.pos += 2;
            rows.push(currentRow);
            currentRow = [];
            continue;
         }
         if (this.src.startsWith("\\end{", this.pos)) {
            this.pos += 4; // consume '\end'
            this.parseRawBracedText(); // consume '{env}'
            break;
         }
         break;
      }

      if (currentRow.length > 0 && !(currentRow.length === 1 && currentRow[0].length === 0)) {
         rows.push(currentRow);
      }

      return { kind: "matrix", delim, rows };
   }
}

export function parseMathFormula(formula: string): MathNode[] {
   if (!formula) return [];
   const parser = new Parser(formula.trim());
   return parser.parseNodes();
}
