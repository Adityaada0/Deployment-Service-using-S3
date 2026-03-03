import { exec } from "child_process";
import path from "path";

export function buildProject(id: string, broadcast: (message: string) => void) {
  return new Promise((resolve, reject) => {
    const projectPath = path.join(__dirname, `output/${id}`);
    const child = exec(`cd ${projectPath} && npm install && npm run build`);

    child.stdout?.on("data", (data) => {
      const logMessage = `stdout: ${data}`;
      console.log(logMessage);
      broadcast(logMessage); // Broadcast stdout logs
    });

    child.stderr?.on("data", (data) => {
      const logMessage = `stderr: ${data}`;
      console.log(logMessage);
      broadcast(logMessage); // Broadcast stderr logs
    });

    child.on("close", (code) => {
      const finalMessage = `Build process exited with code ${code}`;
      console.log(finalMessage);
      broadcast(finalMessage); // Broadcast the final message
      resolve("");
    });

    child.on("error", (err) => {
      const errorMessage = `Error during build: ${err.message}`;
      console.error(errorMessage);
      broadcast(errorMessage); // Broadcast the error message
      reject(err);
    });
  });
}

