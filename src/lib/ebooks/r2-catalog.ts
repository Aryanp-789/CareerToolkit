export type R2EbookTechnology = {
  name: string;
  folder: string;
  categoryName: string;
  categoryFolder: string;
  description: string;
};

type CategoryDefinition = {
  name: string;
  folder: string;
  technologies: readonly (readonly [name: string, folder: string])[];
};

const categoryDefinitions: readonly CategoryDefinition[] = [
  {
    name: "Web Development",
    folder: "Web_Development",
    technologies: [
      ["HTML and CSS", "HTML_and_CSS"], ["JavaScript", "JavaScript"], ["TypeScript", "TypeScript"],
      ["React", "React"], ["Next.js", "Next.js"], ["Node.js", "Node.js"], ["Angular", "Angular"],
      ["Vue.js", "Vue.js"], ["REST APIs", "REST_APIs"], ["GraphQL", "GraphQL"],
    ],
  },
  {
    name: "Programming Languages",
    folder: "Programming_Languages",
    technologies: [
      ["Python", "Python"], ["Java", "Java"], ["C and C++", "C_and_C++"], ["C#", "C#"],
      ["Go", "Go"], ["PHP", "PHP"], ["Kotlin", "Kotlin"], ["Swift", "Swift"],
    ],
  },
  {
    name: "Artificial Intelligence and Data Science",
    folder: "Artificial_Intelligence_and_Data_Science",
    technologies: [
      ["Artificial Intelligence", "Artificial_Intelligence"], ["Machine Learning", "Machine_Learning"],
      ["Deep Learning", "Deep_Learning"], ["Generative AI", "Generative_AI"],
      ["Large Language Models", "Large_Language_Models"], ["Prompt Engineering", "Prompt_Engineering"],
      ["Natural Language Processing", "Natural_Language_Processing"], ["Computer Vision", "Computer_Vision"],
      ["Data Analytics", "Data_Analytics"], ["TensorFlow", "TensorFlow"], ["PyTorch", "PyTorch"],
    ],
  },
  {
    name: "Cloud Computing and DevOps",
    folder: "Cloud_Computing_and_DevOps",
    technologies: [
      ["AWS", "AWS"], ["Microsoft Azure", "Microsoft_Azure"], ["Google Cloud", "Google_Cloud"],
      ["Docker", "Docker"], ["Kubernetes", "Kubernetes"], ["Jenkins", "Jenkins"],
      ["GitHub Actions", "GitHub_Actions"], ["Terraform", "Terraform"], ["CI/CD", "CI_CD"], ["Linux", "Linux"],
    ],
  },
  {
    name: "Cybersecurity",
    folder: "Cybersecurity",
    technologies: [
      ["Network Security", "Network_Security"], ["Ethical Hacking", "Ethical_Hacking"],
      ["Penetration Testing", "Penetration_Testing"], ["Cryptography", "Cryptography"],
      ["OWASP", "OWASP"], ["Cloud Security", "Cloud_Security"], ["Security Operations", "Security_Operations"],
    ],
  },
  {
    name: "Database Technologies",
    folder: "Database_Technologies",
    technologies: [
      ["PostgreSQL", "PostgreSQL"], ["MySQL", "MySQL"], ["MongoDB", "MongoDB"], ["Redis", "Redis"],
      ["Supabase", "Supabase"], ["Firebase", "Firebase"], ["SQL", "SQL"], ["NoSQL", "NoSQL"],
      ["Database Design", "Database_Design"],
    ],
  },
  {
    name: "Mobile Development",
    folder: "Mobile_Development",
    technologies: [
      ["Android", "Android"], ["iOS", "iOS"], ["Flutter", "Flutter"], ["React Native", "React_Native"],
      ["Kotlin", "Kotlin"], ["Swift", "Swift"],
    ],
  },
  {
    name: "Software Testing and QA",
    folder: "Software_Testing_and_QA",
    technologies: [
      ["Manual Testing", "Manual_Testing"], ["Selenium", "Selenium"], ["Cypress", "Cypress"],
      ["Playwright", "Playwright"], ["API Testing", "API_Testing"], ["JUnit", "JUnit"],
      ["Test Automation", "Test_Automation"],
    ],
  },
  {
    name: "Software Engineering Methodologies",
    folder: "Software_Engineering_Methodologies",
    technologies: [
      ["SDLC", "SDLC"], ["Agile", "Agile"], ["Scrum", "Scrum"], ["Kanban", "Kanban"],
      ["Waterfall", "Waterfall"], ["Lean", "Lean"], ["Extreme Programming", "Extreme_Programming"],
      ["SAFe", "SAFe"], ["Test-Driven Development", "Test_Driven_Development"],
      ["Behavior-Driven Development", "Behavior_Driven_Development"], ["SOLID Principles", "SOLID_Principles"],
      ["Design Patterns", "Design_Patterns"], ["Microservices", "Microservices"],
      ["Domain-Driven Design", "Domain_Driven_Design"],
    ],
  },
  {
    name: "Business and Management Methodologies",
    folder: "Business_and_Management_Methodologies",
    technologies: [
      ["Six Sigma", "Six_Sigma"], ["Design Thinking", "Design_Thinking"], ["SWOT Analysis", "SWOT_Analysis"],
      ["PDCA Cycle", "PDCA_Cycle"], ["Root Cause Analysis", "Root_Cause_Analysis"],
      ["Business Process Management", "Business_Process_Management"], ["Lean Management", "Lean_Management"],
    ],
  },
  {
    name: "Career Development",
    folder: "Career_Development",
    technologies: [
      ["Resume Writing", "Resume_Writing"], ["Interview Preparation", "Interview_Preparation"],
      ["Data Structures and Algorithms", "Data_Structures_and_Algorithms"], ["System Design", "System_Design"],
      ["Aptitude", "Aptitude"], ["Portfolio Development", "Portfolio_Development"],
      ["LinkedIn Optimization", "LinkedIn_Optimization"],
      ["Technical Interview Preparation", "Technical_Interview_Preparation"],
    ],
  },
  {
    name: "UI/UX and Product Management",
    folder: "UI_UX_and_Product_Management",
    technologies: [
      ["Figma", "Figma"], ["Wireframing", "Wireframing"], ["Prototyping", "Prototyping"],
      ["Product Management", "Product_Management"], ["Product Roadmaps", "Product_Roadmaps"],
      ["Product Lifecycle", "Product_Lifecycle"], ["KPIs", "KPIs"],
    ],
  },
];

