module.exports = {
    apps: [
        {
            name: "loto-server",
            script: "node_modules/.bin/tsx",
            args: "src/index.ts",
            cwd: "./",
            env: {
                NODE_ENV: "production",
                PORT: "9001"
            }
        }
    ]
};
