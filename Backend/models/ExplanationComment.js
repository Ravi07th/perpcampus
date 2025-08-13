import mongoose from 'mongoose';

const explanationCommentSchema = new mongoose.Schema({
  explanationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Explanation',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userProfilePicture: {
    type: String,
    default: null
  },
  comment: {
    type: String,
    required: true,
    trim: true
  },
  likes: {
    type: Number,
    default: 0
  },
  dislikes: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

explanationCommentSchema.index({ explanationId: 1, createdAt: -1 });

export default mongoose.model('ExplanationComment', explanationCommentSchema);
