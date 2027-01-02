import { describe, expect, it } from "vitest";
import { parseResumeTemplateObject } from "@/lib/resume-templates/catalog";

describe("resume template object catalog", () => {
  it.each([
    ["resume_template/Software_Engineer/Modern_Resume.pdf", "Modern Resume", "Software Engineer", "pdf"],
    ["resume_template/Product_Manager/PM_Resume.doc", "PM Resume", "Product Manager", "doc"],
    ["resume_template/Resume_2027.docx", "Resume 2027", "General", "docx"],
  ] as const)("extracts metadata from %s", (key, name, category, format) => {
    expect(parseResumeTemplateObject(key, 2048, new Date("2027-01-02T10:00:00.000Z"))).toMatchObject({
      objectKey: key,
      name,
      category,
      format,
      fileSize: 2048,
      uploadedAt: "2027-01-02T10:00:00.000Z",
    });
  });

  it.each([
    "resume_template/unsupported.zip",
    "other/Software_Engineer/Resume.pdf",
    "resume_template/Software_Engineer/",
    "resume_template/../private.pdf",
  ])("rejects unsupported or out-of-folder object %s", (key) => {
    expect(parseResumeTemplateObject(key)).toBeNull();
  });
});
