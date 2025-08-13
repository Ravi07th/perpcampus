import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  questionId: {
    type: String,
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
  },
  topicName: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
commentSchema.index({ questionId: 1, createdAt: -1 });

export default mongoose.model('Comment', commentSchema);
