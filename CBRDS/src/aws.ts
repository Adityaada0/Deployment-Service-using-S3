import { S3 } from "aws-sdk";
import fs from "fs";

const s3 = new S3({
      accessKeyId: "AKIA54WIGCVOKYTJ7YJL",
    secretAccessKey: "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"
    })


export const uploadFile = async (fileName: string, localFilePath: string) => {
    const fileContent = fs.readFileSync(localFilePath);
    const response = await s3.upload({
        Body: fileContent,
        Bucket: "cbrds",
        Key: fileName,
    }).promise();
    console.log(response);
     return response.Key;

};
