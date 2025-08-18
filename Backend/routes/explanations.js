import express from 'express';
import Explanation from '../models/Explanation.js';
import { protect as auth } from '../middleware/auth.js';

const router = express.Router();

// Get all explanations for a question (public - no auth required)
router.get('/question/:questionId', async (req, res) => {
  try {
    const { questionId } = req.params;
    const explanations = await Explanation.find({ questionId })
      .sort({ createdAt: -1 })
      .limit(50); // Limit to prevent overwhelming response

    res.json({
      success: true,
      data: explanations
    });
  } catch (error) {
    console.error('Error fetching explanations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch explanations'
    });
  }
});

// Post a new explanation (requires auth)
router.post('/', auth, async (req, res) => {
  try {
    const { questionId, explanation, topicName } = req.body;
    const userId = req.user._id;

    if (!questionId || !explanation || !topicName) {
      return res.status(400).json({
        success: false,
        message: 'Question ID, explanation, and topic name are required'
      });
    }

    const newExplanation = new Explanation({
      questionId,
      userId,
      userName: `${req.user.firstName} ${req.user.lastName}`,
      userProfilePicture: req.user.profilePicture || null,
      explanation,
      topicName
    });

    await newExplanation.save();

    res.status(201).json({
      success: true,
      data: newExplanation,
      message: 'Explanation posted successfully'
    });
  } catch (error) {
    console.error('Error posting explanation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to post explanation'
    });
  }
});

// Like an explanation (requires auth)
router.post('/:id/like', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    const userId = req.user._id;
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    // Check if user already liked this explanation
    if (explanation.likedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have already liked this explanation'
      });
    }

    // Remove from dislikedBy if user previously disliked
    if (explanation.dislikedBy.includes(userId)) {
      explanation.dislikedBy = explanation.dislikedBy.filter(id => id.toString() !== userId.toString());
      explanation.dislikes = Math.max(0, explanation.dislikes - 1);
    }

    // Add to likedBy
    explanation.likedBy.push(userId);
    explanation.likes += 1;
    
    await explanation.save();

    res.json({
      success: true,
      data: explanation,
      message: 'Explanation liked successfully'
    });
  } catch (error) {
    console.error('Error liking explanation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to like explanation'
    });
  }
});

// Dislike an explanation (requires auth)
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    const userId = req.user._id;
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    // Check if user already disliked this explanation
    if (explanation.dislikedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have already disliked this explanation'
      });
    }

    // Remove from likedBy if user previously liked
    if (explanation.likedBy.includes(userId)) {
      explanation.likedBy = explanation.likedBy.filter(id => id.toString() !== userId.toString());
      explanation.likes = Math.max(0, explanation.likes - 1);
    }

    // Add to dislikedBy
    explanation.dislikedBy.push(userId);
    explanation.dislikes += 1;
    
    await explanation.save();

    res.json({
      success: true,
      data: explanation,
      message: 'Explanation disliked successfully'
    });
  } catch (error) {
    console.error('Error disliking explanation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to dislike explanation'
    });
  }
});

// Unlike an explanation (requires auth)
router.post('/:id/unlike', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    const userId = req.user._id;
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    // Check if user has liked this explanation
    if (!explanation.likedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have not liked this explanation'
      });
    }

    // Remove from likedBy
    explanation.likedBy = explanation.likedBy.filter(id => id.toString() !== userId.toString());
    explanation.likes = Math.max(0, explanation.likes - 1);
    
    await explanation.save();

    res.json({
      success: true,
      data: explanation,
      message: 'Like removed successfully'
    });
  } catch (error) {
    console.error('Error removing like:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove like'
    });
  }
});

// Undislike an explanation (requires auth)
router.post('/:id/undislike', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    const userId = req.user._id;
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    // Check if user has disliked this explanation
    if (!explanation.dislikedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have not disliked this explanation'
      });
    }

    // Remove from dislikedBy
    explanation.dislikedBy = explanation.dislikedBy.filter(id => id.toString() !== userId.toString());
    explanation.dislikes = Math.max(0, explanation.dislikes - 1);
    
    await explanation.save();

    res.json({
      success: true,
      data: explanation,
      message: 'Dislike removed successfully'
    });
  } catch (error) {
    console.error('Error removing dislike:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove dislike'
    });
  }
});

// Get explanation with user interaction status (requires auth)
router.get('/:id/status', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    const userId = req.user._id;
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    const userLiked = explanation.likedBy.includes(userId);
    const userDisliked = explanation.dislikedBy.includes(userId);

    res.json({
      success: true,
      data: {
        explanation,
        userLiked,
        userDisliked
      }
    });
  } catch (error) {
    console.error('Error fetching explanation status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch explanation status'
    });
  }
});

// Delete an explanation (only by the author or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

    // Check if user is the author or admin
    if (explanation.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this explanation'
      });
    }

    await Explanation.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Explanation deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting explanation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete explanation'
    });
  }
});

export default router;
