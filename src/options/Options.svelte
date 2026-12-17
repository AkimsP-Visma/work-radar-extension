<script lang="ts">
  import { requestCredentialTest } from '../shared/messages.ts';
  import { githubTokenUrl, JIRA_TOKEN_URL } from '../shared/setup.ts';
  import { clearToken, loadTokenPresence, setToken, TOKEN_NAMES } from '../shared/secure-store.ts';
  import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../shared/storage.ts';
  import type { Settings, TokenName, TokenPresence } from '../shared/types.ts';

  let settings = $state<Settings>({ ...DEFAULT_SETTINGS });
  let newTokens = $state<Record<TokenName, string>>({ github: '', jira: '' });
  let isTokenSaved = $state<TokenPresence>({ github: false, jira: false });
  let isSaved = $state(false);

  interface TestOutcome {
    isWorking: boolean;
    message: string;
  }
  let testOutcomes = $state<Record<TokenName, TestOutcome | null>>({ github: null, jira: null });
  let isTesting = $state<Record<TokenName, boolean>>({ github: false, jira: false });

  const reloadTokenPresence = async () => {
    isTokenSaved = await loadTokenPresence();
  };

  void loadSettings().then((loaded) => {
    settings = loaded;
  });
  void reloadTokenPresence();

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    await saveSettings($state.snapshot(settings));
    for (const name of TOKEN_NAMES) {
      if (newTokens[name].trim() !== '') await setToken(name, newTokens[name]);
      newTokens[name] = '';
    }
    await reloadTokenPresence();
    isSaved = true;
  };

  const test = async (name: TokenName) => {
    isTesting[name] = true;
    testOutcomes[name] = null;
    try {
      const account = await requestCredentialTest(name, newTokens[name], settings.jiraEmail);
      testOutcomes[name] = { isWorking: true, message: `Token works: signed in as ${account}.` };
    } catch (error) {
      testOutcomes[name] = { isWorking: false, message: error instanceof Error ? error.message : String(error) };
    } finally {
      isTesting[name] = false;
    }
  };

  const remove = async (name: TokenName) => {
    await clearToken(name);
    await reloadTokenPresence();
  };
</script>

{#snippet tokenField(name: TokenName)}
  <span class="token-row">
    <input
      type="password"
      bind:value={newTokens[name]}
      oninput={() => (testOutcomes[name] = null)}
      autocomplete="off"
    />
    <button type="button" disabled={isTesting[name]} onclick={() => test(name)}>
      {isTesting[name] ? 'Testing...' : 'Test'}
    </button>
  </span>
  {#if testOutcomes[name]}
    <span class={testOutcomes[name].isWorking ? 'good' : 'error'} role="status">{testOutcomes[name].message}</span>
  {/if}
  {#if isTokenSaved[name]}
    <span class="saved-token">
      A token is saved. Type a new one to replace it.
      <button type="button" onclick={() => remove(name)}>Remove</button>
    </span>
  {/if}
{/snippet}

<main>
  <h1>Work Radar settings</h1>
  <p class="muted">
    Tokens are encrypted in this browser profile, with a key kept in the same profile. That stops tools that scan
    for token patterns, not someone who can read the whole profile. The GitHub repo scope also allows writing, so
    revoke the token when you stop using this extension.
  </p>

  <form onsubmit={save} oninput={() => (isSaved = false)}>
    <label>
      GitHub token
      {@render tokenField('github')}
      <small class="muted">
        Classic token with the repo scope.
        <a href={githubTokenUrl()} target="_blank" rel="noopener noreferrer">Create one</a>
        and, if your organization uses SSO, authorize it for that organization.
      </small>
    </label>

    <label>
      Jira account email
      <input type="email" bind:value={settings.jiraEmail} autocomplete="off" />
    </label>

    <label>
      Jira API token
      {@render tokenField('jira')}
      <small class="muted">
        <a href={JIRA_TOKEN_URL} target="_blank" rel="noopener noreferrer">Create an API token</a>
        with your Atlassian account.
      </small>
    </label>

    <label>
      Jira filter (JQL)
      <textarea rows="3" bind:value={settings.jiraFilterJql} placeholder="project = NUMO AND status = 'In Review'"></textarea>
      <small class="muted">Optional. Shown as its own section.</small>
    </label>

    <label class="switch">
      <span class="switch-row">
        <input type="checkbox" bind:checked={settings.isCalendarEnabled} />
        Show today's Google Calendar meetings
      </span>
      <small class="muted">
        The meetings are read from the Google account this browser is signed in to, for the Jira account email above.
        No Google password or token is saved.
      </small>
    </label>

    <div class="actions">
      <button class="primary" type="submit">Save</button>
      {#if isSaved}<span class="muted">Saved</span>{/if}
    </div>
  </form>
</main>

<style>
  main {
    max-width: 560px;
    margin: 0 auto;
    padding: 24px 16px;
  }
  form {
    display: grid;
    gap: 16px;
  }
  label {
    display: grid;
    gap: 4px;
    font-weight: 600;
  }
  small {
    font-weight: 400;
  }
  input,
  textarea {
    font: inherit;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text);
  }
  .switch-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .token-row {
    display: flex;
    gap: 8px;
  }
  .token-row input {
    flex: 1;
  }
  .good {
    color: var(--good);
    font-weight: 400;
  }
  .error {
    font-weight: 400;
  }
  .saved-token {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 400;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
</style>
