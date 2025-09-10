import dotenv from "dotenv";
dotenv.config();

 const data = {
    front_url: process.env.FRONTURL,
    port: process.env.PORT,
};

export default data;