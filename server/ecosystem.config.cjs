module.exports = {
    apps: [
        {
            name: "loto-kido-server",
            script: "dist/index.js",
            cwd: "./server",
            env: {
                NODE_ENV: "production"
            }
        }
    ]
};
