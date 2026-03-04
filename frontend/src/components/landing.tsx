import {
  CardTitle,
  CardDescription,
  CardHeader,
  CardContent,
  Card,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { VPCSection } from "@/components/vpcSection";
import { Navbar } from "./navbar";
import { Policy } from "@/components/Policy";

const BACKEND_UPLOAD_URL = import.meta.env.VITE_BACKEND_UPLOAD_URL || "http://localhost:3000";
const BACKEND_SOCKET_URL = import.meta.env.VITE_BACKEND_SOCKET_URL || "ws://localhost:4000";
const DEPLOYED_BASE_URL =
  import.meta.env.VITE_DEPLOYED_BASE_URL || "http://cbrds.s3.ap-south-1.amazonaws.com";

export function Landing() {
  const [repoUrl, setRepoUrl] = useState("");
  const [uploadId, setUploadId] = useState("");
  const [buttonState, setButtonState] = useState("Upload");
  const [deployed, setDeployed] = useState(false);
  const [uploadLogs, setUploadLogs] = useState<string[]>([]);
  const [deployLogs, setDeployLogs] = useState<string[]>([]);
  const [isLogVisible, setIsLogVisible] = useState(true);
  const [showDeployedURL, setShowDeployedURL] = useState(false); // Delay for Deployed URL
  const logRef = useRef<HTMLDivElement>(null);

  // Security Group States
  const [inboundRules, setInboundRules] = useState<string[]>([]);
  const [vpcOption, setVpcOption] = useState("default");
  const [vpcId, setVpcId] = useState("");

  // Permission State
  const [permissionOption, setPermissionOption] = useState("default");
  const [customPolicy, setCustomPolicy] = useState("");

  // ACL State
  const [aclOption, setAclOption] = useState("default");
  const defaultAclContent = `
[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "HEAD"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": []
    }
]
`;

  // WebSocket Logic for Real-Time Deploy Logs
  useEffect(() => {
    const socket = new WebSocket(BACKEND_SOCKET_URL);

    socket.onopen = () => console.log("WebSocket connected");

    socket.onmessage = (event) => {
      const message = event.data;
      setDeployLogs((prev) => [...prev, message]);
      logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
    };

    socket.onerror = () => {
      setDeployLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] WebSocket error occurred.`,
      ]);
    };

    socket.onclose = () => console.log("WebSocket disconnected");

    return () => socket.close();
  }, []);

  const handleInboundRuleToggle = (rule: string) => {
    setInboundRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule]
    );
  };

  const handleUpload = async () => {
    setUploadLogs([]);
    setDeployLogs([]);
    setDeployed(false);
    setShowDeployedURL(false); // Reset Deployed URL visibility
    setButtonState("Uploading...");

    try {
      const res = await axios.post(`${BACKEND_UPLOAD_URL}/deploy`, {
        repoUrl,
        securityGroups: {
          inboundRules,
          vpcOption,
          vpcId,
          permissionOption,
          customPolicy,
          aclOption,
        },
      });

      setUploadId(res.data.id);
      setButtonState(`Deploying (${res.data.id})`);

      // Simulate Upload Logs
      const uploadLogsData = [
        `➯Repo: ${repoUrl.slice(19).split("/")[0]}`,
        "➯Initializing upload...",
        "➯Connecting to server...",
        `
   ,     #_
   ~\\_  ####_        Amazon Linux 2023
  ~~  \\_#####\\
  ~~     \\###|
  ~~       \\#/ ___   https://aws.amazon.com/linux/amazon-linux-2023
   ~~       V~' '->  
    ~~~         /
      ~~._.   _/
         _/ _/
       _/m/'`,
        "******************************",
        "** Upload Service **",
        "******************************",
        `Running in ap-south-1 – ${res.data.id}`,
      ];

      uploadLogsData.forEach((line, index) => {
        setTimeout(() => {
          setUploadLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${line}`]);
        }, index * 500); // Faster log updates
      });

      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const statusResponse = await axios.get(`${BACKEND_UPLOAD_URL}/status`, {
          params: { id: res.data.id },
        });
        const status = statusResponse.data?.status;

        if (status === "deployed") {
          setDeployed(true);
          setShowDeployedURL(true);
          setButtonState(`Deployed (${res.data.id})`);
          return;
        }

        if (status === "failed") {
          setButtonState("Upload");
          setDeployLogs((prev) => [
            ...prev,
            `[${new Date().toLocaleTimeString()}] Deployment failed for ID: ${res.data.id}`,
          ]);
          return;
        }
      }

      setButtonState("Upload");
      setDeployLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Deployment timed out for ID: ${res.data.id}`,
      ]);
    } catch (error) {
      setUploadLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Error during upload: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      ]);
      setButtonState("Upload");
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
<Navbar />
      <Policy />
      <VPCSection
  vpcOption={vpcOption}
  setVpcOption={setVpcOption}
  vpcId={vpcId}
  setVpcId={setVpcId}
/>
      {/* Deployment Section */}
      <Card className="w-full max-w-md mt-8">
        <CardHeader>
          <CardTitle className="text-xl">Deploy your GitHub Repository</CardTitle>
          <CardDescription>Enter the URL of your GitHub repository to deploy it</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Label htmlFor="github-url">GitHub Repository URL</Label>
            <Input onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/username/repo" />
            <Button onClick={handleUpload} disabled={buttonState !== "Upload"} className="w-full">
              {buttonState}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Security Groups Section */}
     

      {/* Permission Component */}
      
             

      {/* ACL Component */}
      

      {/* Logs Section */}
      {isLogVisible && (
        <div className="w-full max-w-md mt-8">
          <div className="flex items-center justify-between bg-black text-white p-2 font-mono">
            <span>Logs</span>
            <button onClick={() => setIsLogVisible((prev) => !prev)} className="text-xl font-bold">
              {isLogVisible ? "^" : "v"}
            </button>
          </div>
          <div ref={logRef} className="h-80 overflow-y-auto border border-black bg-gray-800 text-white p-4 font-mono">
            <pre className="text-xs">
              <strong>Upload Logs:</strong>
              {uploadLogs.map((line, index) => (
                <div key={index}>{line}</div>
              ))}
              <br />
              <strong>Deploy Logs:</strong>
              {deployLogs.map((line, index) => (
                <div key={index}>{line}</div>
              ))}
            </pre>
          </div>
        </div>
      )}

      {/* Deployed URL Section */}
      {showDeployedURL && uploadId && (
        <Card className="w-full max-w-md mt-8">
          <CardHeader>
            <CardTitle className="text-xl">Deployment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="deployed-url">Deployed URL</Label>
              <Input
                id="deployed-url"
                readOnly
                type="url"
                value={`${DEPLOYED_BASE_URL}/dist/${uploadId}/index.html`}
              />
            </div>
            <br />
            <Button className="w-full" variant="outline">
              <a
                href={`${DEPLOYED_BASE_URL}/dist/${uploadId}/index.html`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit Website
              </a>
            </Button>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
