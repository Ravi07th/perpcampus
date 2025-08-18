import mongoose from 'mongoose';

const explanationSchema = new mongoose.Schema({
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
  explanation: {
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
  // Track which users have liked/disliked
  likedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  dislikedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  topicName: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
explanationSchema.index({ questionId: 1, createdAt: -1 });

export default mongoose.model('Explanation', explanationSchema);
