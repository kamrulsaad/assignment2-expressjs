import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";

const main = async () => {
    initDB();
    app.listen(config.port, () => {
        console.log(`Server is running on port: ${config.port}`);
    });
};

main();