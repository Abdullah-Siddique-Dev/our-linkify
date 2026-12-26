import express from "express";
import Post from "../models/posts.js";
import User from "../models/users.js";
import auth from "../middleware/auth.js";
import { postUpload } from "../middleware/upload.js";

const router = express.Router();

// ==========================================
// 📸 CREATE POST - Upload photos/videos
// ==========================================
router.post("/", auth, postUpload.array("media", 10), async (req, res) => {
  try {
    // Check if files were uploaded
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one media file is required"
      });
    }

    // Get caption, tags, location from request
    const { caption, tags, location } = req.body;

    // Process uploaded files
    const media = req.files.map(file => {
      return {
        name: file.filename,  // ✅ Fixed: was "filename" (undefined)
        mediaType: file.mimetype.startsWith("image") ? "image" : "video"
      };
    });

    // Create new post
    const newPost = new Post({
      user: req.user._id,
      media: media,  // ✅ Fixed: was missing!
      caption,
      tags,
      location
    });

    // Save to database
    await newPost.save();

    // Send response
    return res.status(201).json({
      success: true,
      message: "Post uploaded successfully",
      post: newPost  // ✅ Fixed: syntax error
    });

  } catch (error) {
    console.error("Create post error:", error);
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

    // Validate pagination
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const skip = (page - 1) * limit;

    // Get posts
    const posts = await Post.find({ user: req.user._id })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })  // ✅ Added: newest first
      .populate("user", "username profileName")  // ✅ Added
      .lean();

    const hasNextPage = posts.length === limit;

    // Get total count
    const totalPosts = await Post.countDocuments({ user: req.user._id });
    const totalPages = Math.ceil(totalPosts / limit);

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasNextPage,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get my posts error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch posts"
    });
  }
});

// ==========================================
// 🏠 GET FEED - Posts from people I follow
// ==========================================
router.get("/following", auth, async (req, res) => {
  try {
    let { limit = 10, page = 1, cursor } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 10;

    // Get users I follow
    const user = await User.findById(req.user._id).select("following");  // ✅ Fixed: was findbyId

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Build query
    let query = { user: { $in: user.following } };

    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }

    const skip = (page - 1) * limit;

    // Get posts
    const posts = await Post.find(query)
      .populate("user", "_id username profileName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const nextCursor = posts.length > 0 ? posts[posts.length - 1].createdAt : null;
    const hasNextPage = posts.length === limit;

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        nextCursor,
        hasNextPage
      }
    });

  } catch (error) {
    console.error("Get feed error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch feed"
    });
  }
});

// ==========================================
// ❤️ LIKE/UNLIKE POST
// ==========================================
router.patch("/:postId/like", auth, async (req, res) => {  // ✅ Fixed: was /:posts
  try {
    const postId = req.params.postId;
    const userId = req.user._id;

    // Find post
    const post = await Post.findById(postId);  // ✅ Fixed: was findbyId

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Check if already liked
    const alreadyLiked = post.likes.includes(userId);  // ✅ Fixed: was alreadyLike

    // Toggle like
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      alreadyLiked 
        ? { $pull: { likes: userId } }      // Remove
        : { $addToSet: { likes: userId } }, // Add
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: updatedPost.likes.length,
      isLiked: !alreadyLiked
    });

  } catch (error) {
    console.error("Like/unlike error:", error);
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
    const postId = req.params.postId;
    const userId = req.user._id;
    const { text } = req.body;

    // Validate
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required"
      });
    }

    // Create comment
    const newComment = {
      user: userId,
      text: text.trim(),
      createdAt: new Date()
    };

    // Add to post
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $push: { comments: newComment } },
      { new: true }
    ).populate("comments.user", "username profileName");

    if (!updatedPost) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Get the new comment (last item)
    const addedComment = updatedPost.comments[updatedPost.comments.length - 1];

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: addedComment,
      totalComments: updatedPost.comments.length
    });

  } catch (error) {
    console.error("Add comment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add comment"
    });
  }
});

// ==========================================
// 🗑️ DELETE POST
// ==========================================
router.delete("/:postId", auth, async (req, res) => {
  try {
    const postId = req.params.postId;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Check if user owns this post
    if (post.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own posts"
      });
    }

    await Post.findByIdAndDelete(postId);

    res.status(200).json({
      success: true,
      message: "Post deleted successfully"
    });

  } catch (error) {
    console.error("Delete post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete post"
    });
  }
});


// ==========================================
// ❤️ LIKE/UNLIKE POST
// ==========================================
router.patch("/:postId/like", auth, async (req, res) => {
  try {
    // Step 1: Get IDs
    const { postId } = req.params;  // ✅ Correct: postId
    const userId = req.user._id;

    // Step 2: Find post
    const post = await Post.findById(postId);  // ✅ Correct: findById

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Step 3: Check if already liked
    const alreadyLiked = post.likes.includes(userId);  // ✅ Correct: alreadyLiked

    // Step 4: Toggle like
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      alreadyLiked   // ✅ Correct: alreadyLiked (not alreadyLike)
        ? { $pull: { likes: userId } }       // Unlike
        : { $addToSet: { likes: userId } },  // Like
      { new: true }  // Return updated document
    );

    // Step 5: Send response
    res.status(200).json({
      success: true,
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: updatedPost.likes.length,  // ✅ Complete line
      isLiked: !alreadyLiked
    });

  } catch (error) {
    console.error("Like/unlike error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update like"
    });
  }
});

export default router;  // ✅ This goes at the VERY END of file



router.delete("/:postId/comments/:commentId", auth, async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const comment = post.comments.id(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    if (comment.user.toString() !== userId.toString() &&
        post.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own comments"
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $pull: { comments: { _id: commentId } } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
      totalComments: updatedPost.comments.length
    });

  } catch (error) {
    console.error("Delete comment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete comment"
    });
  }
});



export default router;