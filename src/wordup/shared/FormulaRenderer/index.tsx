import React from "react";
import { isInlineMath, parseMathFormula, type MathNode } from "./mathParser";

const CHEMISTRY_CATEGORIES = new Set(["chemistry", "element_arena", "periodic-table", "periodic_table"]);

function isChemistryCategory(category?: string): boolean {
   if (!category) return false;
   const cat = category.toLowerCase().trim();
   return CHEMISTRY_CATEGORIES.has(cat) || cat.includes("chem");
}

function renderMathNodes(nodes: MathNode[], keyPrefix: string): React.ReactNode {
   return nodes.map((node, idx) => {
      const key = `${keyPrefix}-${idx}`;
      switch (node.kind) {
         case "group":
            return <React.Fragment key={key}>{renderMathNodes(node.children, key)}</React.Fragment>;

         case "text":
            return (
               <span key={key} className="font-sans not-italic">
                  {node.value}
               </span>
            );

         case "num":
            return (
               <span key={key} className="not-italic tabular-nums">
                  {node.value}
               </span>
            );

         case "var":
            return (
               <span
                  key={key}
                  className="font-serif italic font-semibold"
                  style={{ fontFamily: "Georgia, Cambria, 'Times New Roman', Times, serif" }}
               >
                  {node.value}
               </span>
            );

         case "op":
            return (
               <span key={key} className="font-sans not-italic font-semibold mx-[0.08em]">
                  {node.value}
               </span>
            );

         case "symbol":
            return (
               <span key={key} className={node.spaced ? "mx-[0.18em] not-italic" : "not-italic"}>
                  {node.value}
               </span>
            );

         case "punct":
            return (
               <span key={key} className="not-italic">
                  {node.value}
               </span>
            );

         case "frac":
            return (
               <span
                  key={key}
                  data-math-node="frac"
                  className="inline-flex flex-col align-middle text-center mx-1 leading-none"
               >
                  <span className="border-b border-current/50 pb-[2px] px-1 text-[0.84em]">
                     {renderMathNodes(node.num, `${key}-n`)}
                  </span>
                  <span className="pt-[2px] px-1 text-[0.84em]">
                     {renderMathNodes(node.den, `${key}-d`)}
                  </span>
               </span>
            );

         case "binom":
            return (
               <span
                  key={key}
                  data-math-node="binom"
                  className="inline-flex items-center align-middle mx-0.5 leading-none"
               >
                  <span className="text-[1.45em] font-light leading-none select-none">(</span>
                  <span className="inline-flex flex-col text-center px-0.5 text-[0.78em] leading-tight">
                     <span>{renderMathNodes(node.top, `${key}-t`)}</span>
                     <span>{renderMathNodes(node.bottom, `${key}-b`)}</span>
                  </span>
                  <span className="text-[1.45em] font-light leading-none select-none">)</span>
               </span>
            );

         case "sqrt":
            return (
               <span
                  key={key}
                  data-math-node="sqrt"
                  className="inline-flex items-baseline align-baseline mx-0.5"
               >
                  {node.index && node.index.length > 0 && (
                     <sup className="text-[0.65em] mr-[1px] -translate-y-[0.2em]">
                        {renderMathNodes(node.index, `${key}-idx`)}
                     </sup>
                  )}
                  <span className="font-serif not-italic leading-none select-none">√</span>
                  <span className="border-t border-current/75 pt-[1px] px-0.5 leading-tight">
                     {renderMathNodes(node.body, `${key}-body`)}
                  </span>
               </span>
            );

         case "script":
            return (
               <span key={key} className="inline-flex items-baseline">
                  {renderMathNodes([node.base], `${key}-base`)}
                  {node.sub && node.sub.length > 0 && (
                     <sub className="text-[0.72em] leading-none ml-[1px]">
                        {renderMathNodes(node.sub, `${key}-sub`)}
                     </sub>
                  )}
                  {node.sup && node.sup.length > 0 && (
                     <sup className="text-[0.72em] leading-none ml-[1px]">
                        {renderMathNodes(node.sup, `${key}-sup`)}
                     </sup>
                  )}
               </span>
            );

         case "bigop": {
            const glyph =
               node.op === "int"
                  ? "∫"
                  : node.op === "sum"
                    ? "∑"
                    : node.op === "prod"
                      ? "∏"
                      : "lim";
            if (node.op === "lim") {
               return (
                  <span
                     key={key}
                     data-math-node="lim"
                     className="inline-flex flex-col items-center align-middle mx-1 leading-none"
                  >
                     <span className="font-sans not-italic font-semibold text-[0.95em]">lim</span>
                     {node.sub && node.sub.length > 0 && (
                        <span className="text-[0.66em] mt-[2px]">
                           {renderMathNodes(node.sub, `${key}-sub`)}
                        </span>
                     )}
                  </span>
               );
            }
            return (
               <span
                  key={key}
                  data-math-node={node.op}
                  className="inline-flex items-center align-middle mx-0.5 leading-none"
               >
                  <span className="text-[1.25em] not-italic font-serif leading-none">{glyph}</span>
                  {(node.sub || node.sup) && (
                     <span className="inline-flex flex-col justify-between text-[0.66em] leading-none ml-[1px]">
                        <span>{node.sup ? renderMathNodes(node.sup, `${key}-sup`) : "\u00A0"}</span>
                        <span className="mt-[2px]">
                           {node.sub ? renderMathNodes(node.sub, `${key}-sub`) : "\u00A0"}
                        </span>
                     </span>
                  )}
               </span>
            );
         }

         case "matrix": {
            const colCount = Math.max(1, ...node.rows.map((r) => r.length));
            const leftBracketClass =
               node.delim === "pmatrix"
                  ? "border-l-2 border-t-2 border-b-2 rounded-l-lg w-1.5"
                  : node.delim === "bmatrix"
                    ? "border-l-2 border-t-2 border-b-2 w-1.5"
                    : "border-l-2 w-0.5";
            const rightBracketClass =
               node.delim === "pmatrix"
                  ? "border-r-2 border-t-2 border-b-2 rounded-r-lg w-1.5"
                  : node.delim === "bmatrix"
                    ? "border-r-2 border-t-2 border-b-2 w-1.5"
                    : "border-r-2 w-0.5";
            return (
               <span
                  key={key}
                  data-math-node="matrix"
                  className="inline-flex items-stretch align-middle mx-1.5 my-0.5"
               >
                  <span className={`${leftBracketClass} border-current/75 shrink-0`} />
                  <span
                     className="inline-grid gap-x-2.5 gap-y-0.5 px-1.5 py-0.5 text-center text-[0.86em] leading-tight"
                     style={{ gridTemplateColumns: `repeat(${colCount}, minmax(1ch, auto))` }}
                  >
                     {node.rows.flatMap((row, rIdx) =>
                        row.map((cell, cIdx) => (
                           <span key={`${key}-r${rIdx}-c${cIdx}`} className="tabular-nums">
                              {renderMathNodes(cell, `${key}-r${rIdx}-c${cIdx}`)}
                           </span>
                        )),
                     )}
                  </span>
                  <span className={`${rightBracketClass} border-current/75 shrink-0`} />
               </span>
            );
         }

         case "overline":
            return (
               <span key={key} className="border-t border-current/80 pt-[1px] inline-block leading-tight">
                  {renderMathNodes(node.body, `${key}-ov`)}
               </span>
            );

         case "bold":
            return (
               <span key={key} className="font-sans not-italic font-extrabold">
                  {renderMathNodes(node.body, `${key}-bf`)}
               </span>
            );

         case "pmod":
            return (
               <span key={key} className="ml-1.5 not-italic">
                  (mod {renderMathNodes(node.body, `${key}-pm`)})
               </span>
            );

         default:
            return null;
      }
   });
}

