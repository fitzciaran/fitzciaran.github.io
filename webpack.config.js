const path = require("path");

module.exports = (_env, { mode } = {}) => ({
  mode: mode ?? "development",
  entry: "./main.js",
  output: {
    filename: "bundle.js",
    path: path.resolve(__dirname, "dist"),
  },
  resolve: {
    alias: {
      peerjs: mode === "production" ? "peerjs/dist/peerjs.min.js" : "peerjs/dist/peerjs.js",
    },
  },
  devtool: "source-map",
});
