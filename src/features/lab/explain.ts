const patterns: [RegExp, string][] = [
  [/^(\/\/|#\s)/, "Adds a note for the reader."],
  [/^#include\b|^(import|using|from)\b/, "Brings library code into this file."],
  [
    /^(for|while)\b/,
    "Repeats the following instructions while the loop condition allows it.",
  ],
  [
    /^(if|else if|elif)\b/,
    "Runs the next instructions only when the condition is true.",
  ],
  [/^(return)\b/, "Ends this function and hands a result back to its caller."],
  [
    /(?:print\s*\(|Console\.Write(?:Line)?\s*\(|std::cout\b|console\.log\s*\()/,
    "Writes a message or value to the console.",
  ],
  [
    /^[\w.[\]]+\s*[+\-*/]=/,
    "Changes an existing value using its current value.",
  ],
  [/=(?!=)/, "Sets a value that later instructions can read."],
  [
    /^[\w.]+\s*\(/,
    "Calls an existing function using the values in parentheses.",
  ],
];

export function explainLines(source: string) {
  return source
    .split(/\r?\n/)
    .slice(0, 150)
    .flatMap((raw, index) => {
      const line = raw.trim();
      if (!line || /^[{}]+$/.test(line)) return [];
      return [
        {
          line: index + 1,
          text:
            patterns.find(([pattern]) => pattern.test(line))?.[1] ??
            "This line is outside the offline explanation rules.",
        },
      ];
    });
}
