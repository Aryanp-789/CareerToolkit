import { GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { parseResumeTemplateObject, type ResumeTemplateFile } from "@/lib/resume-templates/catalog";

const RESUME_TEMPLATE_PREFIX = "resume_template/";

export class R2ConfigurationError extends Error {
  constructor() {
    super("Cloudflare R2 is not configured.");
    this.name = "R2ConfigurationError";
  }
}

export function isMissingR2ObjectError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const metadata = "$metadata" in error ? Reflect.get(error, "$metadata") : undefined;
  const statusCode = typeof metadata === "object" && metadata !== null
    ? Reflect.get(metadata, "httpStatusCode")
    : undefined;
  return error.name === "NoSuchKey" || error.name === "NotFound" || statusCode === 404;
}

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new R2ConfigurationError();
  }

  return {
    client: new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
    bucketName,
  };
}

export async function listResumeTemplates(): Promise<ResumeTemplateFile[]> {
  const { client, bucketName } = getR2Client();
  const files: ResumeTemplateFile[] = [];
  let continuationToken: string | undefined;

  do {
    const result = await client.send(new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: RESUME_TEMPLATE_PREFIX,
      ContinuationToken: continuationToken,
    }));

    for (const object of result.Contents ?? []) {
      if (!object.Key) continue;
      const file = parseResumeTemplateObject(
        object.Key,
        object.Size ?? null,
        object.LastModified ?? null,
      );
      if (file) files.push(file);
    }

    continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
  } while (continuationToken);

  return files.sort((left, right) => left.name.localeCompare(right.name));
}

export async function createResumeTemplateUrl(
  objectKey: string,
  disposition: "inline" | "attachment",
) {
  const file = parseResumeTemplateObject(objectKey);
  if (!file || (disposition === "inline" && file.format !== "pdf")) {
    throw new Error("Unsupported resume template request.");
  }

  const { client, bucketName } = getR2Client();
  await client.send(new HeadObjectCommand({ Bucket: bucketName, Key: objectKey }));

  const safeFilename = objectKey.split("/").pop()?.replace(/["\\\r\n]/g, "_") ?? "resume-template";
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucketName,
      Key: objectKey,
      ResponseContentType: file.mimeType,
      ResponseContentDisposition: `${disposition}; filename="${safeFilename}"`,
    }),
    { expiresIn: 60 },
  );
}
