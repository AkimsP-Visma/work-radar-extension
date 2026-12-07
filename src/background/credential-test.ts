import { createClients } from '../shared/clients.ts';
import type { CredentialTestRequest, WorkerReply } from '../shared/messages.ts';
import type { Settings, TokenName, Tokens } from '../shared/types.ts';

const NOTHING_TO_TEST: Record<TokenName, string> = {
  github: 'There is no GitHub token to test: type one or save one first.',
  jira: 'Jira needs an account email and a token to test: fill in both or save them first.',
};

export interface SavedCredentials {
  settings: Pick<Settings, 'jiraEmail'>;
  tokens: Tokens;
}

// A typed value wins over the saved one, so a token can be checked before it is saved.
export const answerCredentialTest = async (
  request: CredentialTestRequest,
  loadSaved: () => Promise<SavedCredentials>,
  makeClients: typeof createClients = createClients,
): Promise<WorkerReply<string>> => {
  try {
    const saved = await loadSaved();
    const tokens = { ...saved.tokens, [request.source]: request.token.trim() || saved.tokens[request.source] };
    const jiraEmail = request.email.trim() || saved.settings.jiraEmail;
    const { githubClient, jiraClient } = makeClients({ jiraEmail }, tokens);
    const client = request.source === 'github' ? githubClient : jiraClient;
    if (!client) throw new Error(NOTHING_TO_TEST[request.source]);
    return { value: await client.verifyAccount() };
  } catch (error) {
    return { failure: error instanceof Error ? error.message : String(error) };
  }
};
