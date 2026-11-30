let output;
if (process.env.VANIPILOT_STATIC === "1") output = "export";
if (process.env.VANIPILOT_STANDALONE === "1") output = "standalone";
const spaceExport = output === "export" && process.env.VANIPILOT_SPACE_EXPORT === "1";

const nextConfig = {
  output,
  ...(spaceExport && { distDir: "hf-space" }),
  env: { NEXT_PUBLIC_VANIPILOT_SPACE_EXPORT: spaceExport ? "1" : "0" },
  pageExtensions: output === "export" ? ["jsx"] : ["jsx", "model.js"],
  devIndicators: false,
  agentRules: false,
};

export default nextConfig;
