export function toWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-./]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

export function toPascalCase(input: string): string {
  return toWords(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

export function toCamelCase(input: string): string {
  const pascal = toPascalCase(input);
  return pascal ? pascal.charAt(0).toLowerCase() + pascal.slice(1) : "";
}

export function toSnakeCase(input: string): string {
  return toWords(input).join("_");
}

export function toKebabCase(input: string): string {
  return toWords(input).join("-");
}

export function toTitleCase(input: string): string {
  return toWords(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const IRREGULAR_PLURALS: Record<string, string> = {
  person: "people",
  child: "children",
  man: "men",
  woman: "women",
  category: "categories",
  status: "statuses",
  index: "indices",
  analysis: "analyses",
};

export function pluralize(word: string): string {
  const lower = word.toLowerCase();
  if (IRREGULAR_PLURALS[lower]) {
    return matchCase(word, IRREGULAR_PLURALS[lower]);
  }
  if (lower.endsWith("y") && !/[aeiou]y$/.test(lower)) {
    return word.slice(0, -1) + "ies";
  }
  if (/(s|x|z|ch|sh)$/.test(lower)) {
    return word + "es";
  }
  if (lower.endsWith("s")) {
    return word;
  }
  return word + "s";
}

export function singularize(word: string): string {
  const lower = word.toLowerCase();
  for (const [sing, plur] of Object.entries(IRREGULAR_PLURALS)) {
    if (lower === plur) return matchCase(word, sing);
  }
  if (lower.endsWith("ies") && word.length > 3) {
    return word.slice(0, -3) + "y";
  }
  if (/(ses|xes|zes|ches|shes)$/.test(lower)) {
    return word.slice(0, -2);
  }
  if (lower.endsWith("s") && !lower.endsWith("ss")) {
    return word.slice(0, -1);
  }
  return word;
}

function matchCase(source: string, replacement: string): string {
  if (source.charAt(0) === source.charAt(0).toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

export function isValidIdentifier(name: string): boolean {
  return /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(name);
}

export function isValidProjectName(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(name);
}
