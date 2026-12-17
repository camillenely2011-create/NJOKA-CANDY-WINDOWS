const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("njokaDesktop", {
    platform: process.platform,
    isWindows: process.platform === "win32",
    version: process.env.npm_package_version || "1.0.0"
});
