import { env } from "node:process";
import app from "./app.js";


app.listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});