import express from 'express';
import Explanation from '../models/Explanation.js';
import { protect as auth } from '../middleware/auth.js';

const router = express.Router();

// Get all explanations for a question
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

// Post a new explanation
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

// Like an explanation
router.post('/:id/like', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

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

// Dislike an explanation
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const explanation = await Explanation.findById(req.params.id);
    
    if (!explanation) {
      return res.status(404).json({
        success: false,
        message: 'Explanation not found'
      });
    }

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
