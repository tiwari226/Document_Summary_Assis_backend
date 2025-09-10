import express from "express";
import cors from "cors";
import uploadRouter from "./routes/upload.js";
import data from "./conf/conf.js"

const app = express();
app.use(cors());
app.use(express.json());

app.use(cors({
  origin: data.front_url,
}));

app.use("/api", uploadRouter);

const PORT = data.port;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
