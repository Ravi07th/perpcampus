import express from 'express';
import ExplanationComment from '../models/ExplanationComment.js';
import { protect as auth } from '../middleware/auth.js';

const router = express.Router();

// Get all comments for an explanation
router.get('/explanation/:explanationId', async (req, res) => {
  try {
    const { explanationId } = req.params;
    const comments = await ExplanationComment.find({ explanationId })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      data: comments
    });
  } catch (error) {
    console.error('Error fetching explanation comments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch explanation comments'
    });
  }
});

// Post a new comment on an explanation
router.post('/explanation/:explanationId', auth, async (req, res) => {
  try {
    const { explanationId } = req.params;
    const { comment } = req.body;
    const userId = req.user._id;

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: 'Comment is required'
      });
    }

    const newComment = new ExplanationComment({
      explanationId,
      userId,
      userName: `${req.user.firstName} ${req.user.lastName}`,
      userProfilePicture: req.user.profilePicture || null,
      comment
    });

    await newComment.save();

    res.status(201).json({
      success: true,
      data: newComment,
      message: 'Comment posted successfully'
    });
  } catch (error) {
    console.error('Error posting explanation comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to post comment'
    });
  }
});

// Like an explanation comment
router.post('/:id/like', auth, async (req, res) => {
  try {
    const comment = await ExplanationComment.findById(req.params.id);
    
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
    console.error('Error liking explanation comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to like comment'
    });
  }
});

// Dislike an explanation comment
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const comment = await ExplanationComment.findById(req.params.id);
    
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
    console.error('Error disliking explanation comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to dislike comment'
    });
  }
});

// Delete an explanation comment (only by the author or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await ExplanationComment.findById(req.params.id);
    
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

    await ExplanationComment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting explanation comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
});

export default router;
