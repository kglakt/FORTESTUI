const path = require("path");

// __dirname = thư mục chứa file này = server/
const SERVER_DIR = __dirname;

module.exports = {
    apps: [
        {
            name: "loto-server",
            script: path.join(SERVER_DIR, "dist", "index.js"),
            cwd: SERVER_DIR,
            instances: 1,
            autorestart: true,
            max_restarts: 10,
            restart_delay: 3000,
            watch: false,
            env: {
                NODE_ENV: "production",
                PORT: "9001",
                // dotenv sẽ tự load .env từ CWD (= SERVER_DIR)
            }
        }
    ]
};
