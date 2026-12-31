import { beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    send(command: unknown) {
      return sendMock(command);
    }
  },
  GetObjectCommand: class {
    constructor(readonly input: unknown) {}
  },
  HeadObjectCommand: class {
    constructor(readonly input: unknown) {}
  },
  ListObjectsV2Command: class {
    constructor(readonly input: unknown) {}
  },
}));

import { listAvailableR2Notes } from "@/lib/ebooks/r2-storage";

describe("R2 TXT object discovery", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:00:00.000Z"));
    sendMock.mockReset();
    process.env.R2_ACCOUNT_ID = "test-account";
    process.env.R2_ACCESS_KEY_ID = "test-access-key";
    process.env.R2_SECRET_ACCESS_KEY = "test-secret-key";
    process.env.R2_BUCKET_NAME = "my-career-website-data";
  });

  it("paginates actual bucket objects and refreshes the catalog after its TTL", async () => {
    sendMock
      .mockResolvedValueOnce({
        Contents: [{ Key: "ebooks/Web_Development/React/React_notes.txt" }],
        IsTruncated: true,
        NextContinuationToken: "page-two",
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: "ebooks/Programming_Languages/Python/Python_notes.txt" }],
        IsTruncated: false,
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: "ebooks/Web_Development/React/React_quick_reference.txt" }],
        IsTruncated: false,
      });

    const firstCatalog = await listAvailableR2Notes();
    expect(firstCatalog.map((note) => note.key)).toEqual([
      "ebooks/Programming_Languages/Python/Python_notes.txt",
      "ebooks/Web_Development/React/React_notes.txt",
    ]);
    await listAvailableR2Notes();
    expect(sendMock).toHaveBeenCalledTimes(2);

    vi.setSystemTime(new Date("2027-01-01T00:01:01.000Z"));
    const refreshedCatalog = await listAvailableR2Notes();

    expect(refreshedCatalog.map((note) => note.title)).toEqual(["React Quick Reference"]);
    expect(sendMock).toHaveBeenCalledTimes(3);
  });
});
