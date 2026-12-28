/**
 * Action: Edit a video on a connected YouTube channel
 * (PATCH /api/v1/youtube/videos/:id). Only the fields that are filled in change.
 */

const { API_BASE } = require('../lib/api')

/** The id, from an id or a watch, Shorts, live or youtu.be link. */
const videoIdOf = (value) => {
  const text = String(value || '').trim()
  const link = text.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/)
  return link ? link[1] : text
}

const perform = async (z, bundle) => {
  const input = bundle.inputData
  const body = {}
  for (const key of ['title', 'description', 'privacy']) {
    if (input[key]) body[key] = input[key]
  }
  const tags = (input.tags || []).map((t) => String(t).trim()).filter(Boolean)
  if (tags.length > 0) body.tags = tags
  if (Object.keys(body).length === 0) {
    throw new z.errors.Error('Fill in at least one field to change.', 'NothingToChange', 400)
  }
  if (input.account_id) body.account_id = input.account_id

  const response = await z.request({
    url: `${API_BASE}/youtube/videos/${encodeURIComponent(videoIdOf(input.video_id))}`,
    method: 'PATCH',
    body,
  })
  const video = (response.data && response.data.data) || {}
  return { ...video, id: video.video_id }
}

module.exports = {
  key: 'updateYouTubeVideo',
  noun: 'Video',

  display: {
    label: 'Update YouTube Video',
    description: 'Changes the title, description, tags or visibility of a video on your YouTube channel.',
  },

  operation: {
    inputFields: [
      {
        key: 'video_id',
        label: 'Video',
        required: true,
        helpText: 'The YouTube video ID or link. It can be any video of the channel, also one that was not posted through SociaHive.',
      },
      {
        key: 'account_id',
        label: 'YouTube Account',
        required: false,
        dynamic: 'accountList.id.label',
        helpText: 'Needed only when more than one YouTube channel is connected.',
      },
      { key: 'title', label: 'Title', required: false, helpText: 'Up to 100 characters. Leave empty to keep the title.' },
      { key: 'description', label: 'Description', required: false, type: 'text', helpText: 'Replaces the description. Leave empty to keep it.' },
      { key: 'tags', label: 'Tags', required: false, list: true, helpText: 'Replaces all tags. Leave empty to keep them.' },
      {
        key: 'privacy',
        label: 'Visibility',
        required: false,
        choices: { public: 'Public', unlisted: 'Unlisted', private: 'Private' },
      },
    ],
    perform,
    sample: {
      id: 'dQw4w9WgXcQ',
      video_id: 'dQw4w9WgXcQ',
      account_id: '66f1c0a8e4b0a1b2c3d4e5f7',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'How to plan a week of posts',
      description: 'A short walkthrough.',
      tags: ['planning'],
      privacy: 'public',
    },
    outputFields: [
      { key: 'video_id', label: 'Video ID' },
      { key: 'url', label: 'Video URL' },
      { key: 'title', label: 'Title' },
      { key: 'description', label: 'Description' },
      { key: 'privacy', label: 'Visibility' },
      { key: 'account_id', label: 'Account ID' },
    ],
  },
}
