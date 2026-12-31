import "server-only";

import { mkdtemp, readFile, rm } from "node:fs/promises";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import git from "isomorphic-git";
import http from "isomorphic-git/http/node";

export type GitHubWikiSnapshot = {
  commitSha: string;
  files: Array<{ wikiPath: string; content: string }>;
};

export class WikiSourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WikiSourceError";
  }
}

function wikiRepository(): string {
  const value = process.env.GITHUB_WIKI_REPOSITORY?.trim();
  if (!value) {
    throw new WikiSourceError("Set GITHUB_WIKI_REPOSITORY to the Wiki owner's/repository name.");
  }
  const [owner, repository] = value.split("/");
  if (
    !owner ||
    !repository ||
    value.split("/").length !== 2 ||
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37})$/.test(owner) ||
    !/^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,99})$/.test(repository)
  ) {
    throw new WikiSourceError("Set GITHUB_WIKI_REPOSITORY to the Wiki owner's/repository name.");
  }
  return value;
}

export async function fetchGitHubWiki(): Promise<GitHubWikiSnapshot> {
  const repository = wikiRepository();
  const token = process.env.GITHUB_WIKI_TOKEN?.trim();
  const directory = await mkdtemp(path.join(tmpdir(), "careertoolkit-wiki-"));

  try {
    await git.clone({
      fs,
      http,
      dir: directory,
      url: `https://github.com/${repository}.wiki.git`,
      singleBranch: true,
      depth: 1,
      ...(token
        ? { onAuth: () => ({ username: "x-access-token", password: token }) }
        : {}),
    });

    const commitSha = await git.resolveRef({ fs, dir: directory, ref: "HEAD" });
    const paths = (await git.listFiles({ fs, dir: directory, ref: "HEAD" }))
      .filter((file) => /\.md$/i.test(file) && !file.includes("/") && !file.startsWith("."));
    if (paths.length > 500) throw new WikiSourceError("Wiki contains more than 500 Markdown pages.");

    const files: GitHubWikiSnapshot["files"] = [];
    let totalBytes = 0;
    for (const wikiPath of paths) {
      const content = await readFile(path.join(directory, wikiPath), "utf8");
      totalBytes += Buffer.byteLength(content, "utf8");
      if (Buffer.byteLength(content, "utf8") > 1048576) {
        throw new WikiSourceError(`Wiki page ${wikiPath} exceeds the 1 MB limit.`);
      }
      if (totalBytes > 15728640) throw new WikiSourceError("Wiki snapshot exceeds the 15 MB limit.");
      files.push({ wikiPath, content });
    }

    if (files.length === 0) throw new WikiSourceError("The selected Wiki has no root-level Markdown pages.");
    return { commitSha, files };
  } catch (error) {
    if (error instanceof WikiSourceError) throw error;
    if (error instanceof git.Errors.HttpError) {
      if (error.data.statusCode === 404) {
        throw new WikiSourceError("The configured Wiki was not found or is not enabled for that repository.");
      }
      if (error.data.statusCode === 401) {
        throw new WikiSourceError("GitHub rejected the Wiki credentials; verify the server-only token.");
      }
      if (error.data.statusCode === 403 || error.data.statusCode === 429) {
        throw new WikiSourceError("GitHub denied or rate-limited Wiki access; verify access and retry later.");
      }
    }
    throw new WikiSourceError("Unable to read the configured GitHub Wiki repository.");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
