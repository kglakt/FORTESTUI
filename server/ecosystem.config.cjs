module.exports = {
    apps: [
        {
            name: "loto-server",
            script: "dist/index.js",
            // cwd: "./server", // Optional: if you run pm2 from the server/ folder, this isn't strictly needed
            env: {
                NODE_ENV: "production",
                PORT: "9001"
            }
        }
    ]
};
