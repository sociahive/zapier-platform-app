/**
 * Search: Find a contact by ID, by the sender ID an automation trigger gives,
 * or by email, name or username. Returns the contact with its tags and custom
 * fields (keyed by the field's name), so later steps can use them.
 *
 * Reads GET /api/v1/contacts/:id, GET /api/v1/contacts and
 * GET /api/v1/contacts/custom-fields. Needs the contacts:read scope.
 */

const { API_BASE } = require('../lib/api')

const getContact = async (z, id) => {
  const response = await z.request({ url: `${API_BASE}/contacts/${encodeURIComponent(id)}`, skipThrowForStatus: true })
  if (response.status === 404) return []
  if (response.status >= 400) response.throwForStatus()
  return response.data && response.data.data ? [response.data.data] : []
}

const listContacts = async (z, params) => {
  const response = await z.request({ url: `${API_BASE}/contacts`, params: { ...params, limit: 10 } })
  return (response.data && response.data.data && response.data.data.contacts) || []
}

const fieldNames = async (z) => {
  const response = await z.request({ url: `${API_BASE}/contacts/custom-fields` })
  const definitions = (response.data && response.data.data) || []
  return new Map(definitions.map((d) => [d.key, d.name]))
}

const format = (contact, names) => {
  const values = contact.custom_fields || {}
  return {
    id: contact._id || contact.id,
    name: contact.display_name || null,
    email: contact.email || null,
    phone: contact.phone || null,
    status: contact.status || null,
    tags: contact.tags || [],
    custom_fields: Object.fromEntries(Object.keys(values).map((key) => [names.get(key) || key, values[key]])),
    platform_identities: (contact.platform_identities || []).map((p) => ({
      platform: p.platform,
      platform_user_id: p.platform_user_id,
      username: p.username || null,
    })),
    created_at: contact.created_at || null,
    last_active_at: contact.last_active_at || null,
  }
}

const perform = async (z, bundle) => {
  const { contact_id: contactId, sender_id: senderId, query } = bundle.inputData
  let contacts
  if (contactId) contacts = await getContact(z, contactId)
  else if (senderId) contacts = await listContacts(z, { platform_user_id: senderId })
  else if (query) {
    const wanted = String(query).trim().toLowerCase()
    const found = await listContacts(z, { search: String(query).trim() })
    // An exact email match first, then the rest as the API ranks them.
    contacts = [...found.filter((c) => (c.email || '').toLowerCase() === wanted), ...found.filter((c) => (c.email || '').toLowerCase() !== wanted)]
  } else {
    throw new z.errors.Error('Enter a contact ID, a sender ID, or an email, name or username.', 'MissingInput', 400)
  }
  if (contacts.length === 0) return []
  const names = await fieldNames(z)
  return contacts.map((c) => format(c, names))
}

module.exports = {
  key: 'findContact',
  noun: 'Contact',

  display: {
    label: 'Find Contact',
    description: 'Finds a contact with its tags and custom fields.',
  },

  operation: {
    inputFields: [
      {
        key: 'contact_id',
        label: 'Contact ID',
        required: false,
        helpText: 'The SociaHive contact ID, for example from a newsletter trigger.',
      },
      {
        key: 'sender_id',
        label: 'Sender ID',
        required: false,
        helpText: 'The Sender ID from the Automation Triggered trigger (the person\'s Instagram, Messenger, WhatsApp or Telegram ID).',
      },
      {
        key: 'query',
        label: 'Email, Name or Username',
        required: false,
        helpText: 'Used when no Contact ID or Sender ID is given.',
      },
    ],
    perform,
    sample: {
      id: '6733a1b2c3d4e5f601234567',
      name: 'Jamie Rivera',
      email: 'jamie@example.com',
      phone: '+15555550123',
      status: 'active',
      tags: ['lead', 'webinar'],
      custom_fields: { Company: 'Rivera Studio', 'Plan interest': 'Pro' },
      platform_identities: [{ platform: 'instagram', platform_user_id: '1784140000000000', username: 'jamie.rivera' }],
      created_at: '2026-11-01T10:00:00.000Z',
      last_active_at: '2026-11-02T09:30:00.000Z',
    },
    outputFields: [
      { key: 'id', label: 'Contact ID' },
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' },
      { key: 'tags', label: 'Tags', list: true },
      { key: 'created_at', label: 'Created At' },
      { key: 'last_active_at', label: 'Last Active At' },
    ],
  },
}
