import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

// Import AceEditor directly
import AceEditor from "react-ace";

// Load a JSON mode and theme for AceEditor
import "ace-builds/src-noconflict/mode-json";
import "ace-builds/src-noconflict/theme-github";
import "ace-builds/src-noconflict/worker-json";

const POLICY_BUCKET_ARN = import.meta.env.VITE_POLICY_BUCKET_ARN || "arn:aws:s3:::cbrds";

export function Policy() {
  const [policyOption, setPolicyOption] = useState("default");
  const [customPolicy, setCustomPolicy] = useState<string>(
    JSON.stringify(
      {
        Statement: [
          {
            Effect: "Allow",
            Action: "s3:ListBucket",
            Resource: POLICY_BUCKET_ARN,
          },
        ],
      },
      null,
      2
    )
  );

  return (
    <div className="flex flex-col w-full max-w-md mt-8 items-center">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-xl">Policy Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Label>Policy Options</Label>
            <div className="space-y-2">
              <div>
                <input
                  type="radio"
                  value="default"
                  checked={policyOption === "default"}
                  onChange={() => setPolicyOption("default")}
                />
                <Label className="ml-2">Default Policy</Label>
              </div>
              <div>
                <input
                  type="radio"
                  value="modify"
                  checked={policyOption === "modify"}
                  onChange={() => setPolicyOption("modify")}
                />
                <Label className="ml-2">Modify Policy</Label>
              </div>
            </div>

            {policyOption === "modify" && (
              <div className="mt-4">
                <Label>Custom Policy JSON</Label>
                <AceEditor
                  mode="json"
                  theme="github"
                  name="customPolicyEditor"
                  value={customPolicy}
                  onChange={(value) => setCustomPolicy(value)}
                  fontSize={14}
                  width="100%"
                  height="200px"
                  setOptions={{
                    showLineNumbers: true,
                    tabSize: 2,
                  }}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
