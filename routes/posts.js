import express from "express";
import Post from "../models/posts.js";
import User from "../models/users.js";
import auth from "../middleware/auth.js";
import { postUpload } from "../middleware/upload.js";
import logger from "../utils/logger.js";  // ✅ Winston logger

const router = express.Router();

// ==========================================
// 📸 CREATE POST
// ==========================================
router.post("/", auth, postUpload.array("media", 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      logger.warn('Post creation failed: No files uploaded', { userId: req.user._id });
      return res.status(400).json({
        success: false,
        message: "At least one media file is required"
      });
    }

    const { caption, tags, location } = req.body;

    const media = req.files.map(file => ({
      name: file.filename,
      mediaType: file.mimetype.startsWith("image") ? "image" : "video"
    }));

    const newPost = new Post({
      user: req.user._id,
      media,
      caption,
      tags,
      location
    });

    await newPost.save();

    // ✅ Log successful action
    logger.info('Post created successfully', {
      postId: newPost._id,
      userId: req.user._id,
      mediaCount: media.length
    });

    return res.status(201).json({
      success: true,
      message: "Post uploaded successfully",
      post: newPost
    });

  } catch (error) {
    // ✅ Log error with Winston
    logger.error('Create post error', {
      error: error.message,
      stack: error.stack,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to create post"
    });
  }
});

// ==========================================
// 📱 GET MY POSTS
// ==========================================
router.get("/myposts", auth, async (req, res) => {
  try {
    let { page = 1, limit = 10 } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const skip = (page - 1) * limit;

    const posts = await Post.find({ user: req.user._id })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .populate("user", "username profileName")
      .lean();

    const totalPosts = await Post.countDocuments({ user: req.user._id });
    const totalPages = Math.ceil(totalPosts / limit);

    logger.info('User fetched their posts', {
      userId: req.user._id,
      page,
      postsCount: posts.length
    });

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasNextPage: posts.length === limit,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    logger.error('Get my posts error', {
      error: error.message,
      userId: req.user?._id,
      page: req.query.page
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to fetch posts"
    });
  }
});

// ==========================================
// 🏠 GET FEED
// ==========================================
router.get("/following", auth, async (req, res) => {
  try {
    let { limit = 10, page = 1, cursor } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 10;

    const user = await User.findById(req.user._id).select("following");

    if (!user) {
      logger.warn('User not found when fetching feed', { userId: req.user._id });
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    let query = { user: { $in: user.following } };
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }

    const skip = (page - 1) * limit;

    const posts = await Post.find(query)
      .populate("user", "_id username profileName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    logger.info('User fetched feed', {
      userId: req.user._id,
      postsCount: posts.length,
      followingCount: user.following.length
    });

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        nextCursor: posts.length > 0 ? posts[posts.length - 1].createdAt : null,
        hasNextPage: posts.length === limit
      }
    });

  } catch (error) {
    logger.error('Get feed error', {
      error: error.message,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to fetch feed"
    });
  }
});

// ==========================================
// ❤️ LIKE/UNLIKE POST
// ==========================================
router.patch("/:postId/like", auth, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      logger.warn('Like attempt on non-existent post', { postId, userId });
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const alreadyLiked = post.likes.includes(userId);

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      alreadyLiked 
        ? { $pull: { likes: userId } }
        : { $addToSet: { likes: userId } },
      { new: true }
    );

    logger.info(alreadyLiked ? 'Post unliked' : 'Post liked', {
      postId,
      userId,
      newLikesCount: updatedPost.likes.length
    });

    res.status(200).json({
      success: true,
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: updatedPost.likes.length,
      isLiked: !alreadyLiked
    });

  } catch (error) {
    logger.error('Like/unlike error', {
      error: error.message,
      postId: req.params.postId,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to update like"
    });
  }
});

// ==========================================
// 💬 ADD COMMENT
// ==========================================
router.post("/:postId/comments", auth, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      logger.warn('Comment creation failed: Empty text', { postId, userId });
      return res.status(400).json({
        success: false,
        message: "Comment text is required"
      });
    }

    const newComment = {
      user: userId,
      text: text.trim(),
      createdAt: new Date()
    };

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $push: { comments: newComment } },
      { new: true }
    ).populate("comments.user", "username profileName");

    if (!updatedPost) {
      logger.warn('Comment on non-existent post', { postId, userId });
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const addedComment = updatedPost.comments[updatedPost.comments.length - 1];

    logger.info('Comment added', {
      postId,
      userId,
      commentId: addedComment._id
    });

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: addedComment,
      totalComments: updatedPost.comments.length
    });

  } catch (error) {
    logger.error('Add comment error', {
      error: error.message,
      postId: req.params.postId,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to add comment"
    });
  }
});

// ==========================================
// 🗑️ DELETE COMMENT
// ==========================================
router.delete("/:postId/comments/:commentId", auth, async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      logger.warn('Delete comment: Post not found', { postId, commentId, userId });
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const comment = post.comments.id(commentId);

    if (!comment) {
      logger.warn('Delete comment: Comment not found', { postId, commentId, userId });
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    // Check authorization: comment owner OR post owner
    if (comment.user.toString() !== userId.toString() &&
        post.user.toString() !== userId.toString()) {
      logger.warn('Unauthorized comment deletion attempt', { postId, commentId, userId });
      return res.status(403).json({
        success: false,
        message: "You can only delete your own comments or comments on your posts"
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $pull: { comments: { _id: commentId } } },
      { new: true }
    );

    logger.info('Comment deleted', {
      postId,
      commentId,
      deletedBy: userId
    });

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
      totalComments: updatedPost.comments.length
    });

  } catch (error) {
    logger.error('Delete comment error', {
      error: error.message,
      postId: req.params.postId,
      commentId: req.params.commentId,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to delete comment"
    });
  }
});

// ==========================================
// 🗑️ DELETE POST
// ==========================================
router.delete("/:postId", auth, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      logger.warn('Delete post: Post not found', { postId, userId });
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    if (post.user.toString() !== userId.toString()) {
      logger.warn('Unauthorized post deletion attempt', { postId, userId, postOwner: post.user });
      return res.status(403).json({
        success: false,
        message: "You can only delete your own posts"
      });
    }

    await Post.findByIdAndDelete(postId);

    logger.info('Post deleted', {
      postId,
      userId
    });

    res.status(200).json({
      success: true,
      message: "Post deleted successfully"
    });

  } catch (error) {
    logger.error('Delete post error', {
      error: error.message,
      postId: req.params.postId,
      userId: req.user?._id
    });
    
    return res.status(500).json({
      success: false,
      message: "Failed to delete post"
    });
  }
});

export default router;
