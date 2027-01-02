import "server-only";
import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { parseR2EbookObjectKey, type R2EbookNote } from "@/lib/ebooks/r2-catalog";

let client: S3Client | undefined;
let noteCatalog: R2EbookNote[] | undefined;
let noteCatalogExpiresAt = 0;
let noteCatalogRequest: Promise<R2EbookNote[]> | null = null;
const NOTE_CATALOG_CACHE_MS = 60_000;

function getR2Configuration() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error("Cloudflare R2 is not configured. Set the required R2 environment variables.");
  }
  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

function getR2Client() {
  const configuration = getR2Configuration();
  if (!client) {
    client = new S3Client({
      endpoint: `https://${configuration.accountId}.r2.cloudflarestorage.com`,
      region: "auto",
      forcePathStyle: true,
      credentials: {
        accessKeyId: configuration.accessKeyId,
        secretAccessKey: configuration.secretAccessKey,
      },
    });
  }
  return { client, bucketName: configuration.bucketName };
}

export async function getR2Document(key: string): Promise<ReadableStream<Uint8Array>> {
  const { client: r2, bucketName } = getR2Client();
  const result = await r2.send(new GetObjectCommand({ Bucket: bucketName, Key: key }));
  if (!result.Body) throw new Error("R2 returned an empty document.");
  return result.Body.transformToWebStream();
}

export async function r2ObjectExists(key: string) {
  const { client: r2, bucketName } = getR2Client();
  await r2.send(new HeadObjectCommand({ Bucket: bucketName, Key: key }));
}

export async function listAvailableR2Notes() {
  if (noteCatalog && Date.now() < noteCatalogExpiresAt) return noteCatalog;
  if (noteCatalogRequest) return noteCatalogRequest;

  const request = (async () => {
    const { client: r2, bucketName } = getR2Client();
    const objects: R2EbookNote[] = [];
    let continuationToken: string | undefined;

    do {
      const result = await r2.send(new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: "ebooks/",
        ContinuationToken: continuationToken,
      }));
      for (const object of result.Contents ?? []) {
        if (!object.Key) continue;
        const note = parseR2EbookObjectKey(
          object.Key,
          object.LastModified ?? null,
          object.Size ?? null,
        );
        if (note) objects.push(note);
      }
      continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
    } while (continuationToken);

    objects.sort((left, right) =>
      left.categoryName.localeCompare(right.categoryName)
      || left.technologyName.localeCompare(right.technologyName)
      || left.title.localeCompare(right.title),
    );
    noteCatalog = objects;
    noteCatalogExpiresAt = Date.now() + NOTE_CATALOG_CACHE_MS;
    return objects;
  })();
  noteCatalogRequest = request;

  try {
    return await request;
  } finally {
    if (noteCatalogRequest === request) noteCatalogRequest = null;
  }
}

export async function findAvailableR2Note(key: string) {
  return (await listAvailableR2Notes()).find((note) => note.key === key) ?? null;
}

export async function createR2DownloadUrl(key: string, filename: string, mimeType: string) {
  const { client: r2, bucketName } = getR2Client();
  const safeFilename = filename.replace(/["\\\r\n]/g, "_");
  return getSignedUrl(
    r2,
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
      ResponseContentType: mimeType,
      ResponseContentDisposition: `attachment; filename="${safeFilename}"`,
    }),
    { expiresIn: 60 },
  );
}

export function isMissingR2ObjectError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { name?: unknown; $metadata?: { httpStatusCode?: unknown } };
  return candidate.name === "NoSuchKey"
    || candidate.name === "NotFound"
    || candidate.$metadata?.httpStatusCode === 404;
}
