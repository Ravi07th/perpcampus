import express from 'express';
import Comment from '../models/Comment.js';
import { protect as auth } from '../middleware/auth.js';

const router = express.Router();

// Get all comments for a question
router.get('/question/:questionId', async (req, res) => {
  try {
    const { questionId } = req.params;
    const comments = await Comment.find({ questionId })
      .sort({ createdAt: -1 })
      .limit(50); // Limit to prevent overwhelming response

    res.json({
      success: true,
      data: comments
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comments'
    });
  }
});

// Post a new comment
router.post('/', auth, async (req, res) => {
  try {
    const { questionId, comment, topicName } = req.body;
    const userId = req.user._id;

    if (!questionId || !comment || !topicName) {
      return res.status(400).json({
        success: false,
        message: 'Question ID, comment, and topic name are required'
      });
    }

    const newComment = new Comment({
      questionId,
      userId,
      userName: `${req.user.firstName} ${req.user.lastName}`,
      userProfilePicture: req.user.profilePicture || null,
      comment,
      topicName
    });

    await newComment.save();

    res.status(201).json({
      success: true,
      data: newComment,
      message: 'Comment posted successfully'
    });
  } catch (error) {
    console.error('Error posting comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to post comment'
    });
  }
});

// Like a comment
router.post('/:id/like', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    comment.likes += 1;
    await comment.save();

    res.json({
      success: true,
      data: comment,
      message: 'Comment liked successfully'
    });
  } catch (error) {
    console.error('Error liking comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to like comment'
    });
  }
});

// Dislike a comment
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    comment.dislikes += 1;
    await comment.save();

    res.json({
      success: true,
      data: comment,
      message: 'Comment disliked successfully'
    });
  } catch (error) {
    console.error('Error disliking comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to dislike comment'
    });
  }
});

// Delete a comment (only by the author or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user is the author or admin
    if (comment.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment'
      });
    }

    await Comment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
});

export default router;
