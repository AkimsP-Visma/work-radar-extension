import { requestRefresh } from './messages.ts';
import { loadWorkflowRefs, saveWorkflowRefs } from './storage.ts';
import { addWorkflow, parseWorkflowUrl, removeWorkflow, workflowKey, type WorkflowRef } from './workflow-ref.ts';

export const INVALID_ADDRESS_MESSAGE =
  'Paste a workflow address, like https://github.com/<owner>/<repo>/actions/workflows/<file>.yml';
export const ALREADY_WATCHED_MESSAGE = 'That workflow is already on the list.';

export const createWorkflowListState = () => {
  let refs = $state<WorkflowRef[]>([]);

  void loadWorkflowRefs().then((loaded) => {
    refs = loaded;
  });

  // The list is shown at once; the refresh then fills in the statuses.
  const replace = async (next: WorkflowRef[]): Promise<void> => {
    refs = next;
    await saveWorkflowRefs($state.snapshot(refs));
    await requestRefresh();
  };

  return {
    get refs() {
      return refs;
    },
    // Returns the reason it was refused, or null when the workflow was added.
    add: async (address: string): Promise<string | null> => {
      const ref = parseWorkflowUrl(address);
      if (!ref) return INVALID_ADDRESS_MESSAGE;
      if (refs.some((existing) => workflowKey(existing) === workflowKey(ref))) return ALREADY_WATCHED_MESSAGE;
      await replace(addWorkflow(refs, ref));
      return null;
    },
    remove: (ref: WorkflowRef): Promise<void> => replace(removeWorkflow(refs, ref)),
  };
};
