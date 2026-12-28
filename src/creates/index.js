/**
 * Creates: actions a Zap performs.
 */

const { activateFlow, deactivateFlow } = require('./flow-status')

module.exports = {
  createPost: require('./create-post'),
  uploadMedia: require('./upload-media'),
  updateYouTubeVideo: require('./update-youtube-video'),
  activateFlow,
  deactivateFlow,
}
