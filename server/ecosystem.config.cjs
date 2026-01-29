module.exports = {
    apps: [
        {
            name: "loto-server",
            script: "dist/index.js",
            env: {
                NODE_ENV: "production",
                PORT: 9001
            }
        }
    ]
};
