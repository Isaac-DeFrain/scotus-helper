/** @type {import('jest').Config} */
const jestConfig = {
  testEnvironment: "node",
  modulePathIgnorePatterns: ["<rootDir>/.next/"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  transformIgnorePatterns: [
    "/node_modules/(?!css-what/|parse5/|entities/)",
  ],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: {
          module: "commonjs",
          moduleResolution: "node",
          rootDir: ".",
          ignoreDeprecations: "6.0",
        },
      },
    ],
    "/node_modules/(css-what|parse5)/.+\\.js$": [
      "ts-jest",
      {
        tsconfig: {
          allowJs: true,
          module: "commonjs",
          moduleResolution: "node",
        },
      },
    ],
  },
};

export default jestConfig;
