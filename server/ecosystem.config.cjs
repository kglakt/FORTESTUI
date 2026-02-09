module.exports = {
    apps: [
        {
            name: "loto-server",
            script: "npx",
            args: "tsx src/index.ts",
            cwd: "./",
            interpreter: "none",
            env: {
                NODE_ENV: "production",
                PORT: "9001"
            }
        }
    ]
};
