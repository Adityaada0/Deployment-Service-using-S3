import { S3 } from "aws-sdk";
import fs from "fs";
import path from "path";

const getRequiredEnv = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

const s3Config = {
    accessKeyId: getRequiredEnv("AWS_ACCESS_KEY_ID"),
    secretAccessKey: getRequiredEnv("AWS_SECRET_ACCESS_KEY"),
    region: process.env.AWS_REGION || "ap-south-1",
};

const bucketName = getRequiredEnv("S3_BUCKET");

const s3 = new S3(s3Config);


// Function to dynamically update S3 bucket policy
const updateS3PolicyForFolder = async (id: string) => {
    const s3 = new S3(s3Config);

    let policy;
    try {
        const currentPolicy = await s3.getBucketPolicy({ Bucket: bucketName }).promise();
        policy = currentPolicy.Policy ? JSON.parse(currentPolicy.Policy) : { Version: "2012-10-17", Statement: [] };
    } catch (err) {
        if ((err as any).code === "NoSuchBucketPolicy") {
            policy = {
                Version: "2012-10-17",
                Statement: [],
            };
        } else {
            console.error("Error fetching S3 policy:", err);
            throw err;
        }
    }

    policy.Statement.push({
        Effect: "Allow",
        Principal: "*",
        Action: "s3:GetObject",
        Resource: `arn:aws:s3:::${bucketName}/dist/${id}/*`,
    });

    await s3.putBucketPolicy({
        Bucket: bucketName,
        Policy: JSON.stringify(policy),
    }).promise();
};


export async function downloadS3Folder(prefix: string) {
    const allFiles = await s3.listObjectsV2({
        Bucket: bucketName,
        Prefix: prefix,
    }).promise();

    const allPromises =
        allFiles.Contents?.map(async ({ Key }) => {
            return new Promise(async (resolve) => {
                if (!Key) {
                    resolve("");
                    return;
                }
                const finalOutputPath = path.join(__dirname, Key);
                const outputFile = fs.createWriteStream(finalOutputPath);
                const dirName = path.dirname(finalOutputPath);
                if (!fs.existsSync(dirName)) {
                    fs.mkdirSync(dirName, { recursive: true });
                }
                s3.getObject({
                    Bucket: bucketName,
                    Key,
                })
                    .createReadStream()
                    .pipe(outputFile)
                    .on("finish", () => {
                        resolve("");
                    });
            });
        }) || [];
    console.log("Awaiting file download...");

    await Promise.all(allPromises?.filter((x) => x !== undefined));
}

export function copyFinalDist(id: string) {
    const folderPath = path.join(__dirname, `output/${id}/dist`);
    const allFiles = getAllFiles(folderPath);
    allFiles.forEach((file) => {
        const relativePath = file.slice(folderPath.length + 1).replace(/\\/g, "/");
        uploadFile(`dist/${id}/` + relativePath, file);
    });

    // Update S3 policy dynamically after uploading files
    updateS3PolicyForFolder(id).catch((err) => {
        console.error("Failed to update S3 policy:", err);
    });
}

const getAllFiles = (folderPath: string) => {
    let response: string[] = [];

    const allFilesAndFolders = fs.readdirSync(folderPath);
    allFilesAndFolders.forEach((file) => {
        const fullFilePath = path.join(folderPath, file);
        if (fs.statSync(fullFilePath).isDirectory()) {
            response = response.concat(getAllFiles(fullFilePath));
        } else {
            response.push(fullFilePath);
        }
    });
    return response;
};
const mime = require('mime-types');

const uploadFile = async (fileName: string, localFilePath: string) => {
    const fileContent = fs.readFileSync(localFilePath);
    const contentType = mime.lookup(localFilePath) || 'application/octet-stream'; // Fallback to application/octet-stream

    const response = await s3.upload({
        Body: fileContent,
        Bucket: bucketName,
        Key: fileName,
        ContentType: contentType,
    }).promise();
    console.log(response);
};