/**
 * Pure-React chemical/scientific inline formatter for un-delimited strings
 * (e.g., H2O -> H₂O, Ca2+ -> Ca²⁺, SO4^2- -> SO₄²⁻, NH4+ -> NH₄⁺, Fe(NO3)3 -> Fe(NO₃)₃)
 * in Chemistry & Physics categories.
 */
function renderChemicalText(part: string, keyPrefix: string): React.ReactNode {
   const tokenRe =
      /(\)\d+)|([A-Z][a-z]?)(\d+)?(?:\^(\d*[+\-\u2212]))?([+\-\u2212])?(?=\s|$|[^a-zA-Z0-9]|(?=[A-Z]))|(_\{[^}]+\})|(\^\{[^}]+\})/g;
   const out: React.ReactNode[] = [];
   let lastIdx = 0;
   let m: RegExpExecArray | null;
   let tIdx = 0;

   while ((m = tokenRe.exec(part)) !== null) {
      if (m[0].length === 0) {
         tokenRe.lastIndex++;
         continue;
      }
      const [full, parenSub, elem, digits, caretCharge, inlineCharge, braceSub, braceSup] = m;
      // Only format if there is actually a subscript/superscript/charge to render
      if (!parenSub && !digits && !caretCharge && !inlineCharge && !braceSub && !braceSup) continue;

      // Avoid mangling plain hyphenated English words like "A-level" or "X-ray"
      if (elem && !digits && !caretCharge && inlineCharge === "-") {
         const nextChar = part[m.index + full.length] || "";
         if (/[a-zA-Z]/.test(nextChar)) continue;
      }

      if (m.index > lastIdx) {
         out.push(
            <React.Fragment key={`${keyPrefix}-t-${tIdx++}`}>
               {part.slice(lastIdx, m.index)}
            </React.Fragment>,
         );
      }

      if (parenSub) {
         out.push(
            <React.Fragment key={`${keyPrefix}-ps-${tIdx++}`}>
               )
               <sub className="text-[0.72em]">{parenSub.slice(1)}</sub>
            </React.Fragment>,
         );
      } else if (braceSub) {
         out.push(
            <sub key={`${keyPrefix}-bs-${tIdx++}`} className="text-[0.75em]">
               {braceSub.slice(2, -1)}
            </sub>,
         );
      } else if (braceSup) {
         out.push(
            <sup key={`${keyPrefix}-bp-${tIdx++}`} className="text-[0.75em]">
               {braceSup.slice(2, -1)}
            </sup>,
         );
      } else if (elem) {
         if (caretCharge) {
            const normCharge = caretCharge.replace(/-/g, "−");
            out.push(
               <React.Fragment key={`${keyPrefix}-cc-${tIdx++}`}>
                  {elem}
                  {digits && <sub className="text-[0.72em]">{digits}</sub>}
                  <sup className="text-[0.72em]">{normCharge}</sup>
               </React.Fragment>,
            );
         } else if (inlineCharge) {
            const sign = inlineCharge === "-" || inlineCharge === "\u2212" ? "−" : inlineCharge;
            // Distinguish `NH4+` (subscript 4 + superscript +) from `Ca2+` (superscript 2+):
            // If preceded directly by another element (polyatomic like NH4+, H3O+), digits belong to subscript.
            const prevChar = m.index > 0 ? part[m.index - 1] : "";
            const isPolyatomicTail = /[A-Za-z)]/.test(prevChar) && Boolean(digits);
            if (isPolyatomicTail) {
               out.push(
                  <React.Fragment key={`${keyPrefix}-pc-${tIdx++}`}>
                     {elem}
                     <sub className="text-[0.72em]">{digits}</sub>
                     <sup className="text-[0.72em]">{sign}</sup>
                  </React.Fragment>,
               );
            } else {
               out.push(
                  <React.Fragment key={`${keyPrefix}-c-${tIdx++}`}>
                     {elem}
                     <sup className="text-[0.72em]">
                        {digits || ""}
                        {sign}
                     </sup>
                  </React.Fragment>,
               );
            }
         } else {
            out.push(
               <React.Fragment key={`${keyPrefix}-e-${tIdx++}`}>
                  {elem}
                  <sub className="text-[0.72em]">{digits}</sub>
               </React.Fragment>,
            );
         }
      }
      lastIdx = m.index + full.length;
   }

   if (out.length === 0) return part;
   if (lastIdx < part.length) {
      out.push(<React.Fragment key={`${keyPrefix}-end`}>{part.slice(lastIdx)}</React.Fragment>);
   }
   return out;
}

