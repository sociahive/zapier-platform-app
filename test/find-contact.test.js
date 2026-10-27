/* eslint-env jest */
const nock = require('nock')
const zapier = require('zapier-platform-core')

const App = require('../index')

const appTester = zapier.createAppTester(App)
const API = 'https://www.sociahive.com/api/v1'
const authData = { api_key: 'sk_test_123' }
const contact = {
  _id: 'c1',
  display_name: 'Jamie',
  email: 'jamie@example.com',
  status: 'active',
  tags: ['lead'],
  custom_fields: { company: 'Rivera Studio', f_0a1b2c3d4e: 'Pro', orphan: 1 },
  platform_identities: [{ platform: 'instagram', platform_user_id: 'ig9', username: 'jamie' }],
}
const definitions = { data: [{ key: 'company', name: 'Company' }, { key: 'f_0a1b2c3d4e', name: 'Plan interest' }] }
const perform = (inputData) => appTester(App.searches.findContact.operation.perform, { authData, inputData })

afterEach(() => nock.cleanAll())

describe('Find Contact', () => {
  it('finds by sender ID and names the custom fields', async () => {
    nock(API).get('/contacts').query({ platform_user_id: 'ig9', limit: 10 }).reply(200, { data: { contacts: [contact] } })
    nock(API).get('/contacts/custom-fields').reply(200, definitions)
    const [found] = await perform({ sender_id: 'ig9' })
    expect(found.id).toBe('c1')
    expect(found.tags).toEqual(['lead'])
    expect(found.custom_fields).toEqual({ Company: 'Rivera Studio', 'Plan interest': 'Pro', orphan: 1 })
  })

  it('finds by contact ID, and returns nothing for an unknown one', async () => {
    nock(API).get('/contacts/c1').reply(200, { data: contact })
    nock(API).get('/contacts/custom-fields').reply(200, definitions)
    expect((await perform({ contact_id: 'c1' }))[0].email).toBe('jamie@example.com')

    nock(API).get('/contacts/nope').reply(404, { error: 'Contact not found' })
    expect(await perform({ contact_id: 'nope' })).toEqual([])
  })

  it('puts an exact email match first', async () => {
    const other = { ...contact, _id: 'c2', email: 'jamie@example.com.au' }
    nock(API).get('/contacts').query({ search: 'Jamie@example.com', limit: 10 }).reply(200, { data: { contacts: [other, contact] } })
    nock(API).get('/contacts/custom-fields').reply(200, definitions)
    expect((await perform({ query: 'Jamie@example.com' })).map((c) => c.id)).toEqual(['c1', 'c2'])
  })

  it('asks for an input when none is given', async () => {
    await expect(perform({})).rejects.toThrow('Enter a contact ID')
  })
})
