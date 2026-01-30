module.exports = {
    apps: [
        {
            name: "loto-server",
            script: "dist/index.js",
            cwd: "./", 
            env: {
                NODE_ENV: "production",
                PORT: "9001"
            }
        }
    ]
};
