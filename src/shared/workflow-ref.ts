export interface WorkflowRef {
  owner: string;
  repo: string;
  file: string;
}

const WORKFLOW_PATH = /^\/([\w.-]+)\/([\w.-]+)\/actions\/workflows\/([\w.-]+\.ya?ml)\/?$/i;

// The only place a pasted url becomes a ref; everything after it trusts the fields.
export const parseWorkflowUrl = (text: string): WorkflowRef | null => {
  if (!URL.canParse(text.trim())) return null;
  const url = new URL(text.trim());
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') return null;
  const match = WORKFLOW_PATH.exec(url.pathname);
  return match ? { owner: match[1], repo: match[2], file: match[3] } : null;
};

// The api's html_url for a workflow is the workflow file; the page that lists its runs is built here.
export const workflowRunsUrl = ({ owner, repo, file }: WorkflowRef): string =>
  `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/workflows/${encodeURIComponent(file)}`;

// GitHub ignores letter case in owners and repositories, so two spellings are one workflow.
export const workflowKey = ({ owner, repo, file }: WorkflowRef): string => `${owner}/${repo}/${file}`.toLowerCase();

export const addWorkflow = (refs: WorkflowRef[], ref: WorkflowRef): WorkflowRef[] =>
  refs.some((existing) => workflowKey(existing) === workflowKey(ref)) ? refs : [...refs, ref];

export const removeWorkflow = (refs: WorkflowRef[], ref: WorkflowRef): WorkflowRef[] =>
  refs.filter((existing) => workflowKey(existing) !== workflowKey(ref));

export const isWorkflowRef = (value: unknown): value is WorkflowRef => {
  if (typeof value !== 'object' || value === null) return false;
  const { owner, repo, file } = value as Record<string, unknown>;
  return typeof owner === 'string' && typeof repo === 'string' && typeof file === 'string';
};
