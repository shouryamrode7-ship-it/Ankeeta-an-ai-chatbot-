// Small, dependency-free syntax highlighter for the code blocks in replies.
// It works on the rendered DOM text, so the Copy button (which reads textContent) still copies the plain code.
const KW = {
  js: "break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return super switch this throw try typeof var void while with yield async await static get set interface type enum implements public private protected readonly as null undefined true false NaN",
  py: "and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False self print",
  sh: "if then else elif fi for while do done case esac function in echo cd ls cat grep export source sudo npm npx git pip node python",
  css: "important inherit initial none auto solid",
  sql: "select from where insert into values update set delete create table alter drop join left right inner outer on group by order having limit as and or not null primary key distinct count",
  java: "abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch this throw throws try void volatile while true false null",
  c: "auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while include define true false NULL",
};
const FAMILY = { js: "js", javascript: "js", jsx: "js", ts: "js", typescript: "js", tsx: "js", json: "js", node: "js",
  py: "py", python: "py", sh: "sh", bash: "sh", shell: "sh", zsh: "sh", css: "css", scss: "css", html: "html", xml: "html", svg: "html",
  sql: "sql", java: "java", kotlin: "java", c: "c", cpp: "c", "c++": "c", cs: "java", csharp: "java", go: "c", rust: "c" };

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function rules(fam) {
  const words = (KW[fam] || "").split(/\s+/).filter(Boolean);
  const comment = fam === "py" || fam === "sh" ? "#[^\\n]*" : fam === "sql" ? "--[^\\n]*" : fam === "html" ? "<!--[\\s\\S]*?-->" : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";
  const parts = [
    ["c", comment],
    ["s", "\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`"],
    ["n", "\\b0x[\\da-fA-F]+\\b|\\b\\d+(?:\\.\\d+)?\\b"],
  ];
  if (fam === "html") parts.push(["k", "<\\/?[a-zA-Z][\\w-]*|\\/?>"]);
  if (words.length) parts.push(["k", "\\b(?:" + words.join("|") + ")\\b"]);
  parts.push(["f", "\\b[A-Za-z_$][\\w$]*(?=\\()"]);
  return new RegExp(parts.map(([, p]) => "(" + p + ")").join("|"), fam === "sql" ? "gi" : "g");
}

export function highlight(code, lang) {
  const fam = FAMILY[String(lang || "").toLowerCase()] || "generic";
  const kinds = ["c", "s", "n"].concat(fam === "html" ? ["k"] : []).concat(KW[fam] ? ["k"] : []).concat(["f"]);
  const re = rules(fam === "generic" ? "js" : fam);
  let out = "", last = 0, m;
  while ((m = re.exec(code))) {
    if (m[0] === "") { re.lastIndex++; continue; }
    const idx = m.slice(1).findIndex((g) => g !== undefined);
    out += esc(code.slice(last, m.index)) + `<span class="tok-${kinds[idx]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

export function highlightIn(root) {
  root.querySelectorAll(".code").forEach((block) => {
    const codeEl = block.querySelector("code");
    if (!codeEl || codeEl.dataset.hl || codeEl.textContent.length > 20000) return;
    codeEl.dataset.hl = "1";
    codeEl.innerHTML = highlight(codeEl.textContent, block.querySelector(".code-lang")?.textContent);
  });
}
