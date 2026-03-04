import { S3 } from "aws-sdk";
import fs from "fs";

const getRequiredEnv = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

const bucketName = getRequiredEnv("S3_BUCKET");

const s3 = new S3({
    accessKeyId: getRequiredEnv("AWS_ACCESS_KEY_ID"),
    secretAccessKey: getRequiredEnv("AWS_SECRET_ACCESS_KEY"),
    region: process.env.AWS_REGION || "ap-south-1",
});


export const uploadFile = async (fileName: string, localFilePath: string) => {
    const fileContent = fs.readFileSync(localFilePath);
    const response = await s3.upload({
        Body: fileContent,
        Bucket: bucketName,
        Key: fileName,
    }).promise();
    console.log(response);
     return response.Key;

};
