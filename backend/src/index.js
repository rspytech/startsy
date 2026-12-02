// Starting point of the back end (this is the file the server runs).
// It connects to MongoDB using the MONGODB_URI and DB_NAME settings, and only once the
// database is connected does it start listening for requests on PORT (default 5000).

import mongoose from "mongoose";
import server from "./app.js"; // Import the server from app.js
import dotenv from "dotenv";
dotenv.config();

// Safety net: a forgotten error in one request is logged instead of stopping the server for everyone.
process.on("unhandledRejection", (error) => {
    console.error("Unhandled error (server kept running):", error?.message || error);
});

const startServer = async () => {
    const PORT = process.env.PORT || 5000; // Use PORT from environment or fallback to 5000
    server.listen(PORT, "0.0.0.0", () => {
        console.log(`Server started on port ${PORT}`);
    });
};

// Connect to MongoDB and start the server
mongoose
    // Small pool (Atlas free tier limits connections) and timeouts so a slow database fails fast.
    .connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`, {
        maxPoolSize: 15,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
    })
    .then(() => {
        console.log("Database connection successful");
        startServer();
    })
    .catch((error) => {
        console.error("Database connection failed:", error);
    });

// Render sends SIGTERM before replacing the server: finish open requests, then close the database.
process.on("SIGTERM", () => {
    server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 10000).unref();
});
