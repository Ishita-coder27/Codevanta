/** Empty function in every language, made from a problem's signature. */
const PY = { int: "int", long: "int", double: "float", bool: "bool", string: "str", char: "str" };
const CPP = { int: "int", long: "long long", double: "double", bool: "bool", string: "string", char: "char" };
const C = { int: "int", long: "long long", double: "double", bool: "bool", string: "char*", char: "char" };
const JAVA = { int: "int", long: "long", double: "double", bool: "boolean", string: "String", char: "char" };

const split = (type) => ({ base: type.replaceAll("[]", ""), dims: (type.match(/\[\]/g) || []).length });
const isNode = (base) => base === "ListNode" || base === "TreeNode";

const python = (type) => {
  const { base, dims } = split(type);
  if (type === "void") return "None";
  return "List[".repeat(dims) + (isNode(base) ? `Optional[${base}]` : PY[base]) + "]".repeat(dims);
};
const cpp = (type) => {
  const { base, dims } = split(type);
  if (type === "void") return "void";
  return "vector<".repeat(dims) + (isNode(base) ? `${base}*` : CPP[base]) + ">".repeat(dims);
};
const java = (type) => {
  const { base, dims } = split(type);
  return type === "void" ? "void" : (isNode(base) ? base : JAVA[base]) + "[]".repeat(dims);
};
const c = (type) => {
  const { base, dims } = split(type);
  return type === "void" ? "void" : (isNode(base) ? `struct ${base}*` : C[base]) + "*".repeat(dims);
};

export function makeStarterCode({ functionName, returnType, parameters }) {
  const list = (format) => parameters.map(format).join(", ");
  const cParameters = parameters.flatMap(({ name, type }) => {
    const { dims } = split(type);
    return [`${c(type)} ${name}`, ...(dims ? [`int ${name}Size`] : []), ...(dims === 2 ? [`int* ${name}ColSize`] : [])];
  });
  const returned = split(returnType).dims;
  if (returned) cParameters.push("int* returnSize");
  if (returned === 2) cParameters.push("int** returnColumnSizes");

  return {
    javascript: `var ${functionName} = function(${list((p) => p.name)}) {\n    \n};`,
    python: `class Solution:\n    def ${functionName}(self, ${list((p) => `${p.name}: ${python(p.type)}`)}) -> ${python(returnType)}:\n        pass`,
    cpp: `class Solution {\npublic:\n    ${cpp(returnType)} ${functionName}(${list((p) => `${cpp(p.type)}${split(p.type).dims ? "&" : ""} ${p.name}`)}) {\n        \n    }\n};`,
    java: `class Solution {\n    public ${java(returnType)} ${functionName}(${list((p) => `${java(p.type)} ${p.name}`)}) {\n        \n    }\n}`,
    c: `${c(returnType)} ${functionName}(${cParameters.join(", ")}) {\n    \n}`,
  };
}