interface FormulaRendererProps {
   text: string;
   category?: string;
   isScientific?: boolean;
   className?: string;
}

const FormulaRenderer: React.FC<FormulaRendererProps> = ({
   text,
   category,
   isScientific,
   className = "",
}) => {
   if (!text) return null;

   const shouldFormatChem =
      isChemistryCategory(category) ||
      (isScientific === true && !String(category || "").toLowerCase().includes("math"));

   // Split text by $$...$$ (block math) and $...$ (inline math)
   const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);

   return (
      <span className={`inline ${className}`}>
         {parts.map((part, index) => {
            if (!part) return null;

            const isBlock = part.startsWith("$$") && part.endsWith("$$") && part.length > 4;
            const rawInline =
               !isBlock && part.startsWith("$") && part.endsWith("$") && part.length > 2;
            const isInline = rawInline && isInlineMath(part.slice(1, -1));

            if (isBlock || isInline) {
               const formula = isBlock ? part.slice(2, -2).trim() : part.slice(1, -1).trim();
               const nodes = parseMathFormula(formula);

               if (isBlock) {
                  return (
                     <span
                        key={index}
                        data-testid="formula-block"
                        className="block my-1.5 py-1 text-center select-none tracking-wide"
                     >
                        {renderMathNodes(nodes, `blk-${index}`)}
                     </span>
                  );
               }

               return (
                  <span
                     key={index}
                     data-testid="formula-inline"
                     className="inline-flex items-baseline flex-wrap justify-center px-0.5 select-none"
                  >
                     {renderMathNodes(nodes, `inl-${index}`)}
                  </span>
               );
            }

            if (shouldFormatChem) {
               const hasChemFormula =
                  /([A-Z][a-z]?[0-9]+)|([A-Z][a-z]?[+\-\u2212])|(_\{[^}]+\})|(\^\{[^}]+\})/.test(
                     part,
                  );
               if (hasChemFormula) {
                  return (
                     <span key={index} className="whitespace-pre-line">
                        {renderChemicalText(part, `chem-${index}`)}
                     </span>
                  );
               }
            }

            return (
               <span key={index} className="whitespace-pre-line">
                  {part}
               </span>
            );
         })}
      </span>
   );
};

export default FormulaRenderer;
