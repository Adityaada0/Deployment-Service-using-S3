import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

const vpcData = [
  { id: "ap-south-1a", subnet: "subnet-011ce189bd04d27ac" },
  { id: "ap-south-1b", subnet: "subnet-0cbf8daca6c42dd87" },
  { id: "ap-south-1c", subnet: "subnet-093d1176da33f85fb" },
];

export function VPCSection({
  vpcOption,
  setVpcOption,
  vpcId,
  setVpcId,
}: {
  vpcOption: string;
  setVpcOption: (value: string) => void;
  vpcId: string;
  setVpcId: (value: string) => void;
}) {
  const [highlighted, setHighlighted] = useState<string | null>(null);

  return (
    <div className="flex flex-col w-full max-w-[40rem] mt-8 items-center">
      <Card className="w-full max-w-md mb-8">
        <CardHeader>
          <CardTitle className="text-xl">VPC Configurations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label className="text-red-500 ">Default VPC is configure to default subnets as gateway and accept all regions traffic</Label>
              <div className="space-y-2">
                <div>
                  <input
                    type="radio"
                    value="default"
                    checked={vpcOption === "default"}
                    onChange={() => setVpcOption("default")}
                  />
                  <Label>Default</Label>
                </div>
                <div>
                  <input
                    type="radio"
                    value="custom"
                    checked={vpcOption === "custom"}
                    onChange={() => setVpcOption("custom")}
                  />
                  <Label>Connect to your VPC</Label>
                  {vpcOption === "custom" && (
                    <Input
                      placeholder="Enter VPC ID"
                      value={vpcId}
                      onChange={(e) => setVpcId(e.target.value)}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Show VPC Configuration only if 'default' is selected */}
      {vpcOption === "default" && (
        <>
          <h6 className="text-lg  mb-4">VPC Default Availability Zones</h6>
          <div className="relative flex items-center space-y-0 mb-4">
            {vpcData.map((vpc) => (
              <div
                key={vpc.id}
                className="relative flex items-center space-x-4"
                onMouseEnter={() => setHighlighted(vpc.id)}
                onMouseLeave={() => setHighlighted(null)}
              >
                <div
                  className={`p-5 border ${
                    highlighted === vpc.id
                      ? "border-blue-500 bg-blue-100"
                      : "border-gray-300"
                  } rounded-lg shadow-sm`}
                >
                  <p className="font-bold">{vpc.id}</p>
                  <p className="text-[10px] text-green-600">{vpc.subnet}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

