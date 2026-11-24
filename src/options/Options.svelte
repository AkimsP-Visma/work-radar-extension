<script lang="ts">
  import { githubTokenUrl, JIRA_TOKEN_URL } from '../shared/setup.ts';
  import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../shared/storage.ts';
  import type { Settings } from '../shared/types.ts';

  let settings = $state<Settings>({ ...DEFAULT_SETTINGS });
  let isSaved = $state(false);

  void loadSettings().then((loaded) => {
    settings = loaded;
  });

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    await saveSettings($state.snapshot(settings));
    isSaved = true;
  };
</script>

<main>
  <h1>Work Radar settings</h1>
  <p class="muted">
    Tokens are stored unencrypted in this browser profile. The GitHub repo scope also allows writing, so revoke
    the token when you stop using this extension.
  </p>

  <form onsubmit={save} oninput={() => (isSaved = false)}>
    <label>
      GitHub token
      <input type="password" bind:value={settings.githubToken} autocomplete="off" />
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
      <input type="password" bind:value={settings.jiraToken} autocomplete="off" />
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
  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
</style>
