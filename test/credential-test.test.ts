import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerCredentialTest } from '../src/background/credential-test.ts';
import { createClients } from '../src/shared/clients.ts';
import { isCredentialTestRequest, TEST_CREDENTIALS_MESSAGE } from '../src/shared/messages.ts';

const saved = async () => ({
  settings: { jiraEmail: 'saved@example.com', jiraFilterJql: '' },
  tokens: { github: 'saved-github', jira: 'saved-jira' },
});
const nothingSaved = async () => ({
  settings: { jiraEmail: '', jiraFilterJql: '' },
  tokens: { github: '', jira: '' },
});

const requestFor = (source: 'github' | 'jira', token = '', email = '') => ({
  type: TEST_CREDENTIALS_MESSAGE,
  source,
  token,
  email,
});

// Builds the clients the handler asks for, with accounts that name the credentials they were given.
const recordedClients: Parameters<typeof createClients>[] = [];
const makeClients = ((...args: Parameters<typeof createClients>) => {
  recordedClients.push(args);
  const [{ jiraEmail }, tokens] = args;
  const { github, jira } = tokens;
  return {
    githubClient: github.trim() ? ({ verifyAccount: async () => `github:${github}` } as never) : null,
    jiraClient:
      jiraEmail.trim() && jira.trim() ? ({ verifyAccount: async () => `jira:${jiraEmail}:${jira}` } as never) : null,
  };
}) as typeof createClients;

test('tests the token typed in the field instead of the saved one', async () => {
  const reply = await answerCredentialTest(requestFor('github', ' typed '), saved, makeClients);

  assert.deepEqual(reply, { value: 'github:typed' });
});

test('tests the saved token when the field is empty', async () => {
  const reply = await answerCredentialTest(requestFor('github'), saved, makeClients);

  assert.deepEqual(reply, { value: 'github:saved-github' });
});

test('tests Jira with the typed email and the saved token', async () => {
  const reply = await answerCredentialTest(requestFor('jira', '', 'typed@example.com'), saved, makeClients);

  assert.deepEqual(reply, { value: 'jira:typed@example.com:saved-jira' });
});

test('says there is no token to test when none is typed or saved', async () => {
  const reply = await answerCredentialTest(requestFor('github'), nothingSaved, makeClients);

  assert.ok('failure' in reply);
  assert.match(reply.failure, /GitHub token/);
});

test('says what Jira needs when the email is missing', async () => {
  const reply = await answerCredentialTest(requestFor('jira', 'tok'), nothingSaved, makeClients);

  assert.ok('failure' in reply);
  assert.match(reply.failure, /Jira/);
});

test('reports the failure when the service rejects the token', async () => {
  const rejecting = (() => ({
    githubClient: {
      verifyAccount: async () => {
        throw new Error('GitHub rejected the request (401).');
      },
    },
    jiraClient: null,
  })) as unknown as typeof createClients;

  const reply = await answerCredentialTest(requestFor('github', 'bad'), saved, rejecting);

  assert.deepEqual(reply, { failure: 'GitHub rejected the request (401).' });
});

test('recognizes only well-formed credential test requests', () => {
  assert.equal(isCredentialTestRequest(requestFor('github')), true);
  assert.equal(isCredentialTestRequest({ ...requestFor('github'), source: 'other' }), false);
  assert.equal(isCredentialTestRequest({ ...requestFor('jira'), token: 1 }), false);
  assert.equal(isCredentialTestRequest(null), false);
});