export type R2EbookCategory = {
  name: string;
  folder: string;
  technologies: R2EbookTechnology[];
};

export type R2EbookFileExtension = "txt" | "pdf" | "doc" | "docx";

const supportedFileTypes: Record<R2EbookFileExtension, { mimeType: string }> = {
  txt: { mimeType: "text/plain" },
  pdf: { mimeType: "application/pdf" },
  doc: { mimeType: "application/msword" },
  docx: { mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
};

export type R2EbookNote = {
  id: string;
  key: string;
  objectKey: string;
  filename: string;
  title: string;
  category: string;
  categoryName: string;
  categoryFolder: string;
  technology: string;
  technologyName: string;
  technologyFolder: string;
  description: string;
  fileExtension: R2EbookFileExtension;
  mimeType: string;
  fileSize: number | null;
  lastModified: string | null;
  source: "r2";
};

export const R2_EBOOK_CATEGORIES: R2EbookCategory[] = categoryDefinitions.map((category) => ({
  ...category,
  technologies: category.technologies.map(([name, folder]) => ({
    name,
    folder,
    categoryName: category.name,
    categoryFolder: category.folder,
    description: `Explore ${name} fundamentals, practical workflows, and study topics.`,
  })),
}));

export const R2_EBOOK_TECHNOLOGIES = R2_EBOOK_CATEGORIES.flatMap((category) => category.technologies);

function findR2EbookTechnology(categoryFolder: string, technologyFolder: string) {
  return R2_EBOOK_TECHNOLOGIES.find(
    (technology) => technology.categoryFolder === categoryFolder && technology.folder === technologyFolder,
  ) ?? null;
}

function readableFolder(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/gi, (character) => character.toUpperCase());
}

function isR2EbookFileExtension(value: string): value is R2EbookFileExtension {
  return value === "txt" || value === "pdf" || value === "doc" || value === "docx";
}

function readableFilename(
  filename: string,
  fileExtension: R2EbookFileExtension,
  technologyFolder: string,
  technologyName: string,
) {
  const stem = filename.slice(0, -(fileExtension.length + 1));
  if (stem === technologyFolder) return technologyName;
  for (const separator of ["_", "-"]) {
    const knownPrefix = `${technologyFolder}${separator}`;
    if (stem.startsWith(knownPrefix)) {
      const suffix = readableFolder(stem.slice(knownPrefix.length));
      return suffix ? `${technologyName} ${suffix}` : technologyName;
    }
  }
  return readableFolder(stem);
}

export function parseR2EbookObjectKey(
  key: string,
  lastModified: Date | null = null,
  fileSize: number | null = null,
): R2EbookNote | null {
  const segments = key.split("/");
  const filename = segments[3] ?? "";
  const extension = filename.match(/\.([^.]+)$/)?.[1]?.toLowerCase() ?? "";
  if (
    segments.length !== 4
    || segments[0] !== "ebooks"
    || segments.some((segment) => !segment || segment === "." || segment === ".." || /[\\\u0000-\u001f\u007f]/.test(segment))
    || !isR2EbookFileExtension(extension)
  ) {
    return null;
  }

  const [, categoryFolder, technologyFolder] = segments;
  const knownTechnology = findR2EbookTechnology(categoryFolder, technologyFolder);
  const knownCategory = R2_EBOOK_CATEGORIES.find((category) => category.folder === categoryFolder);
  const categoryName = knownCategory?.name ?? readableFolder(categoryFolder);
  const technologyName = knownTechnology?.name ?? readableFolder(technologyFolder);
  const title = readableFilename(filename, extension, technologyFolder, technologyName);
  if (!title) return null;

  return {
    id: `r2:${key}`,
    key,
    objectKey: key,
    filename,
    title,
    category: categoryName,
    categoryName,
    categoryFolder,
    technology: technologyName,
    technologyName,
    technologyFolder,
    description: `${technologyName} resource in ${categoryName}.`,
    fileExtension: extension,
    mimeType: supportedFileTypes[extension].mimeType,
    fileSize: fileSize !== null && Number.isFinite(fileSize) && fileSize >= 0 ? fileSize : null,
    lastModified: lastModified?.toISOString() ?? null,
    source: "r2",
  };
}

export function searchR2EbookNotes(notes: R2EbookNote[], query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return notes;

  return notes.filter((note) =>
    [
      note.title,
      note.category,
      note.technology,
      note.description,
      note.filename,
      note.fileExtension,
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery),
  );
}
